'use strict';

const {
  collectFindingsFromIssueList,
  createBrokenGateFinding
} = require('./hardening-health-core');

function validateHooksPayload(payload) {
  return Boolean(payload && typeof payload.success === 'boolean' && payload.summary && typeof payload.summary === 'object');
}

function validateScriptsPayload(payload) {
  return Boolean(
    payload &&
    payload.summary &&
    typeof payload.summary.total_scripts === 'number' &&
    payload.summary.by_status &&
    typeof payload.summary.by_status === 'object'
  );
}

function validateDriftPayload(payload) {
  return Boolean(payload && payload.summary && Array.isArray(payload.issues));
}

function validateAgentEvalPayload(payload) {
  return Boolean(
    payload &&
    typeof payload.globalAvg === 'number' &&
    typeof payload.criticalIssues === 'number'
  );
}

function validateRsiPayload(payload) {
  return Boolean(payload && typeof payload.diagnoseOnly === 'boolean' && payload.phases && typeof payload.phases === 'object');
}

function validateRulesDriftPayload(payload) {
  return Boolean(payload && typeof payload.pass === 'boolean' && Array.isArray(payload.drifts));
}

function buildScriptsFindings(payload) {
  const findings = [];
  const unknownOwners = payload.summary?.unknown_owner_count || 0;
  const orphanCount = payload.summary?.by_status?.ORPHAN || 0;
  if (unknownOwners > 0) {
    findings.push({
      source: 'script-usage-audit',
      code: 'SCRIPTS-UNKNOWN-OWNER',
      severity: 'HIGH',
      priority: 'P1',
      message: `${unknownOwners} scripts without owner`,
      details: { paths: payload.unknown_owner || [] }
    });
  }
  if (orphanCount > 0) {
    findings.push({
      source: 'script-usage-audit',
      code: 'SCRIPTS-ORPHAN-DETECTED',
      severity: 'MEDIUM',
      priority: 'P2',
      message: `${orphanCount} orphan scripts detected`,
      details: { orphan_count: orphanCount }
    });
  }
  return findings;
}

function buildRulesFindings(payload) {
  if (payload.status === 'BROKEN_GATE') {
    return [createBrokenGateFinding('rules-frontmatter', payload)];
  }

  const findings = [];
  if (payload.valid) {
    return findings;
  }
  const invalidFiles = (payload.files || []).filter((file) => !file.valid);
  for (const file of invalidFiles) {
    appendRulesFileErrors(findings, file);
  }
  return findings;
}

function appendRulesFileErrors(findings, file) {
  for (const error of file.errors || []) {
    findings.push({
      source: 'rules-frontmatter',
      code: 'RULES-FRONTMATTER-INVALID',
      severity: 'MEDIUM',
      priority: 'P2',
      message: `${file.file}: ${error}`,
      details: { file: file.file, error }
    });
  }
}

function buildCleancodeFindings(payload) {
  if (payload.status === 'BROKEN_GATE') {
    return [createBrokenGateFinding('cleancode', payload)];
  }

  const count = payload.summary?.totals?.blocking_violations ?? (payload.blocking_violations || []).length;
  if (payload.pass) {
    return [];
  }

  return [{
    source: 'cleancode',
    code: 'CLEANCODE-VIOLATIONS',
    severity: 'HIGH',
    priority: 'P1',
    message: `${count} blocking CleanCode violation(s) detected`,
    details: {
      violations_count: count,
      warning_violations_count: payload.summary?.totals?.warning_violations ?? (payload.warning_violations || []).length,
      files_scanned: payload.files_scanned
    }
  }];
}

function buildAgentEvalFindings(payload) {
  if (payload.criticalIssues <= 0) {
    return [];
  }
  return [{
    source: 'agent-eval',
    code: 'AGENT-EVAL-001',
    severity: 'HIGH',
    priority: 'P1',
    message: `${payload.criticalIssues} critical agent quality issues detected (avg=${payload.globalAvg})`,
    details: 'Run: node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text'
  }];
}

