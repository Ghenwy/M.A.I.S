'use strict';

const fs = require('fs');

const { resolveRepoPath } = require('./hardening-utils');
const {
  POLICY_MESSAGES,
  PROFILE_ENFORCEMENT
} = require('./policy-engine-config');

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function findWaiverFor(policyId, target, waivers, profile) {
  const now = Date.now();
  return waivers.find((waiver) => {
    if (waiver.policy_id !== policyId || waiver.target !== target) {
      return false;
    }
    const expiresAt = new Date(waiver.expires_at).getTime();
    if (Number.isNaN(expiresAt) || expiresAt <= now) {
      return false;
    }
    if (profile === 'production' && (policyId === 'missing_runtime_reference' || policyId === 'gate_without_evidence')) {
      return false;
    }
    return true;
  }) || null;
}

function pushVerdict(target, policyId, severity, action, status, message, details, waivers, profile, verdicts, actions) {
  const waiver = findWaiverFor(policyId, target, waivers, profile);
  const verdict = {
    policy_id: policyId,
    target,
    severity,
    action,
    status: waiver ? 'WAIVED' : status,
    message: message || POLICY_MESSAGES[policyId] || policyId,
    details: details || null,
    waiver
  };
  verdicts.push(verdict);
  actions.push({
    target,
    policy_id: policyId,
    action,
    status: verdict.status
  });
}

function evaluateMissingRuntimeReferences(driftReport, waivers, profile, verdicts, actions) {
  const issues = Array.isArray(driftReport?.issues) ? driftReport.issues : [];
  for (const issue of issues) {
    if (issue.code !== 'DRIFT-MISSING-RUNTIME-SCRIPT') {
      continue;
    }
    pushVerdict(
      issue.reference || issue.command || issue.file,
      'missing_runtime_reference',
      issue.severity || 'CRITICAL',
      'block',
      'VIOLATION',
      issue.message,
      issue,
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluateGateWithoutEvidence(healthReport, waivers, profile, verdicts, actions) {
  const results = healthReport?.results || {};
  for (const [checkName, result] of Object.entries(results)) {
    const missingEvidence = !result || !result.schema || !result.version || !result.evidence || !result.evidence.generated_at;
    if (!missingEvidence) {
      continue;
    }
    pushVerdict(
      checkName,
      'gate_without_evidence',
      'CRITICAL',
      'block',
      'VIOLATION',
      `Gate "${checkName}" is missing structured evidence`,
      result || null,
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluateDeprecatedStillReferenced(portfolio, waivers, profile, verdicts, actions) {
  for (const entry of portfolio.scripts) {
    if (entry.lifecycle !== 'deprecated') {
      continue;
    }
    const activeRefs = uniq([
      ...entry.consumers.filter((value) => value !== entry.compatibility_test),
      ...entry.imported_by.filter((value) => value !== entry.compatibility_test)
    ]);
    if (entry.implementation_status === 'shim' && activeRefs.length === 0) {
      continue;
    }
    if (activeRefs.length === 0) {
      continue;
    }
    pushVerdict(
      entry.path,
      'deprecated_but_still_referenced',
      'CRITICAL',
      'block',
      'VIOLATION',
      `Deprecated artifact is still referenced by ${activeRefs.length} consumer(s)`,
      { active_references: activeRefs, replacement: entry.replacement || null },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluateUnknownOwner(portfolio, waivers, profile, verdicts, actions) {
  for (const entry of portfolio.scripts) {
    if (entry.owner && entry.owner !== 'unknown_owner') {
      continue;
    }
    pushVerdict(
      entry.path,
      'unknown_owner',
      'MEDIUM',
      'warn',
      'VIOLATION',
      'Artifact owner is unknown',
      { surface: entry.surface, lifecycle: entry.lifecycle },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluateOrphanScriptAge(portfolio, waivers, profile, verdicts, actions) {
  for (const entry of portfolio.scripts) {
    if (entry.status !== 'ORPHAN') {
      continue;
    }
    const age = typeof entry.age_days === 'number' ? entry.age_days : null;
    if (age === null || age < 30) {
      continue;
    }
    pushVerdict(
      entry.path,
      'orphan_script_age',
      age >= 90 ? 'HIGH' : 'MEDIUM',
      age >= 90 ? 'remove-candidate' : 'archive-candidate',
      'VIOLATION',
      `Orphan artifact is ${age} day(s) old`,
      { age_days: age },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluateStubSurface(portfolio, waivers, profile, verdicts, actions) {
  for (const entry of portfolio.scripts) {
    if (!['public', 'operational'].includes(entry.surface)) {
      continue;
    }
    if (entry.implementation_status !== 'stub') {
      continue;
    }
    pushVerdict(
      entry.path,
      'stub_on_operational_surface',
      'HIGH',
      'warn',
      'VIOLATION',
      'Operational/public artifact is still a stub',
      { surface: entry.surface },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function evaluatePublicContractWithoutTests(portfolio, waivers, profile, verdicts, actions) {
  for (const entry of portfolio.scripts) {
    if (!entry.public_contract) {
      continue;
    }
    const existingTests = (entry.tests || []).filter((testPath) => fs.existsSync(resolveRepoPath(testPath)));
    if (existingTests.length > 0) {
      continue;
    }
    pushVerdict(
      entry.path,
      'public_contract_without_tests',
      'MEDIUM',
      'warn',
      'VIOLATION',
      'Public/operational artifact has no explicit test trace',
      { tests: entry.tests || [] },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function summarizeVerdicts(verdicts, profile) {
  const enforced = PROFILE_ENFORCEMENT[profile] || PROFILE_ENFORCEMENT.ci;
  const counts = {
    total: verdicts.length,
    enforced_failures: 0,
    waived: 0,
    by_policy: {},
    by_action: {}
  };

  for (const verdict of verdicts) {
    counts.by_policy[verdict.policy_id] = (counts.by_policy[verdict.policy_id] || 0) + 1;
    counts.by_action[verdict.action] = (counts.by_action[verdict.action] || 0) + 1;
    if (verdict.status === 'WAIVED') {
      counts.waived += 1;
      continue;
    }
    if (enforced.has(verdict.policy_id) && verdict.status === 'VIOLATION') {
      counts.enforced_failures += 1;
    }
  }

  return {
    ...counts,
    status: counts.enforced_failures > 0 ? 'BLOCK' : 'PASS'
  };
}

module.exports = {
  findWaiverFor,
  pushVerdict,
  evaluateMissingRuntimeReferences,
  evaluateGateWithoutEvidence,
  evaluateDeprecatedStillReferenced,
  evaluateUnknownOwner,
  evaluateOrphanScriptAge,
  evaluateStubSurface,
  evaluatePublicContractWithoutTests,
  summarizeVerdicts
};
