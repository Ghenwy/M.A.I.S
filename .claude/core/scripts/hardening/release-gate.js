#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Release Gate
 *
 * Consolidates hardening evidence and decides PASS/BLOCK.
 */

const path = require('path');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  runNodeScript,
  tryParseJson,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');

const HEALTH_REPORT_PATH = '.claude/Framework/reports/hardening/latest/framework_health_report.json';
const COMPAT_WINDOW_PATH = '.claude/core/contracts/compat-window.json';
const DEPRECATIONS_PATH = '.claude/core/contracts/deprecations.json';

function printUsage() {
  console.log(`
MAIS+ Release Gate

Usage:
  node .claude/core/scripts/hardening/release-gate.js --profile production --output json

Options:
  --profile <name>     Gate profile (default: production)
  --output json|text   Output format (default: json)
  --strict             Exit non-zero on BLOCK
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    profile: 'production'
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--profile') args.profile = argv[++i] || 'production';
  }

  return args;
}

function loadOrGenerateHealthReport() {
  const fullPath = resolveRepoPath(HEALTH_REPORT_PATH);
  const existing = readJson(fullPath, null);
  if (existing) return existing;

  const run = runNodeScript('.claude/core/scripts/hardening/framework-health.js', ['--check', 'all', '--output', 'json']);
  return tryParseJson(run.stdout || run.stderr, {
    metadata: { generated_at: nowIso() },
    summary: { by_priority: { P0: 1, P1: 0, P2: 0, P3: 0 } },
    results: {},
    findings: [
      {
        source: 'release-gate',
        code: 'HEALTH-REPORT-NOT-AVAILABLE',
        severity: 'CRITICAL',
        priority: 'P0',
        message: 'Unable to load framework health report'
      }
    ]
  });
}

function validateDeprecations(deprecations) {
  const issues = [];
  for (const item of deprecations.deprecations || []) {
    const missing = [];
    if (!item.path) missing.push('path');
    if (!item.owner) missing.push('owner');
    if (!item.alias_shim) missing.push('alias_shim');
    if (!item.introduced_at) missing.push('introduced_at');
    if (!item.remove_after) missing.push('remove_after');
    if (missing.length > 0) {
      issues.push({
        severity: 'HIGH',
        code: 'DEPRECATION-INVALID-ENTRY',
        message: `Deprecation entry is incomplete: missing ${missing.join(', ')}`,
        details: item
      });
    }
  }
  return issues;
}

function evaluateGate(profile, health, compatWindow, deprecations) {
  const findings = [];

  const p0 = health.summary?.by_priority?.P0 || 0;
  const p1 = health.summary?.by_priority?.P1 || 0;
  if (p0 > 0 || p1 > 0) {
    findings.push({
      severity: 'CRITICAL',
      code: 'GATE-P0-P1-OPEN',
      message: `Blocking findings present: P0=${p0}, P1=${p1}`
    });
  }

  const security = health.results?.security?.vulnerabilities || {};
  const high = security.high || 0;
  const critical = security.critical || 0;
  if (critical > 0 || high > 0) {
    findings.push({
      severity: critical > 0 ? 'CRITICAL' : 'HIGH',
      code: 'GATE-SECURITY-VULNERABILITIES',
      message: `Security vulnerabilities open: critical=${critical}, high=${high}`
    });
  }

  const hookIntegrity = health.results?.hooks?.summary?.integrity_percent;
  if (typeof hookIntegrity === 'number' && hookIntegrity < 100) {
    findings.push({
      severity: 'HIGH',
      code: 'GATE-HOOK-INTEGRITY',
      message: `Hook integrity below target: ${hookIntegrity}% < 100%`
    });
  }

  const testsOk = health.results?.tests?.success;
  if (testsOk === false) {
    findings.push({
      severity: 'CRITICAL',
      code: 'GATE-TESTS-FAILED',
      message: 'Test suite failed in framework health checks'
    });
  }

  if (!compatWindow || !compatWindow.policy) {
    findings.push({
      severity: 'HIGH',
      code: 'GATE-COMPAT-POLICY-MISSING',
      message: 'compat-window.json missing or invalid policy section'
    });
  }

  findings.push(...validateDeprecations(deprecations));

  const block = findings.some(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
  return {
    profile,
    status: block ? 'BLOCK' : 'PASS',
    findings
  };
}

function createCertification(gate) {
  const date = nowIso().slice(0, 10);
  const payload = {
    metadata: {
      generated_at: nowIso(),
      version: date,
      project_root: PROJECT_ROOT.replace(/\\/g, '/')
    },
    certification: {
      name: 'production-ready',
      status: gate.status === 'PASS' ? 'CERTIFIED' : 'NOT_CERTIFIED',
      profile: gate.profile,
      gate_status: gate.status,
      reason: gate.status === 'PASS'
        ? 'All blocking controls passed'
        : 'Blocking controls failed'
    },
    findings: gate.findings
  };

  const certPath = `.claude/Framework/certifications/production-ready-${date}.json`;
  writeReport(certPath, payload);
  return certPath;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const health = loadOrGenerateHealthReport();
  const compatWindow = readJson(resolveRepoPath(COMPAT_WINDOW_PATH), null);
  const deprecations = readJson(resolveRepoPath(DEPRECATIONS_PATH), { deprecations: [] });

  const gate = evaluateGate(args.profile, health, compatWindow, deprecations);
  const certificationPath = createCertification(gate);

  const report = {
    metadata: {
      generated_at: nowIso(),
      profile: args.profile
    },
    gate,
    certification_path: certificationPath
  };

  writeReport('.claude/Framework/reports/hardening/latest/release_gate_report.json', report);

  if (args.output === 'text') {
    console.log(`Release Gate: ${gate.status}`);
    console.log(`Profile: ${args.profile}`);
    console.log(`Findings: ${gate.findings.length}`);
    console.log(`Certification: ${certificationPath}`);
  } else {
    console.log(JSON.stringify(report, null, 2));
  }

  if (args.strict && gate.status === 'BLOCK') {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  evaluateGate,
  validateDeprecations
};