function buildRsiFindings(payload) {
  const diagnosed = payload.phases?.observe?.total_diagnosed || 0;
  if (diagnosed <= 5) {
    return [];
  }
  return [{
    source: 'rsi',
    code: 'RSI-ELIGIBLE-HIGH',
    severity: 'MEDIUM',
    priority: 'P2',
    message: `${diagnosed} agents eligible for RSI improvement cycle`,
    details: 'Run: node .claude/core/scripts/hardening/rsi-loop.js --all-eligible'
  }];
}

function buildRulesDriftFindings(payload) {
  const findings = [];
  const actualDrifts = (payload.drifts || []).filter((drift) => drift.drift);
  for (const drift of actualDrifts) {
    findings.push({
      source: 'rules-drift',
      code: 'RULES-DRIFT-DETECTED',
      severity: 'MEDIUM',
      priority: 'P2',
      message: `Rule drift in "${drift.section_title}" at ${drift.copy_file}`,
      details: drift
    });
  }
  return findings;
}

function buildHookCheck() {
  return {
    gateId: 'hooks',
    script: '.claude/core/scripts/hardening/hook-health.js',
    args: ['--settings', '.claude/settings.template.json', '--output', 'json'],
    validate: validateHooksPayload,
    status: (payload) => (payload.success === true ? 'PASS' : 'FAIL'),
    summaryMessage: (payload) => `Hook integrity ${payload.summary?.integrity_percent ?? 'unknown'}%`,
    totals: (payload) => ({
      total_events: payload.summary?.total_events || 0,
      total_hook_entries: payload.summary?.total_hook_entries || 0,
      issues: Array.isArray(payload.issues) ? payload.issues.length : 0
    }),
    producer: 'hook-health',
    targetScope: '.claude/settings.template.json',
    filesScanned: () => 0,
    violationsCount: (payload) => Array.isArray(payload.issues) ? payload.issues.length : 0,
    findings: (payload) => collectFindingsFromIssueList(payload.issues, 'hook-health')
  };
}

function buildScriptsCheck() {
  return {
    gateId: 'scripts',
    script: '.claude/core/scripts/hardening/script-usage-audit.js',
    args: ['--output', 'json'],
    validate: validateScriptsPayload,
    status: (payload) => {
      const unknownOwners = payload.summary?.unknown_owner_count || 0;
      const orphanCount = payload.summary?.by_status?.ORPHAN || 0;
      return unknownOwners > 0 || orphanCount > 0 ? 'FAIL' : 'PASS';
    },
    summaryMessage: (payload) => {
      const totalScripts = payload.summary?.total_scripts || 0;
      const unknownOwners = payload.summary?.unknown_owner_count || 0;
      const orphanCount = payload.summary?.by_status?.ORPHAN || 0;
      return `Script usage audit scanned ${totalScripts} scripts; unknown owners=${unknownOwners}; orphans=${orphanCount}`;
    },
    totals: (payload) => ({
      total_scripts: payload.summary?.total_scripts || 0,
      unknown_owner_count: payload.summary?.unknown_owner_count || 0,
      orphan_count: payload.summary?.by_status?.ORPHAN || 0
    }),
    producer: 'script-usage-audit',
    targetScope: '.claude/core/scripts/**/*.js',
    filesScanned: (payload) => payload.summary?.total_scripts || 0,
    violationsCount: (payload) => (payload.summary?.unknown_owner_count || 0) + (payload.summary?.by_status?.ORPHAN || 0),
    findings: buildScriptsFindings
  };
}

function buildDriftCheck() {
  return {
    gateId: 'drift',
    script: '.claude/core/scripts/hardening/drift-detector.js',
    args: ['--source', '.claude/commands', '--runtime', '.claude/core/scripts', '--output', 'json'],
    validate: validateDriftPayload,
    status: (payload) => ((payload.summary?.total_issues || 0) > 0 ? 'FAIL' : 'PASS'),
    summaryMessage: (payload) => `Drift detector found ${payload.summary?.total_issues || 0} issue(s)`,
    totals: (payload) => ({
      total_issues: payload.summary?.total_issues || 0,
      critical: payload.summary?.by_severity?.CRITICAL || 0
    }),
    producer: 'drift-detector',
    targetScope: '.claude/commands -> .claude/core/scripts',
    filesScanned: (payload) => payload.summary?.command_files || 0,
    violationsCount: (payload) => payload.summary?.total_issues || 0,
    findings: (payload) => collectFindingsFromIssueList(payload.issues, 'drift-detector')
  };
}

