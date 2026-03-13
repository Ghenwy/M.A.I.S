#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Policy Engine
 *
 * Converts detector output into enforceable lifecycle, certification,
 * and claim decisions.
 */

const fs = require('fs');
const path = require('path');
const {
  parseCommonArgs,
  resolveRepoPath,
  runNodeScript,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');
const { writeVersionedJsonFile } = require('../shared/versioned-persistence');
const {
  POLICY_CATALOG_PATH,
  POLICY_WAIVERS_PATH,
  DRIFT_REPORT_PATH,
  HEALTH_REPORT_PATH,
  POLICY_REPORT_PATH,
  LIFECYCLE_REPORT_PATH,
  CLAIMS_JSON_PATH,
  CLAIMS_MD_PATH,
  README_MARKER_START,
  README_MARKER_END,
  README_MANAGED_BLOCK,
  PROFILE_ENFORCEMENT
} = require('./policy-engine-config');
const {
  buildPortfolioPayload,
  deriveDeprecationsLedger
} = require('./policy-portfolio');
const {
  pushVerdict,
  evaluateMissingRuntimeReferences,
  evaluateGateWithoutEvidence,
  evaluateDeprecatedStillReferenced,
  evaluateUnknownOwner,
  evaluateOrphanScriptAge,
  evaluateStubSurface,
  evaluatePublicContractWithoutTests,
  summarizeVerdicts
} = require('./policy-evaluators');
const {
  evaluateCertificationExpiry,
  buildLifecycleReport,
  buildCertificationRecord,
  writeCertificationRecord,
  buildClaimsPayload,
  renderClaimsMarkdown
} = require('./policy-certifications');

function printUsage() {
  console.log(`
MAIS+ Policy Engine

Usage:
  node .claude/core/scripts/hardening/policy-engine.js --profile ci --output json

Options:
  --profile <name>     local | ci | production (default: ci)
  --output json|text   Output format (default: json)
  --no-write           Do not overwrite canonical reports/certifications
  --strict             Exit non-zero when enforced policies block
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    profile: 'ci',
    noWrite: false
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--profile') {
      args.profile = argv[index + 1] || 'ci';
      index += 1;
    } else if (arg === '--no-write') {
      args.noWrite = true;
    }
  }

  return args;
}

function addHours(isoString, hours) {
  return new Date(new Date(isoString).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

function normalizeProfile(profile) {
  return PROFILE_ENFORCEMENT[profile] ? profile : 'ci';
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

function loadFreshReport(reportPath, scriptPath, args, options = {}) {
  const result = runNodeScript(scriptPath, args, options);
  const parsed = parseJsonOutput(result.stdout);
  if (parsed) {
    return parsed;
  }
  return readJson(resolveRepoPath(reportPath), null);
}

function loadDriftReport() {
  return loadFreshReport(
    DRIFT_REPORT_PATH,
    '.claude/core/scripts/hardening/drift-detector.js',
    ['--source', '.claude/commands', '--runtime', '.claude/core/scripts', '--output', 'json', '--no-write']
  );
}

function loadHealthReport() {
  return loadFreshReport(
    HEALTH_REPORT_PATH,
    '.claude/core/scripts/hardening/framework-health.js',
    ['--check', 'all', '--output', 'json', '--no-write'],
    { timeoutMs: 480000 }
  );
}

function loadScriptAudit() {
  return readJson(resolveRepoPath('.claude/Framework/reports/hardening/latest/script_usage_audit.json'), null);
}

function loadPolicyCatalog() {
  return readJson(resolveRepoPath(POLICY_CATALOG_PATH), { policies: [] });
}

function loadWaivers() {
  const loaded = readJson(resolveRepoPath(POLICY_WAIVERS_PATH), { waivers: [] });
  return Array.isArray(loaded.waivers) ? loaded.waivers : [];
}

function createReadmeManagedBlock() {
  return README_MANAGED_BLOCK;
}

function createPolicyArtifacts(profile, options = {}) {
  const writeArtifacts = options.writeArtifacts !== false;
  const catalog = loadPolicyCatalog();
  const waivers = loadWaivers();
  const driftReport = options.driftReport || loadDriftReport();
  const healthReport = options.healthReport || loadHealthReport();
  const portfolio = options.portfolio || buildPortfolioPayload(options);

  const verdicts = [];
  const actions = [];

  evaluateMissingRuntimeReferences(driftReport, waivers, profile, verdicts, actions);
  evaluateGateWithoutEvidence(healthReport, waivers, profile, verdicts, actions);
  evaluateDeprecatedStillReferenced(portfolio, waivers, profile, verdicts, actions);
  evaluateUnknownOwner(portfolio, waivers, profile, verdicts, actions);
  evaluateOrphanScriptAge(portfolio, waivers, profile, verdicts, actions);
  evaluateStubSurface(portfolio, waivers, profile, verdicts, actions);
  evaluatePublicContractWithoutTests(portfolio, waivers, profile, verdicts, actions);

  const summary = summarizeVerdicts(verdicts, profile);
  const policyReport = {
    generated_at: nowIso(),
    profile,
    summary,
    catalog_version: catalog.updated_at || null,
    verdicts,
    actions
  };

  evaluateCertificationExpiry({
    profile,
    summary,
    healthGateStatus: healthReport?.gate?.status || 'UNKNOWN'
  }, waivers, profile, policyReport.verdicts, policyReport.actions, pushVerdict);
  policyReport.summary = summarizeVerdicts(policyReport.verdicts, profile);

  const lifecycleReport = buildLifecycleReport(portfolio, policyReport.actions);

  const frameworkHealthRecord = buildCertificationRecord(
    'framework-health',
    profile,
    healthReport?.gate?.status === 'PASS' ? 'CERTIFIED' : 'NOT_CERTIFIED',
    [HEALTH_REPORT_PATH],
    [
      {
        name: 'framework-health',
        status: healthReport?.gate?.status || 'UNKNOWN'
      }
    ],
    healthReport?.gate?.status === 'PASS' ? [] : ['health_gate_block']
  );
  const frameworkHealthPath = writeCertificationRecord('framework-health', frameworkHealthRecord, {
    write: writeArtifacts
  });

  const releaseReadyRecord = buildCertificationRecord(
    'release-ready',
    profile,
    policyReport.summary.status === 'PASS' ? 'CERTIFIED' : 'NOT_CERTIFIED',
    [HEALTH_REPORT_PATH, POLICY_REPORT_PATH],
    [
      {
        name: 'policy-report',
        status: policyReport.summary.status
      }
    ],
    policyReport.summary.status === 'PASS' ? [] : ['policy_gate_block']
  );
  const releaseReadyPath = writeCertificationRecord('release-ready', releaseReadyRecord, {
    write: writeArtifacts
  });

  const claims = buildClaimsPayload(policyReport, releaseReadyPath, POLICY_REPORT_PATH, LIFECYCLE_REPORT_PATH);

  if (writeArtifacts) {
    writeVersionedJsonFile(resolveRepoPath(POLICY_REPORT_PATH), policyReport, {
      schema: 'policy-report.v1',
      producer: 'policy-engine'
    });
    writeVersionedJsonFile(resolveRepoPath(LIFECYCLE_REPORT_PATH), lifecycleReport, {
      schema: 'lifecycle-report.v1',
      producer: 'policy-engine'
    });
    writeVersionedJsonFile(resolveRepoPath(CLAIMS_JSON_PATH), claims, {
      schema: 'policy-claims.v1',
      producer: 'policy-engine'
    });
    fs.mkdirSync(path.dirname(resolveRepoPath(CLAIMS_MD_PATH)), { recursive: true });
    fs.writeFileSync(resolveRepoPath(CLAIMS_MD_PATH), renderClaimsMarkdown(claims, policyReport, releaseReadyRecord), 'utf8');

    const historyStamp = nowIso().replace(/[:.]/g, '-');
    writeReport(`.claude/Framework/reports/policy/history/policy-${historyStamp}.json`, policyReport);
    writeReport(`.claude/Framework/reports/policy/history/lifecycle-${historyStamp}.json`, lifecycleReport);
  }

  return {
    healthReport,
    portfolio,
    policyReport,
    lifecycleReport,
    claims,
    certifications: {
      framework_health: { path: frameworkHealthPath, record: frameworkHealthRecord },
      release_ready: { path: releaseReadyPath, record: releaseReadyRecord }
    }
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const profile = normalizeProfile(args.profile);
  const artifacts = createPolicyArtifacts(profile, {
    writeArtifacts: !args.noWrite
  });
  const result = {
    metadata: {
      generated_at: nowIso(),
      profile
    },
    summary: artifacts.policyReport.summary,
    policy_report_path: POLICY_REPORT_PATH,
    lifecycle_report_path: LIFECYCLE_REPORT_PATH,
    claims_path: CLAIMS_JSON_PATH,
    release_ready_certification_path: artifacts.certifications.release_ready.path
  };

  if (args.output === 'text') {
    console.log(`Policy Engine: ${artifacts.policyReport.summary.status}`);
    console.log(`Profile: ${profile}`);
    console.log(`Verdicts: ${artifacts.policyReport.summary.total}`);
    console.log(`Enforced failures: ${artifacts.policyReport.summary.enforced_failures}`);
    console.log(`Claims: ${CLAIMS_JSON_PATH}`);
  } else {
    console.log(JSON.stringify(result, null, 2));
  }

  if (args.strict && artifacts.policyReport.summary.status === 'BLOCK') {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  README_MARKER_START,
  README_MARKER_END,
  README_MANAGED_BLOCK,
  buildPortfolioPayload,
  deriveDeprecationsLedger,
  createPolicyArtifacts,
  buildClaimsPayload,
  renderClaimsMarkdown,
  createReadmeManagedBlock
};
