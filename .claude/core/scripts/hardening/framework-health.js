#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework Health
 *
 * Consolidated reality report for hardening baseline and release readiness.
 */

const fs = require('fs');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  runNodeScript,
  runCommand,
  writeReport,
  nowIso
} = require('./hardening-utils');
const {
  parseJsonStrict,
  createBrokenGateResult,
  createBrokenGateFinding,
  annotateGenericCheckResult,
  validateProducedGateResult,
  writeGateArtifacts,
  runStructuredCheck
} = require('./hardening-health-core');
const { buildStructuredChecks } = require('./hardening-health-checks');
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
// --audit-level=high keeps the exit code coherent with the gate status: the
// gate blocks on critical/high only, and the JSON counts are not filtered.
const AUDIT_ARGS = ['audit', '--json', '--audit-level=high'];
const AUDIT_SCOPE = 'pnpm audit --json --audit-level=high';
const OUTDATED_SCOPE = 'pnpm outdated --recursive --json';
const AUDIT_LEVELS = ['critical', 'high', 'moderate', 'low', 'info'];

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

function buildCombinedSecurityOutput(auditRun, outdatedRun) {
  return {
    stdout: `${auditRun.stdout}\n\n--- pnpm outdated stdout ---\n${outdatedRun.stdout}`,
    stderr: `${auditRun.stderr}\n\n--- pnpm outdated stderr ---\n${outdatedRun.stderr}`,
    exitCode: auditRun.exitCode
  };
}

function createSecurityBrokenResult(run, message, details, artifactRun) {
  const broken = createBrokenGateResult('security', run, message, details);
  writeGateArtifacts('security', artifactRun || run, broken);
  return { result: broken, findings: [createBrokenGateFinding('security', broken)] };
}

