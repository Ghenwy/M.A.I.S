#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Framework Health
 *
 * Consolidated reality report for hardening baseline and release readiness.
 */

const {
  PROJECT_ROOT,
  parseCommonArgs,
  runNodeScript,
  runCommand,
  tryParseJson,
  writeReport,
  nowIso
} = require('./hardening-utils');

function printUsage() {
  console.log(`
MAIS+ Framework Health

Usage:
  node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict

Options:
  --check <set>        all|hooks,scripts,drift,security,tests,rules,cleancode,rules-drift,agent-eval (default: all)
  --output json|text   Output format (default: json)
  --strict             Exit non-zero on blocking findings
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    check: 'all'
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') args.check = argv[++i] || 'all';
  }

  return args;
}

function resolveChecks(checkArg) {
  const all = ['hooks', 'scripts', 'drift', 'security', 'tests', 'rules', 'cleancode', 'rules-drift', 'agent-eval', 'rsi'];
  if (!checkArg || checkArg === 'all') return all;
  const selected = checkArg.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return selected.filter(s => all.includes(s));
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

function evaluateSecurity() {
  const auditResult = runCommand('npm', ['audit', '--json']);
  const auditJson = tryParseJson(auditResult.stdout || auditResult.stderr, {
    metadata: { vulnerabilities: { high: 0, critical: 0, moderate: 0, low: 0, info: 0, total: 0 } }
  });

  const vuln = (auditJson.metadata && auditJson.metadata.vulnerabilities) || {};
  const high = vuln.high || 0;
  const critical = vuln.critical || 0;

  const findings = [];
  if (critical > 0) {
    findings.push({
      severity: 'CRITICAL',
      code: 'SECURITY-CRITICAL-VULNERABILITIES',
      message: `npm audit reported ${critical} critical vulnerabilities`,
      details: { critical, high }
    });
  }
  if (high > 0) {
    findings.push({
      severity: 'HIGH',
      code: 'SECURITY-HIGH-VULNERABILITIES',
      message: `npm audit reported ${high} high vulnerabilities`,
      details: { critical, high }
    });
  }

  const outdatedResult = runCommand('npm', ['outdated', '--json']);
  const outdatedJson = tryParseJson(outdatedResult.stdout, {});
  const outdatedCount = outdatedJson && typeof outdatedJson === 'object'
    ? Object.keys(outdatedJson).length
    : 0;

  if (outdatedCount > 0) {
    findings.push({
      severity: 'LOW',
      code: 'DEPENDENCIES-OUTDATED',
      message: `${outdatedCount} outdated dependency entries detected`,
      details: { outdated_count: outdatedCount }
    });
  }

  return {
    audit_exit_code: auditResult.exitCode,
    outdated_exit_code: outdatedResult.exitCode,
    vulnerabilities: vuln,
    outdated_count: outdatedCount,
    findings
  };
}

function runChecks(selectedChecks) {
  const results = {};
  let allFindings = [];

  if (selectedChecks.includes('hooks')) {
    const hooksRun = runNodeScript('.claude/core/scripts/hardening/hook-health.js', ['--settings', '.claude/settings.template.json', '--output', 'json']);
    const hooksJson = tryParseJson(hooksRun.stdout || hooksRun.stderr, { issues: [], summary: {} });
    results.hooks = hooksJson;
    allFindings = allFindings.concat(collectFindingsFromIssueList(hooksJson.issues, 'hook-health'));
  }

  if (selectedChecks.includes('scripts')) {
    const scriptsRun = runNodeScript('.claude/core/scripts/hardening/script-usage-audit.js', ['--output', 'json']);
    const scriptsJson = tryParseJson(scriptsRun.stdout || scriptsRun.stderr, { summary: {}, unknown_owner: [] });
    results.scripts = scriptsJson;

    if ((scriptsJson.summary?.unknown_owner_count || 0) > 0) {
      allFindings.push({
        source: 'script-usage-audit',
        code: 'SCRIPTS-UNKNOWN-OWNER',
        severity: 'HIGH',
        priority: 'P1',
        message: `${scriptsJson.summary.unknown_owner_count} scripts without owner`,
        details: { paths: scriptsJson.unknown_owner || [] }
      });
    }
    if ((scriptsJson.summary?.by_status?.ORPHAN || 0) > 0) {
      allFindings.push({
        source: 'script-usage-audit',
        code: 'SCRIPTS-ORPHAN-DETECTED',
        severity: 'MEDIUM',
        priority: 'P2',
        message: `${scriptsJson.summary.by_status.ORPHAN} orphan scripts detected`,
        details: { orphan_count: scriptsJson.summary.by_status.ORPHAN }
      });
    }
  }

  if (selectedChecks.includes('drift')) {
    const driftRun = runNodeScript('.claude/core/scripts/hardening/drift-detector.js', [
      '--source', '.claude/commands',
      '--runtime', '.claude/core/scripts',
      '--output', 'json'
    ]);
    const driftJson = tryParseJson(driftRun.stdout || driftRun.stderr, { issues: [], summary: {} });
    results.drift = driftJson;
    allFindings = allFindings.concat(collectFindingsFromIssueList(driftJson.issues, 'drift-detector'));
  }

  if (selectedChecks.includes('security')) {
    const security = evaluateSecurity();
    results.security = security;
    allFindings = allFindings.concat(
      security.findings.map(f => ({
        source: 'security',
        code: f.code,
        severity: f.severity,
        priority: classifySeverityToPriority(f.severity),
        message: f.message,
        details: f.details || {}
      }))
    );
  }

  if (selectedChecks.includes('tests')) {
    const testRun = runNodeScript('.claude/core/test/runner.js', ['--all']);
    const passed = testRun.exitCode === 0;
    results.tests = {
      success: passed,
      exit_code: testRun.exitCode
    };
    if (!passed) {
      allFindings.push({
        source: 'tests',
        code: 'TESTS-FAILED',
        severity: 'CRITICAL',
        priority: 'P0',
        message: 'Global test runner failed',
        details: { exit_code: testRun.exitCode }
      });
    }
  }

  if (selectedChecks.includes('rules')) {
    const rulesRun = runNodeScript(
      '.claude/core/scripts/rules/validators/frontmatter-validator.js',
      ['--output', 'json']
    );
    const rulesJson = tryParseJson(rulesRun.stdout || rulesRun.stderr, { valid: true, summary: {}, files: [] });
    results.rules = rulesJson;
    if (!rulesJson.valid) {
      const invalidFiles = (rulesJson.files || []).filter(f => !f.valid);
      for (const f of invalidFiles) {
        for (const err of (f.errors || [])) {
          allFindings.push({
            source: 'rules-frontmatter',
            code: 'RULES-FRONTMATTER-INVALID',
            severity: 'MEDIUM',
            priority: 'P2',
            message: `${f.file}: ${err}`,
            details: { file: f.file, error: err }
          });
        }
      }
    }
  }

  if (selectedChecks.includes('cleancode')) {
    const ccRun = runNodeScript(
      '.claude/core/scripts/rules/cleancode-gate.js',
      ['--all', '--output', 'json']
    );
    const ccJson = tryParseJson(ccRun.stdout || ccRun.stderr, { pass: true, violations: [], files_scanned: 0 });
    results.cleancode = ccJson;
    if (!ccJson.pass) {
      allFindings.push({
        source: 'cleancode',
        code: 'CLEANCODE-VIOLATIONS',
        severity: 'HIGH',
        priority: 'P1',
        message: `${(ccJson.violations || []).length} CleanCode violation(s) detected`,
        details: { violations_count: (ccJson.violations || []).length, files_scanned: ccJson.files_scanned }
      });
    }
  }

  if (selectedChecks.includes('agent-eval')) {
    try {
      const result = runNodeScript(
        '.claude/core/scripts/hardening/agent-eval-autopilot.js',
        ['--output', 'json']
      );
      const json = tryParseJson(result.stdout || result.stderr, {
        agents: 0, globalAvg: 0, criticalIssues: 0
      });
      results['agent-eval'] = json;
      if (json.criticalIssues > 0) {
        allFindings.push({
          source: 'agent-eval',
          code: 'AGENT-EVAL-001',
          severity: 'HIGH',
          priority: 'P1',
          message: `${json.criticalIssues} critical agent quality issues detected (avg=${json.globalAvg})`,
          details: 'Run: node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text'
        });
      }
    } catch (err) {
      results['agent-eval'] = { error: err.message };
    }
  }

  if (selectedChecks.includes('rsi')) {
    try {
      const rsiResult = runNodeScript(
        '.claude/core/scripts/hardening/rsi-loop.js',
        ['--diagnose-only']
      );
      const rsiJson = tryParseJson(rsiResult.stdout || rsiResult.stderr, { diagnoseOnly: true, phases: {} });
      results['rsi'] = rsiJson;
      const diagnosed = (rsiJson.phases && rsiJson.phases.observe && rsiJson.phases.observe.total_diagnosed) || 0;
      if (diagnosed > 5) {
        allFindings.push({
          source: 'rsi',
          code: 'RSI-ELIGIBLE-HIGH',
          severity: 'MEDIUM',
          priority: 'P2',
          message: `${diagnosed} agents eligible for RSI improvement cycle`,
          details: 'Run: node .claude/core/scripts/hardening/rsi-loop.js --all-eligible'
        });
      }
    } catch (err) {
      results['rsi'] = { error: err.message };
    }
  }

  if (selectedChecks.includes('rules-drift')) {
    const rdRun = runNodeScript(
      '.claude/core/scripts/rules/rules-drift-detector.js',
      ['--output', 'json']
    );
    const rdJson = tryParseJson(rdRun.stdout || rdRun.stderr, { pass: true, drifts: [] });
    results['rules-drift'] = rdJson;
    const actualDrifts = (rdJson.drifts || []).filter(d => d.drift);
    for (const d of actualDrifts) {
      allFindings.push({
        source: 'rules-drift',
        code: 'RULES-DRIFT-DETECTED',
        severity: 'MEDIUM',
        priority: 'P2',
        message: `Rule drift in "${d.section_title}" at ${d.copy_file}`,
        details: d
      });
    }
  }

  return { results, findings: allFindings };
}

function summarizeFindings(findings) {
  const summary = {
    total: findings.length,
    by_priority: { P0: 0, P1: 0, P2: 0, P3: 0 },
    by_severity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
  };
  for (const f of findings) {
    summary.by_priority[f.priority] = (summary.by_priority[f.priority] || 0) + 1;
    summary.by_severity[f.severity] = (summary.by_severity[f.severity] || 0) + 1;
  }
  return summary;
}

function gateStatus(findings) {
  const p0 = findings.filter(f => f.priority === 'P0').length;
  const p1 = findings.filter(f => f.priority === 'P1').length;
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
  const { results, findings } = runChecks(selectedChecks);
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

  const reportPath = writeReport(
    '.claude/Framework/reports/hardening/latest/framework_health_report.json',
    report
  );

  // Auto-call violation-logger when rules-drift or cleancode checks ran
  const violationSources = ['rules-drift', 'cleancode'];
  if (selectedChecks.some(c => violationSources.includes(c))) {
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
  runChecks,
  summarizeFindings,
  gateStatus
};
