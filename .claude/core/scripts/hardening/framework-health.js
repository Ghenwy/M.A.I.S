#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework Health
 *
 * Consolidated reality report for hardening baseline and release readiness.
 */

const fs = require('fs');
const path = require('path');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  runNodeScript,
  runCommand,
  writeReport,
  nowIso
} = require('./hardening-utils');
const {
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION,
  validateGateResultShape
} = require('../shared/gate-emitter');

const GATE_ARTIFACTS_DIR = '.claude/Framework/reports/hardening/latest/gates';
const ALL_CHECKS = [
  'hooks',
  'scripts',
  'drift',
  'security',
  'tests',
  'rules',
  'cleancode',
  'rules-drift',
  'agent-eval',
  'rsi'
];

function printUsage() {
  console.log(`
MAIS+ Framework Health

Usage:
  node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict

Options:
  --check <set>        all|hooks,scripts,drift,security,tests,rules,cleancode,rules-drift,agent-eval,rsi (default: all)
  --output json|text   Output format (default: json)
  --no-write           Do not overwrite canonical latest report
  --strict             Exit non-zero on blocking findings
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    check: 'all',
    noWrite: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') args.check = argv[++i] || 'all';
    if (arg === '--no-write') args.noWrite = true;
  }

  return args;
}

function resolveChecks(checkArg) {
  if (!checkArg || checkArg === 'all') return ALL_CHECKS;
  const selected = checkArg.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return selected.filter(s => ALL_CHECKS.includes(s));
}

function classifySeverityToPriority(severity) {
  if (severity === 'CRITICAL') return 'P0';
  if (severity === 'HIGH') return 'P1';
  if (severity === 'MEDIUM') return 'P2';
  return 'P3';
}

function collectFindingsFromIssueList(issues, source) {
  const findings = [];
  for (const issue of issues || []) {
    const severity = issue.severity || 'LOW';
    findings.push({
      source,
      code: issue.code || 'UNKNOWN',
      severity,
      priority: classifySeverityToPriority(severity),
      message: issue.message || 'No message',
      details: issue
    });
  }
  return findings;
}

function parseJsonStrict(text) {
  if (!text || !text.trim()) {
    return {
      ok: false,
      reason: 'EMPTY_STDOUT',
      message: 'Gate produced empty stdout while JSON output was required'
    };
  }

  try {
    return {
      ok: true,
      value: JSON.parse(text.trim())
    };
  } catch (error) {
    return {
      ok: false,
      reason: 'INVALID_JSON',
      message: `Gate emitted invalid JSON: ${error.message}`
    };
  }
}

function buildGateEvidence(producer, targetScope, filesScanned, violationsCount) {
  return {
    generated_at: nowIso(),
    producer,
    target_scope: targetScope || '',
    files_scanned: filesScanned || 0,
    violations_count: violationsCount || 0
  };
}

function createBrokenGateResult(gateId, run, message, details = {}, legacy = {}) {
  return {
    gate_id: gateId,
    status: 'BROKEN_GATE',
    exit_code: Number.isInteger(run?.exitCode) ? run.exitCode : 1,
    summary: {
      message,
      totals: legacy.summary?.totals || {}
    },
    evidence: buildGateEvidence(
      gateId,
      details.target_scope,
      details.files_scanned,
      details.violations_count
    ),
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    error: {
      message,
      details: {
        ...details,
        stdout_present: Boolean(run?.stdout && run.stdout.trim()),
        stderr_present: Boolean(run?.stderr && run.stderr.trim()),
        exit_code: run?.exitCode,
        signal: run?.signal || null,
        timed_out: Boolean(run?.timedOut),
        error_message: run?.errorMessage || null
      }
    },
    ...legacy
  };
}

function createBrokenGateFinding(gateId, result) {
  return {
    source: gateId,
    code: `${gateId.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-BROKEN-GATE`,
    severity: 'CRITICAL',
    priority: 'P0',
    message: result.summary?.message || 'Broken gate detected',
    details: result.error?.details || {}
  };
}

function annotateGenericCheckResult(gateId, payload, run, options = {}) {
  const status = options.status || 'PASS';
  const legacySummary = payload.summary && typeof payload.summary === 'object'
    ? payload.summary
    : {};

  return {
    ...payload,
    gate_id: gateId,
    status,
    exit_code: Number.isInteger(run.exitCode) ? run.exitCode : 0,
    summary: {
      ...legacySummary,
      message: legacySummary.message || options.summaryMessage || `${gateId} completed with status ${status}`,
      totals: legacySummary.totals || options.totals || {}
    },
    evidence: buildGateEvidence(
      options.producer || gateId,
      options.targetScope,
      options.filesScanned,
      options.violationsCount
    ),
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION
  };
}

function validateProducedGateResult(expectedGateId, run, payload) {
  const shape = validateGateResultShape(payload);
  if (!shape.valid) {
    return {
      valid: false,
      message: `Gate emitted invalid result shape: ${shape.errors.join('; ')}`
    };
  }

  if (payload.gate_id !== expectedGateId) {
    return {
      valid: false,
      message: `Gate emitted unexpected gate_id "${payload.gate_id}" (expected "${expectedGateId}")`
    };
  }

  if (payload.exit_code !== run.exitCode) {
    return {
      valid: false,
      message: `Gate exit_code mismatch: payload=${payload.exit_code} runtime=${run.exitCode}`
    };
  }

  if (payload.status === 'PASS' && run.exitCode !== 0) {
    return {
      valid: false,
      message: `Gate declared PASS with non-zero runtime exit code ${run.exitCode}`
    };
  }

  if (payload.status === 'FAIL' && run.exitCode === 0) {
    return {
      valid: false,
      message: 'Gate declared FAIL with zero runtime exit code'
    };
  }

  if (payload.status === 'BROKEN_GATE' && run.exitCode === 0) {
    return {
      valid: false,
      message: 'Gate declared BROKEN_GATE with zero runtime exit code'
    };
  }

  if (payload.status === 'SKIPPED_BY_POLICY' && run.exitCode !== 0) {
    return {
      valid: false,
      message: 'Gate declared SKIPPED_BY_POLICY with non-zero runtime exit code'
    };
  }

  return { valid: true };
}

function writeGateArtifacts(gateId, run, payload) {
  const baseDir = path.join(PROJECT_ROOT, GATE_ARTIFACTS_DIR);
  fs.mkdirSync(baseDir, { recursive: true });
  fs.writeFileSync(path.join(baseDir, `${gateId}.json`), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(baseDir, `${gateId}.stdout.log`), run?.stdout || '', 'utf8');
  fs.writeFileSync(path.join(baseDir, `${gateId}.stderr.log`), run?.stderr || '', 'utf8');
}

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

function runStructuredCheck(definition) {
  const run = runNodeScript(definition.script, definition.args);

  if (run.timedOut || run.errorMessage) {
    const broken = createBrokenGateResult(
      definition.gateId,
      run,
      `${definition.gateId} failed to execute cleanly`,
      { target_scope: definition.targetScope }
    );
    writeGateArtifacts(definition.gateId, run, broken);
    return { result: broken, findings: [createBrokenGateFinding(definition.gateId, broken)] };
  }

  const parsed = parseJsonStrict(run.stdout);
  if (!parsed.ok) {
    const broken = createBrokenGateResult(
      definition.gateId,
      run,
      `${definition.gateId} did not produce valid structured output`,
      {
        target_scope: definition.targetScope,
        reason: parsed.reason,
        parse_message: parsed.message
      }
    );
    writeGateArtifacts(definition.gateId, run, broken);
    return { result: broken, findings: [createBrokenGateFinding(definition.gateId, broken)] };
  }

  const payload = parsed.value;

  if (definition.requiresGateContract) {
    const validation = validateProducedGateResult(definition.gateId, run, payload);
    if (!validation.valid) {
      const broken = createBrokenGateResult(
        definition.gateId,
        run,
        validation.message,
        { target_scope: definition.targetScope }
      );
      writeGateArtifacts(definition.gateId, run, broken);
      return { result: broken, findings: [createBrokenGateFinding(definition.gateId, broken)] };
    }

    writeGateArtifacts(definition.gateId, run, payload);
    const findings = definition.findings(payload);
    return { result: payload, findings };
  }

  if (!definition.validate(payload)) {
    const broken = createBrokenGateResult(
      definition.gateId,
      run,
      `${definition.gateId} emitted JSON without the minimum required shape`,
      { target_scope: definition.targetScope }
    );
    writeGateArtifacts(definition.gateId, run, broken);
    return { result: broken, findings: [createBrokenGateFinding(definition.gateId, broken)] };
  }

  const normalized = annotateGenericCheckResult(definition.gateId, payload, run, {
    status: definition.status(payload, run),
    summaryMessage: definition.summaryMessage(payload, run),
    totals: definition.totals(payload),
    producer: definition.producer,
    targetScope: definition.targetScope,
    filesScanned: definition.filesScanned(payload),
    violationsCount: definition.violationsCount(payload)
  });

  writeGateArtifacts(definition.gateId, run, normalized);
  return {
    result: normalized,
    findings: definition.findings(normalized)
  };
}

function evaluateSecurity() {
  const auditRun = runCommand('npm', ['audit', '--json']);
  const outdatedRun = runCommand('npm', ['outdated', '--json']);

  if (auditRun.timedOut || auditRun.errorMessage) {
    const broken = createBrokenGateResult(
      'security',
      auditRun,
      'security audit failed to execute cleanly',
      { target_scope: 'npm audit --json' }
    );
    writeGateArtifacts('security', {
      stdout: auditRun.stdout,
      stderr: auditRun.stderr,
      exitCode: auditRun.exitCode
    }, broken);
    return { result: broken, findings: [createBrokenGateFinding('security', broken)] };
  }

  const parsedAudit = parseJsonStrict(auditRun.stdout || auditRun.stderr);
  if (!parsedAudit.ok) {
    const broken = createBrokenGateResult(
      'security',
      auditRun,
      'security audit did not produce valid JSON output',
      {
        target_scope: 'npm audit --json',
        reason: parsedAudit.reason,
        parse_message: parsedAudit.message
      }
    );
    writeGateArtifacts('security', {
      stdout: `${auditRun.stdout}\n\n--- npm outdated stdout ---\n${outdatedRun.stdout}`,
      stderr: `${auditRun.stderr}\n\n--- npm outdated stderr ---\n${outdatedRun.stderr}`,
      exitCode: auditRun.exitCode
    }, broken);
    return { result: broken, findings: [createBrokenGateFinding('security', broken)] };
  }

  let outdatedJson = {};
  if (outdatedRun.stdout && outdatedRun.stdout.trim()) {
    const parsedOutdated = parseJsonStrict(outdatedRun.stdout);
    if (!parsedOutdated.ok) {
      const broken = createBrokenGateResult(
        'security',
        outdatedRun,
        'npm outdated did not produce valid JSON output',
        {
          target_scope: 'npm outdated --json',
          reason: parsedOutdated.reason,
          parse_message: parsedOutdated.message
        }
      );
      writeGateArtifacts('security', {
        stdout: `${auditRun.stdout}\n\n--- npm outdated stdout ---\n${outdatedRun.stdout}`,
        stderr: `${auditRun.stderr}\n\n--- npm outdated stderr ---\n${outdatedRun.stderr}`,
        exitCode: outdatedRun.exitCode
      }, broken);
      return { result: broken, findings: [createBrokenGateFinding('security', broken)] };
    }
    outdatedJson = parsedOutdated.value;
  }

  const vuln = parsedAudit.value?.metadata?.vulnerabilities || {};
  const high = vuln.high || 0;
  const critical = vuln.critical || 0;
  const moderate = vuln.moderate || 0;
  const low = vuln.low || 0;
  const info = vuln.info || 0;
  const outdatedCount = outdatedJson && typeof outdatedJson === 'object'
    ? Object.keys(outdatedJson).length
    : 0;

  const findings = [];
  if (critical > 0) {
    findings.push({
      source: 'security',
      code: 'SECURITY-CRITICAL-VULNERABILITIES',
      severity: 'CRITICAL',
      priority: 'P0',
      message: `npm audit reported ${critical} critical vulnerabilities`,
      details: { critical, high }
    });
  }
  if (high > 0) {
    findings.push({
      source: 'security',
      code: 'SECURITY-HIGH-VULNERABILITIES',
      severity: 'HIGH',
      priority: 'P1',
      message: `npm audit reported ${high} high vulnerabilities`,
      details: { critical, high }
    });
  }
  if (outdatedCount > 0) {
    findings.push({
      source: 'security',
      code: 'DEPENDENCIES-OUTDATED',
      severity: 'LOW',
      priority: 'P3',
      message: `${outdatedCount} outdated dependency entries detected`,
      details: { outdated_count: outdatedCount }
    });
  }

  const result = annotateGenericCheckResult('security', {
    audit_exit_code: auditRun.exitCode,
    outdated_exit_code: outdatedRun.exitCode,
    vulnerabilities: { critical, high, moderate, low, info },
    outdated_count: outdatedCount,
    findings
  }, { exitCode: auditRun.exitCode }, {
    status: critical > 0 || high > 0 ? 'FAIL' : 'PASS',
    summaryMessage: critical > 0 || high > 0
      ? `Security check found critical=${critical}, high=${high}, outdated=${outdatedCount}`
      : `Security check found no blocking vulnerabilities (outdated=${outdatedCount})`,
    totals: {
      vulnerabilities_total: vuln.total || 0,
      critical,
      high,
      outdated: outdatedCount
    },
    producer: 'security',
    targetScope: 'npm audit --json + npm outdated --json',
    filesScanned: 0,
    violationsCount: findings.length
  });

  writeGateArtifacts('security', {
    stdout: `${auditRun.stdout}\n\n--- npm outdated stdout ---\n${outdatedRun.stdout}`,
    stderr: `${auditRun.stderr}\n\n--- npm outdated stderr ---\n${outdatedRun.stderr}`,
    exitCode: auditRun.exitCode
  }, result);

  return { result, findings };
}

function evaluateTests() {
  const run = runNodeScript('.claude/core/test/runner.js', ['--all']);
  const passed = run.exitCode === 0;

  const result = annotateGenericCheckResult('tests', {
    success: passed
  }, run, {
    status: passed ? 'PASS' : 'FAIL',
    summaryMessage: passed
      ? 'Global test runner passed'
      : `Global test runner failed with exit code ${run.exitCode}`,
    totals: {
      exit_code: run.exitCode
    },
    producer: 'tests',
    targetScope: '.claude/core/test/runner.js --all',
    filesScanned: 0,
    violationsCount: passed ? 0 : 1
  });

  writeGateArtifacts('tests', run, result);

  const findings = [];
  if (!passed) {
    findings.push({
      source: 'tests',
      code: 'TESTS-FAILED',
      severity: 'CRITICAL',
      priority: 'P0',
      message: 'Global test runner failed',
      details: { exit_code: run.exitCode }
    });
  }

  return { result, findings };
}

function runChecks(selectedChecks, rawCheckArg) {
  const results = {};
  let allFindings = [];

  if (rawCheckArg && rawCheckArg !== 'all' && selectedChecks.length === 0) {
    allFindings.push({
      source: 'framework-health',
      code: 'UNKNOWN-CHECK-SELECTION',
      severity: 'MEDIUM',
      priority: 'P2',
      message: `No valid checks resolved from --check "${rawCheckArg}"`,
      details: { requested: rawCheckArg, allowed: ALL_CHECKS }
    });
  }

  const structuredChecks = {
    hooks: {
      gateId: 'hooks',
      script: '.claude/core/scripts/hardening/hook-health.js',
      args: ['--settings', '.claude/settings.template.json', '--output', 'json'],
      validate: validateHooksPayload,
      status: payload => (payload.success === true ? 'PASS' : 'FAIL'),
      summaryMessage: payload => `Hook integrity ${payload.summary?.integrity_percent ?? 'unknown'}%`,
      totals: payload => ({
        total_events: payload.summary?.total_events || 0,
        total_hook_entries: payload.summary?.total_hook_entries || 0,
        issues: Array.isArray(payload.issues) ? payload.issues.length : 0
      }),
      producer: 'hook-health',
      targetScope: '.claude/settings.template.json',
      filesScanned: () => 0,
      violationsCount: payload => Array.isArray(payload.issues) ? payload.issues.length : 0,
      findings: payload => collectFindingsFromIssueList(payload.issues, 'hook-health')
    },
    scripts: {
      gateId: 'scripts',
      script: '.claude/core/scripts/hardening/script-usage-audit.js',
      args: ['--output', 'json'],
      validate: validateScriptsPayload,
      status: payload => {
        const unknownOwners = payload.summary?.unknown_owner_count || 0;
        const orphanCount = payload.summary?.by_status?.ORPHAN || 0;
        return unknownOwners > 0 || orphanCount > 0 ? 'FAIL' : 'PASS';
      },
      summaryMessage: payload => {
        const totalScripts = payload.summary?.total_scripts || 0;
        const unknownOwners = payload.summary?.unknown_owner_count || 0;
        const orphanCount = payload.summary?.by_status?.ORPHAN || 0;
        return `Script usage audit scanned ${totalScripts} scripts; unknown owners=${unknownOwners}; orphans=${orphanCount}`;
      },
      totals: payload => ({
        total_scripts: payload.summary?.total_scripts || 0,
        unknown_owner_count: payload.summary?.unknown_owner_count || 0,
        orphan_count: payload.summary?.by_status?.ORPHAN || 0
      }),
      producer: 'script-usage-audit',
      targetScope: '.claude/core/scripts/**/*.js',
      filesScanned: payload => payload.summary?.total_scripts || 0,
      violationsCount: payload => (payload.summary?.unknown_owner_count || 0) + (payload.summary?.by_status?.ORPHAN || 0),
      findings: payload => {
        const findings = [];
        if ((payload.summary?.unknown_owner_count || 0) > 0) {
          findings.push({
            source: 'script-usage-audit',
            code: 'SCRIPTS-UNKNOWN-OWNER',
            severity: 'HIGH',
            priority: 'P1',
            message: `${payload.summary.unknown_owner_count} scripts without owner`,
            details: { paths: payload.unknown_owner || [] }
          });
        }
        if ((payload.summary?.by_status?.ORPHAN || 0) > 0) {
          findings.push({
            source: 'script-usage-audit',
            code: 'SCRIPTS-ORPHAN-DETECTED',
            severity: 'MEDIUM',
            priority: 'P2',
            message: `${payload.summary.by_status.ORPHAN} orphan scripts detected`,
            details: { orphan_count: payload.summary.by_status.ORPHAN }
          });
        }
        return findings;
      }
    },
    drift: {
      gateId: 'drift',
      script: '.claude/core/scripts/hardening/drift-detector.js',
      args: ['--source', '.claude/commands', '--runtime', '.claude/core/scripts', '--output', 'json'],
      validate: validateDriftPayload,
      status: payload => ((payload.summary?.total_issues || 0) > 0 ? 'FAIL' : 'PASS'),
      summaryMessage: payload => `Drift detector found ${payload.summary?.total_issues || 0} issue(s)`,
      totals: payload => ({
        total_issues: payload.summary?.total_issues || 0,
        critical: payload.summary?.by_severity?.CRITICAL || 0
      }),
      producer: 'drift-detector',
      targetScope: '.claude/commands -> .claude/core/scripts',
      filesScanned: payload => payload.summary?.command_files || 0,
      violationsCount: payload => payload.summary?.total_issues || 0,
      findings: payload => collectFindingsFromIssueList(payload.issues, 'drift-detector')
    },
    rules: {
      gateId: 'rules-frontmatter',
      script: '.claude/core/scripts/rules/validators/frontmatter-validator.js',
      args: ['--output', 'json'],
      requiresGateContract: true,
      targetScope: '.claude/rules/*.md',
      findings: payload => {
        const findings = [];
        if (payload.status === 'BROKEN_GATE') {
          findings.push(createBrokenGateFinding('rules-frontmatter', payload));
          return findings;
        }

        if (!payload.valid) {
          const invalidFiles = (payload.files || []).filter(file => !file.valid);
          for (const file of invalidFiles) {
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
        }

        return findings;
      }
    },
    cleancode: {
      gateId: 'cleancode',
      script: '.claude/core/scripts/rules/cleancode-gate.js',
      args: ['--all', '--output', 'json'],
      requiresGateContract: true,
      targetScope: '.claude/core/scripts/**/*.js',
      findings: payload => {
        if (payload.status === 'BROKEN_GATE') {
          return [createBrokenGateFinding('cleancode', payload)];
        }

        const count = (payload.violations || []).length;
        if (!payload.pass) {
          return [{
            source: 'cleancode',
            code: 'CLEANCODE-VIOLATIONS',
            severity: 'HIGH',
            priority: 'P1',
            message: `${count} CleanCode violation(s) detected`,
            details: {
              violations_count: count,
              files_scanned: payload.files_scanned
            }
          }];
        }

        return [];
      }
    },
    'agent-eval': {
      gateId: 'agent-eval',
      script: '.claude/core/scripts/hardening/agent-eval-autopilot.js',
      args: ['--output', 'json'],
      validate: validateAgentEvalPayload,
      status: payload => (payload.criticalIssues > 0 ? 'FAIL' : 'PASS'),
      summaryMessage: payload => `Agent eval globalAvg=${payload.globalAvg}; criticalIssues=${payload.criticalIssues}`,
      totals: payload => ({
        agents: payload.agents || 0,
        critical_issues: payload.criticalIssues || 0
      }),
      producer: 'agent-eval-autopilot',
      targetScope: '.claude/agents/*.md',
      filesScanned: payload => payload.agents || 0,
      violationsCount: payload => payload.criticalIssues || 0,
      findings: payload => {
        if (payload.criticalIssues > 0) {
          return [{
            source: 'agent-eval',
            code: 'AGENT-EVAL-001',
            severity: 'HIGH',
            priority: 'P1',
            message: `${payload.criticalIssues} critical agent quality issues detected (avg=${payload.globalAvg})`,
            details: 'Run: node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text'
          }];
        }
        return [];
      }
    },
    rsi: {
      gateId: 'rsi',
      script: '.claude/core/scripts/hardening/rsi-loop.js',
      args: ['--diagnose-only'],
      validate: validateRsiPayload,
      status: () => 'PASS',
      summaryMessage: payload => {
        const diagnosed = payload.phases?.observe?.total_diagnosed || 0;
        return `RSI diagnose-only found ${diagnosed} eligible agent(s)`;
      },
      totals: payload => ({
        total_diagnosed: payload.phases?.observe?.total_diagnosed || 0
      }),
      producer: 'rsi-loop',
      targetScope: '.claude/agents/*.md',
      filesScanned: () => 0,
      violationsCount: payload => payload.phases?.observe?.total_diagnosed || 0,
      findings: payload => {
        const diagnosed = payload.phases?.observe?.total_diagnosed || 0;
        if (diagnosed > 5) {
          return [{
            source: 'rsi',
            code: 'RSI-ELIGIBLE-HIGH',
            severity: 'MEDIUM',
            priority: 'P2',
            message: `${diagnosed} agents eligible for RSI improvement cycle`,
            details: 'Run: node .claude/core/scripts/hardening/rsi-loop.js --all-eligible'
          }];
        }
        return [];
      }
    },
    'rules-drift': {
      gateId: 'rules-drift',
      script: '.claude/core/scripts/rules/rules-drift-detector.js',
      args: ['--output', 'json'],
      validate: validateRulesDriftPayload,
      status: payload => {
        const actualDrifts = (payload.drifts || []).filter(drift => drift.drift);
        return actualDrifts.length > 0 ? 'FAIL' : 'PASS';
      },
      summaryMessage: payload => {
        const actualDrifts = (payload.drifts || []).filter(drift => drift.drift);
        return `Rules drift detector found ${actualDrifts.length} drifted section(s)`;
      },
      totals: payload => ({
        drifts: (payload.drifts || []).filter(drift => drift.drift).length
      }),
      producer: 'rules-drift-detector',
      targetScope: '.claude/rules/**/*.md',
      filesScanned: () => 0,
      violationsCount: payload => (payload.drifts || []).filter(drift => drift.drift).length,
      findings: payload => {
        const findings = [];
        const actualDrifts = (payload.drifts || []).filter(drift => drift.drift);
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
    }
  };

  for (const check of selectedChecks) {
    if (check === 'security') {
      const { result, findings } = evaluateSecurity();
      results.security = result;
      allFindings = allFindings.concat(findings);
      continue;
    }

    if (check === 'tests') {
      const { result, findings } = evaluateTests();
      results.tests = result;
      allFindings = allFindings.concat(findings);
      continue;
    }

    const definition = structuredChecks[check];
    if (!definition) {
      continue;
    }

    const { result, findings } = runStructuredCheck(definition);
    results[check] = result;
    allFindings = allFindings.concat(findings);
  }

  return { results, findings: allFindings };
}

function summarizeFindings(findings) {
  const summary = {
    total: findings.length,
    by_priority: { P0: 0, P1: 0, P2: 0, P3: 0 },
    by_severity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
  };
  for (const finding of findings) {
    summary.by_priority[finding.priority] = (summary.by_priority[finding.priority] || 0) + 1;
    summary.by_severity[finding.severity] = (summary.by_severity[finding.severity] || 0) + 1;
  }
  return summary;
}

function gateStatus(findings) {
  const p0 = findings.filter(finding => finding.priority === 'P0').length;
  const p1 = findings.filter(finding => finding.priority === 'P1').length;
  if (p0 > 0 || p1 > 0) {
    return {
      status: 'BLOCK',
      reason: 'P0/P1 findings present'
    };
  }
  return {
    status: 'PASS',
    reason: 'No P0/P1 findings'
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const selectedChecks = resolveChecks(args.check);
  const { results, findings } = runChecks(selectedChecks, args.check);
  const summary = summarizeFindings(findings);
  const gate = gateStatus(findings);

  const report = {
    metadata: {
      generated_at: nowIso(),
      project_root: PROJECT_ROOT.replace(/\\/g, '/'),
      checks: selectedChecks
    },
    checks_ran: selectedChecks,
    taxonomy: {
      priorities: ['P0', 'P1', 'P2', 'P3'],
      severity: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
    },
    summary,
    gate,
    results,
    findings
  };

  const reportPath = args.noWrite
    ? '.claude/Framework/reports/hardening/latest/framework_health_report.json'
    : writeReport(
      '.claude/Framework/reports/hardening/latest/framework_health_report.json',
      report
    );

  const violationSources = ['rules-drift', 'cleancode'];
  if (!args.noWrite && selectedChecks.some(check => violationSources.includes(check))) {
    runNodeScript('.claude/core/scripts/rules/violation-logger.js', [
      '--input', reportPath,
      '--output', 'json'
    ]);
  }

  if (args.output === 'text') {
    console.log(`
Framework Health Report
========================
Checks: ${report.checks_ran.join(', ')}
Generated: ${report.metadata.generated_at}

Summary
-------
Total Findings: ${report.summary.total}
By Priority: P0=${report.summary.by_priority.P0} P1=${report.summary.by_priority.P1} P2=${report.summary.by_priority.P2} P3=${report.summary.by_priority.P3}
By Severity: CRITICAL=${report.summary.by_severity.CRITICAL} HIGH=${report.summary.by_severity.HIGH} MEDIUM=${report.summary.by_severity.MEDIUM} LOW=${report.summary.by_severity.LOW}

Gate Status: ${report.gate.status} (${report.gate.reason})
Canonical report write: ${args.noWrite ? 'suppressed' : 'enabled'}
`);
  } else {
    console.log(JSON.stringify(report));
  }

  if (args.strict && gate.status === 'BLOCK') {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  ALL_CHECKS,
  resolveChecks,
  parseJsonStrict,
  createBrokenGateResult,
  annotateGenericCheckResult,
  validateProducedGateResult,
  runChecks,
  summarizeFindings,
  gateStatus
};
