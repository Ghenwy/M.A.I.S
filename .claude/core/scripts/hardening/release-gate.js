#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * MAIS+ Release Gate
 *
 * Consumes policy artifacts plus hardening evidence and decides PASS/BLOCK.
 */

const {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  runNodeScript,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');
const {
  buildChecksum,
  writeVersionedJsonFile
} = require('../shared/versioned-persistence');
const { createPolicyArtifacts } = require('./policy-engine');

const HEALTH_REPORT_PATH = '.claude/Framework/reports/hardening/latest/framework_health_report.json';
const POLICY_REPORT_PATH = '.claude/Framework/reports/policy/latest/policy_report.json';
const CLAIMS_PATH = '.claude/Framework/reports/policy/latest/claims.json';
const README_PATH = 'README.md';
const README_MARKER_START = '<!-- POLICY_STATUS_START -->';
const README_MARKER_END = '<!-- POLICY_STATUS_END -->';

function printUsage() {
  console.log(`
MAIS+ Release Gate

Usage:
  node .claude/core/scripts/hardening/release-gate.js --profile production --output json

Options:
  --profile <name>     Gate profile (default: production)
  --output json|text   Output format (default: json)
  --no-write           Do not overwrite canonical certification/report
  --strict             Exit non-zero on BLOCK
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    profile: 'production',
    noWrite: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--profile') {
      args.profile = argv[index + 1] || 'production';
      index += 1;
    } else if (arg === '--no-write') {
      args.noWrite = true;
    }
  }

  return args;
}

function isValidProfile(profile) {
  return ['local', 'ci', 'production'].includes(profile);
}

function addHours(isoString, hours) {
  return new Date(new Date(isoString).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

function parseJsonOutput(text) {
  if (!text || !text.trim()) {
    return null;
  }
  try {
    return JSON.parse(text.trim());
  } catch (_) {
    const match = text.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  }
}

function loadFreshHealthReport(options = {}) {
  const args = ['--check', 'all', '--output', 'json'];
  if (options.noWrite) {
    args.push('--no-write');
  }
  const run = runNodeScript('.claude/core/scripts/hardening/framework-health.js', args, {
    timeoutMs: 480000
  });
  const parsed = parseJsonOutput(run.stdout);
  if (parsed) {
    return parsed;
  }
  return readJson(resolveRepoPath(HEALTH_REPORT_PATH), null);
}

function loadFreshPolicyArtifacts(profile, options = {}) {
  const artifacts = createPolicyArtifacts(profile, {
    writeArtifacts: !options.noWrite,
    healthReport: options.healthReport || null
  });
  return {
    policy: artifacts.policyReport,
    claims: artifacts.claims
  };
}

function checkReadmeManaged() {
  const readme = require('fs').readFileSync(resolveRepoPath(README_PATH), 'utf8');
  return {
    managed_block_present: readme.includes(README_MARKER_START) && readme.includes(README_MARKER_END),
    legacy_production_ready_removed: !readme.includes('STATUS-PRODUCTION%20READY')
  };
}

function createGateFinding(severity, code, message, details) {
  return {
    severity,
    code,
    message,
    ...(details ? { details } : {})
  };
}

function getMissingHealthResultFields(result) {
  const missing = [];
  if (!result?.gate_id) missing.push('gate_id');
  if (!result?.status) missing.push('status');
  if (!result?.schema) missing.push('schema');
  if (!result?.version) missing.push('version');
  if (!result?.evidence?.generated_at) missing.push('evidence.generated_at');
  return missing;
}

function validateHealthReport(health) {
  const issues = [];
  if (!health || typeof health !== 'object') {
    issues.push(createGateFinding('CRITICAL', 'HEALTH-REPORT-MISSING', 'Framework health report is missing or unreadable'));
    return issues;
  }

  if (!health.metadata || !health.gate || !health.summary || !health.results || !Array.isArray(health.findings)) {
    issues.push(createGateFinding('CRITICAL', 'HEALTH-REPORT-INVALID-SHAPE', 'Framework health report is missing required top-level fields'));
    return issues;
  }

  const resultEntries = Object.entries(health.results || {});
  if (resultEntries.length === 0) {
    issues.push(createGateFinding('CRITICAL', 'HEALTH-REPORT-NO-RESULTS', 'Framework health report contains no per-check results'));
  }

  for (const [checkName, result] of resultEntries) {
    const missing = getMissingHealthResultFields(result);
    if (missing.length === 0) {
      continue;
    }
    issues.push(createGateFinding(
      'CRITICAL',
      'HEALTH-RESULT-MISSING-EVIDENCE',
      `Health result "${checkName}" is missing ${missing.join(', ')}`,
      { check: checkName }
    ));
  }

  return issues;
}

function evaluatePolicyArtifacts(findings, policy) {
  if (!policy || !policy.summary || !Array.isArray(policy.verdicts)) {
    findings.push(createGateFinding('CRITICAL', 'POLICY-REPORT-MISSING', 'Policy report is missing or unreadable'));
    return;
  }

  if (policy.summary.status === 'BLOCK') {
    findings.push(createGateFinding(
      'CRITICAL',
      'POLICY-GATE-BLOCK',
      `Policy report is BLOCK with ${policy.summary.enforced_failures || 0} enforced failures`,
      { enforced_failures: policy.summary.enforced_failures || 0 }
    ));
  }
}

function evaluateClaimsAndReadme(findings, prerequisites, claims, readmeCheck) {
  if (!claims || typeof claims.status !== 'string') {
    findings.push(createGateFinding('HIGH', 'POLICY-CLAIMS-MISSING', 'Policy claims artifact is missing or invalid'));
  }

  prerequisites.readme_managed = Boolean(
    readmeCheck &&
    readmeCheck.managed_block_present &&
    readmeCheck.legacy_production_ready_removed
  );
  if (!prerequisites.readme_managed) {
    findings.push(createGateFinding(
      'HIGH',
      'README-POLICY-CLAIMS-DRIFT',
      'README still contains unmanaged readiness claims or missing policy-managed block',
      readmeCheck
    ));
  }
}

function evaluateGate(profile, health, policy, claims, readmeCheck) {
  const findings = [];
  const prerequisites = {
    health_report_path: HEALTH_REPORT_PATH,
    policy_report_path: POLICY_REPORT_PATH,
    claims_path: CLAIMS_PATH,
    health_report_valid: true,
    health_gate_status: health?.gate?.status || 'UNKNOWN',
    policy_status: policy?.summary?.status || 'UNKNOWN',
    readme_managed: false,
    evidence_complete: true
  };

  const healthIssues = validateHealthReport(health);
  if (healthIssues.length > 0) {
    prerequisites.health_report_valid = false;
    prerequisites.evidence_complete = false;
    findings.push(...healthIssues);
  }

  evaluatePolicyArtifacts(findings, policy);
  evaluateClaimsAndReadme(findings, prerequisites, claims, readmeCheck);

  if (health?.gate?.status === 'BLOCK') {
    findings.push(createGateFinding(
      'CRITICAL',
      'HEALTH-GATE-BLOCK',
      `Framework health gate is BLOCK (${health.gate.reason || 'no reason provided'})`
    ));
  }

  const status = findings.some((finding) => finding.severity === 'CRITICAL' || finding.severity === 'HIGH')
    ? 'BLOCK'
    : 'PASS';

  return {
    profile,
    status,
    findings,
    prerequisites
  };
}

function createCertification(gate, options = {}) {
  const issuedAt = nowIso();
  const payload = {
    name: 'production-ready',
    target: 'repo',
    profile: gate.profile,
    status: gate.status === 'PASS' ? 'CERTIFIED' : 'NOT_CERTIFIED',
    issued_at: issuedAt,
    expires_at: addHours(issuedAt, 24 * 7),
    state_hash: buildChecksum({
      profile: gate.profile,
      status: gate.status,
      prerequisites: gate.prerequisites,
      findings: gate.findings.map((finding) => ({
        code: finding.code,
        severity: finding.severity
      }))
    }),
    prerequisites: [
      {
        name: 'health-report',
        status: gate.prerequisites.health_gate_status
      },
      {
        name: 'policy-report',
        status: gate.prerequisites.policy_status
      }
    ],
    evidence_refs: [
      HEALTH_REPORT_PATH,
      POLICY_REPORT_PATH,
      CLAIMS_PATH,
      README_PATH
    ],
    invalidated_by: gate.status === 'PASS'
      ? []
      : gate.findings.map((finding) => finding.code)
  };

  const date = issuedAt.slice(0, 10);
  const certPath = `.claude/Framework/certifications/production-ready-${date}.json`;
  if (!options.noWrite) {
    writeVersionedJsonFile(resolveRepoPath(certPath), payload, {
      schema: 'certification-record.v1',
      producer: 'release-gate'
    });
  }
  return certPath;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!isValidProfile(args.profile)) {
    const payload = {
      error: 'PROFILE-INVALID',
      message: `Unsupported profile: ${args.profile}`,
      supported_profiles: ['local', 'ci', 'production']
    };
    if (args.output === 'text') {
      console.error(payload.message);
    } else {
      console.log(JSON.stringify(payload, null, 2));
    }
    process.exit(1);
  }

  const health = loadFreshHealthReport({ noWrite: args.noWrite });
  const { policy, claims } = loadFreshPolicyArtifacts(args.profile, {
    noWrite: args.noWrite,
    healthReport: health
  });
  const readmeCheck = checkReadmeManaged();
  const gate = evaluateGate(args.profile, health, policy, claims, readmeCheck);
  const certificationPath = createCertification(gate, { noWrite: args.noWrite });

  const report = {
    metadata: {
      generated_at: nowIso(),
      profile: args.profile
    },
    gate,
    certification_path: certificationPath
  };

  if (!args.noWrite) {
    writeReport('.claude/Framework/reports/hardening/latest/release_gate_report.json', report);
  }

  if (args.output === 'text') {
    console.log(`Release Gate: ${gate.status}`);
    console.log(`Profile: ${args.profile}`);
    console.log(`Findings: ${gate.findings.length}`);
    console.log(`Certification: ${certificationPath}`);
    console.log(`Canonical write: ${args.noWrite ? 'suppressed' : 'enabled'}`);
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
  validateHealthReport
};