function buildSecurityFindings(critical, high, outdatedCount) {
  const findings = [];
  if (critical > 0) {
    findings.push({
      source: 'security',
      code: 'SECURITY-CRITICAL-VULNERABILITIES',
      severity: 'CRITICAL',
      priority: 'P0',
      message: `pnpm audit reported ${critical} critical vulnerabilities`,
      details: { critical, high }
    });
  }
  if (high > 0) {
    findings.push({
      source: 'security',
      code: 'SECURITY-HIGH-VULNERABILITIES',
      severity: 'HIGH',
      priority: 'P1',
      message: `pnpm audit reported ${high} high vulnerabilities`,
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
  return findings;
}

function parseOutdatedJson(outdatedRun, auditRun, artifactRun) {
  if (!outdatedRun.stdout || !outdatedRun.stdout.trim()) {
    return { ok: true, value: {} };
  }

  const parsedOutdated = parseJsonStrict(outdatedRun.stdout);
  if (!parsedOutdated.ok) {
    return {
      ok: false,
      broken: createSecurityBrokenResult(
        outdatedRun,
        'pnpm outdated did not produce valid JSON output',
        {
          target_scope: OUTDATED_SCOPE,
          reason: parsedOutdated.reason,
          parse_message: parsedOutdated.message
        },
        artifactRun || buildCombinedSecurityOutput(auditRun, outdatedRun)
      )
    };
  }
  return { ok: true, value: parsedOutdated.value };
}

function parseAuditJson(auditRun, artifactRun) {
  const parsedAudit = parseJsonStrict(auditRun.stdout || auditRun.stderr);
  if (!parsedAudit.ok) {
    return {
      ok: false,
      broken: createSecurityBrokenResult(
        auditRun,
        'security audit did not produce valid JSON output',
        {
          target_scope: AUDIT_SCOPE,
          reason: parsedAudit.reason,
          parse_message: parsedAudit.message
        },
        artifactRun
      )
    };
  }
  return { ok: true, value: parsedAudit.value };
}

/**
 * Reads the per-severity counts from `pnpm audit --json`.
 * Without network or lockfile pnpm still prints valid JSON (an error object)
 * that carries no counts; reading that as "0 vulnerabilities" made the gate
 * report PASS without having audited anything.
 *
 * @param {unknown} auditValue Parsed stdout of `pnpm audit --json`.
 * @returns {{ok: true, counts: Record<string, number>} | {ok: false, reason: string}}
 */
function readAuditCounts(auditValue) {
  const metadata = auditValue && typeof auditValue === 'object' ? auditValue.metadata : null;
  const vulnerabilities = metadata && typeof metadata === 'object' ? metadata.vulnerabilities : null;
  if (!vulnerabilities || typeof vulnerabilities !== 'object') {
    return { ok: false, reason: 'MISSING_VULNERABILITY_COUNTS' };
  }

  const counts = {};
  for (const level of AUDIT_LEVELS) {
    const value = vulnerabilities[level];
    const isCount = Number.isInteger(value) && value >= 0;
    if (!isCount) {
      return { ok: false, reason: 'INVALID_VULNERABILITY_COUNTS' };
    }
    counts[level] = value;
  }
  return { ok: true, counts };
}

function evaluateSecurity() {
  const auditRun = runCommand('pnpm', AUDIT_ARGS);
  const outdatedRun = runCommand('pnpm', ['outdated', '--recursive', '--json']);
  const artifactRun = buildCombinedSecurityOutput(auditRun, outdatedRun);

  if (auditRun.timedOut || auditRun.errorMessage) {
    return createSecurityBrokenResult(
      auditRun,
      'security audit failed to execute cleanly',
      { target_scope: AUDIT_SCOPE },
      artifactRun
    );
  }

  const auditJsonResult = parseAuditJson(auditRun, artifactRun);
  if (!auditJsonResult.ok) {
    return auditJsonResult.broken;
  }

  const outdatedJsonResult = parseOutdatedJson(outdatedRun, auditRun, artifactRun);
  if (!outdatedJsonResult.ok) {
    return outdatedJsonResult.broken;
  }

  const auditCounts = readAuditCounts(auditJsonResult.value);
  if (!auditCounts.ok) {
    return createSecurityBrokenResult(
      auditRun,
      'security audit returned no vulnerability counts',
      { target_scope: AUDIT_SCOPE, reason: auditCounts.reason },
      artifactRun
    );
  }

  const { critical, high, moderate, low, info } = auditCounts.counts;
  const vulnerabilitiesTotal = critical + high + moderate + low + info;
  const outdatedCount = outdatedJsonResult.value && typeof outdatedJsonResult.value === 'object'
    ? Object.keys(outdatedJsonResult.value).length
    : 0;
  const findings = buildSecurityFindings(critical, high, outdatedCount);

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
      vulnerabilities_total: vulnerabilitiesTotal,
      critical,
      high,
      outdated: outdatedCount
    },
    producer: 'security',
    targetScope: `${AUDIT_SCOPE} + ${OUTDATED_SCOPE}`,
    filesScanned: 0,
    violationsCount: findings.length
  });

  writeGateArtifacts('security', artifactRun, result);

  return { result, findings };
}

function evaluateTests() {
  const run = runNodeScript('.claude/core/test/runner.js', ['--group=framework-health'], {
    timeoutMs: 480000
  });
  const passed = run.exitCode === 0;

  const result = annotateGenericCheckResult('tests', {
    success: passed
  }, run, {
    status: passed ? 'PASS' : 'FAIL',
    summaryMessage: passed
      ? 'Framework-health test runner passed'
      : `Global test runner failed with exit code ${run.exitCode}`,
    totals: {
      exit_code: run.exitCode
    },
    producer: 'tests',
    targetScope: '.claude/core/test/runner.js --group=framework-health',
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
  const structuredChecks = buildStructuredChecks();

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
  readAuditCounts,
  runChecks,
  summarizeFindings,
  gateStatus
};