function buildRulesCheck() {
  return {
    gateId: 'rules-frontmatter',
    script: '.claude/core/scripts/rules/validators/frontmatter-validator.js',
    args: ['--output', 'json'],
    requiresGateContract: true,
    targetScope: '.claude/rules/*.md',
    findings: buildRulesFindings
  };
}

function buildCleancodeCheck() {
  return {
    gateId: 'cleancode',
    script: '.claude/core/scripts/rules/cleancode-gate.js',
    args: ['--all', '--output', 'json'],
    requiresGateContract: true,
    targetScope: '.claude/core/scripts/**/*.js',
    findings: buildCleancodeFindings
  };
}

function buildAgentEvalCheck() {
  return {
    gateId: 'agent-eval',
    script: '.claude/core/scripts/hardening/agent-eval-autopilot.js',
    args: ['--output', 'json'],
    timeoutMs: 120000,
    validate: validateAgentEvalPayload,
    status: (payload) => (payload.criticalIssues > 0 ? 'FAIL' : 'PASS'),
    summaryMessage: (payload) => `Agent eval globalAvg=${payload.globalAvg}; criticalIssues=${payload.criticalIssues}`,
    totals: (payload) => ({
      agents: payload.agents || 0,
      critical_issues: payload.criticalIssues || 0
    }),
    producer: 'agent-eval-autopilot',
    targetScope: '.claude/agents/*.md',
    filesScanned: (payload) => payload.agents || 0,
    violationsCount: (payload) => payload.criticalIssues || 0,
    findings: buildAgentEvalFindings
  };
}

function buildRsiCheck() {
  return {
    gateId: 'rsi',
    script: '.claude/core/scripts/hardening/rsi-loop.js',
    args: ['--diagnose-only'],
    timeoutMs: 120000,
    validate: validateRsiPayload,
    status: () => 'PASS',
    summaryMessage: (payload) => {
      const diagnosed = payload.phases?.observe?.total_diagnosed || 0;
      return `RSI diagnose-only found ${diagnosed} eligible agent(s)`;
    },
    totals: (payload) => ({
      total_diagnosed: payload.phases?.observe?.total_diagnosed || 0
    }),
    producer: 'rsi-loop',
    targetScope: '.claude/agents/*.md',
    filesScanned: () => 0,
    violationsCount: (payload) => payload.phases?.observe?.total_diagnosed || 0,
    findings: buildRsiFindings
  };
}

function buildRulesDriftCheck() {
  return {
    gateId: 'rules-drift',
    script: '.claude/core/scripts/rules/rules-drift-detector.js',
    args: ['--output', 'json'],
    validate: validateRulesDriftPayload,
    status: (payload) => ((payload.drifts || []).some((drift) => drift.drift) ? 'FAIL' : 'PASS'),
    summaryMessage: (payload) => `Rules drift detector found ${(payload.drifts || []).filter((drift) => drift.drift).length} drifted section(s)`,
    totals: (payload) => ({
      drifts: (payload.drifts || []).filter((drift) => drift.drift).length
    }),
    producer: 'rules-drift-detector',
    targetScope: '.claude/rules/**/*.md',
    filesScanned: () => 0,
    violationsCount: (payload) => (payload.drifts || []).filter((drift) => drift.drift).length,
    findings: buildRulesDriftFindings
  };
}

function buildStructuredChecks() {
  return {
    hooks: buildHookCheck(),
    scripts: buildScriptsCheck(),
    drift: buildDriftCheck(),
    rules: buildRulesCheck(),
    cleancode: buildCleancodeCheck(),
    'agent-eval': buildAgentEvalCheck(),
    rsi: buildRsiCheck(),
    'rules-drift': buildRulesDriftCheck()
  };
}

module.exports = {
  buildStructuredChecks,
  validateHooksPayload,
  validateScriptsPayload,
  validateDriftPayload,
  validateAgentEvalPayload,
  validateRsiPayload,
  validateRulesDriftPayload
};
