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
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  repoRelative,
  listFilesRecursive,
  runNodeScript,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');
const { buildAudit } = require('./script-usage-audit');
const {
  buildChecksum,
  stableStringify,
  writeVersionedJsonFile,
  readVersionedJsonFile
} = require('../shared/versioned-persistence');

const REGISTRY_PATH = '.claude/core/contracts/script-registry.json';
const DEPRECATIONS_PATH = '.claude/core/contracts/deprecations.json';
const POLICY_CATALOG_PATH = '.claude/core/contracts/policy-catalog.json';
const POLICY_WAIVERS_PATH = '.claude/core/contracts/policy-waivers.json';
const DRIFT_REPORT_PATH = '.claude/Framework/reports/hardening/latest/drift_report.json';
const HEALTH_REPORT_PATH = '.claude/Framework/reports/hardening/latest/framework_health_report.json';
const SCRIPT_AUDIT_PATH = '.claude/Framework/reports/hardening/latest/script_usage_audit.json';
const POLICY_REPORT_PATH = '.claude/Framework/reports/policy/latest/policy_report.json';
const LIFECYCLE_REPORT_PATH = '.claude/Framework/reports/policy/latest/lifecycle_report.json';
const CLAIMS_JSON_PATH = '.claude/Framework/reports/policy/latest/claims.json';
const CLAIMS_MD_PATH = '.claude/Framework/reports/policy/latest/claims.md';
const README_PATH = 'README.md';

const README_MARKER_START = '<!-- POLICY_STATUS_START -->';
const README_MARKER_END = '<!-- POLICY_STATUS_END -->';
const README_MANAGED_BLOCK = `${README_MARKER_START}
  <a href=".claude/Framework/reports/policy/latest/claims.md"><img src="https://img.shields.io/badge/STATUS-POLICY%20GOVERNED-0E76BC?style=for-the-badge&labelColor=0B0B45" alt="Policy Governed"></a>
${README_MARKER_END}`;

const PROFILE_ENFORCEMENT = {
  local: new Set(),
  ci: new Set([
    'missing_runtime_reference',
    'gate_without_evidence',
    'deprecated_but_still_referenced'
  ]),
  production: new Set([
    'missing_runtime_reference',
    'gate_without_evidence',
    'deprecated_but_still_referenced'
  ])
};

const DEFAULT_TTL_HOURS = {
  preflight: 72,
  'framework-health': 24,
  'release-ready': 24,
  'production-ready': 24 * 7
};

const DEFAULT_OWNERS_BY_PREFIX = {
  '.claude/core/scripts/assets/': 'mais_front_one',
  '.claude/core/scripts/forensic/': 'mais_tech_excell',
  '.claude/core/scripts/maintenance/': 'mais_ops_docs_one',
  '.claude/core/scripts/monitoring/': 'mais_ops_docs_one',
  '.claude/core/scripts/notifications/': 'mais_ops_docs_one',
  '.claude/core/scripts/provider/': 'mais_tech_excell',
  '.claude/core/scripts/rules/': 'mais_qa_one',
  '.claude/core/scripts/token-audit/': 'mais_qa_one'
};

const CRITICAL_PUBLIC_PREFIXES = [
  '.claude/core/scripts/setup/',
  '.claude/core/scripts/preflight/',
  '.claude/core/scripts/script_',
  '.claude/core/scripts/hardening/'
];

const STUB_SIGNATURES = [
  /TODO[: ]+implement/i,
  /throw new Error\(['"`]not implemented/i,
  /throw new Error\(['"`]todo/i,
  /notImplemented/i,
  /placeholder/i
];

const POLICY_MESSAGES = {
  missing_runtime_reference: 'Runtime reference declared in commands/specs does not exist',
  gate_without_evidence: 'Required gate output is missing schema/version/evidence metadata',
  deprecated_but_still_referenced: 'Deprecated artifact still has active consumers',
  unknown_owner: 'Artifact owner is unknown',
  orphan_script_age: 'Orphan script exceeded lifecycle threshold',
  stub_on_operational_surface: 'Operational/public artifact is still a stub',
  certification_expired: 'Certification is expired or no longer matches current state',
  public_contract_without_tests: 'Public/operational artifact has no explicit test trace'
};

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

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function normalizeOwnersByPrefix(registry) {
  return {
    ...(registry.owners_by_prefix || {}),
    ...DEFAULT_OWNERS_BY_PREFIX
  };
}

function getOwnerFromPrefixes(filePath, ownersByPrefix) {
  const prefixes = Object.keys(ownersByPrefix).sort((a, b) => b.length - a.length);
  for (const prefix of prefixes) {
    if (filePath.startsWith(prefix)) {
      return ownersByPrefix[prefix];
    }
  }
  return null;
}

function fileContainsStubSignature(filePath) {
  try {
    const content = fs.readFileSync(resolveRepoPath(filePath), 'utf8');
    return STUB_SIGNATURES.some((pattern) => pattern.test(content));
  } catch (_) {
    return false;
  }
}

function collectTestFiles() {
  const sources = [
    '.claude/core/test',
    'agent-lab/test',
    'agent-lab/routes',
    'agent-lab/server',
    'webos/src'
  ];

  const files = [];
  for (const source of sources) {
    const full = resolveRepoPath(source);
    if (!fs.existsSync(full)) {
      continue;
    }
    for (const filePath of listFilesRecursive(source, { includeHidden: true })) {
      const normalized = repoRelative(filePath);
      if (/(\.test\.|\.spec\.|__tests__)/.test(normalized)) {
        files.push(normalized);
      }
    }
  }
  return uniq(files).sort();
}

function buildTestReferenceMap(scriptPaths, testFiles) {
  const baseNameToScripts = new Map();
  const references = new Map();

  for (const scriptPath of scriptPaths) {
    const baseName = path.basename(scriptPath);
    if (!baseNameToScripts.has(baseName)) {
      baseNameToScripts.set(baseName, []);
    }
    baseNameToScripts.get(baseName).push(scriptPath);
    references.set(scriptPath, new Set());
  }

  for (const testFile of testFiles) {
    let content = '';
    try {
      content = fs.readFileSync(resolveRepoPath(testFile), 'utf8');
    } catch (_) {
      continue;
    }

    for (const scriptPath of scriptPaths) {
      const baseName = path.basename(scriptPath);
      if (
        content.includes(scriptPath) ||
        content.includes(baseName) ||
        content.includes(path.basename(scriptPath, '.js'))
      ) {
        references.get(scriptPath).add(testFile);
      }
    }
  }

  return references;
}

function inferSurface(script, existingEntry) {
  if (existingEntry && typeof existingEntry.surface === 'string') {
    return existingEntry.surface;
  }

  if (script.status === 'ORPHAN') {
    return 'archived';
  }

  const consumers = script.direct_references || [];
  if (consumers.some((ref) => ref.startsWith('.claude/commands/'))) {
    return 'public';
  }
  if (consumers.some((ref) => ref.startsWith('.github/workflows/'))) {
    return 'operational';
  }
  if (CRITICAL_PUBLIC_PREFIXES.some((prefix) => script.path.startsWith(prefix))) {
    return 'operational';
  }
  if (script.status === 'ACTIVE') {
    return 'operational';
  }
  if (script.status === 'INTERNAL') {
    return 'internal';
  }
  return 'archived';
}

function inferLifecycle(script, existingEntry, deprecationEntry) {
  if (existingEntry && typeof existingEntry.lifecycle === 'string') {
    return existingEntry.lifecycle;
  }
  if (deprecationEntry || script.status === 'LEGACY') {
    return 'deprecated';
  }
  if (script.status === 'ORPHAN') {
    return 'archived';
  }
  return 'active';
}

function inferImplementationStatus(script, existingEntry, deprecationEntry) {
  if (existingEntry && typeof existingEntry.implementation_status === 'string') {
    return existingEntry.implementation_status;
  }
  if (inferLifecycle(script, existingEntry, deprecationEntry) === 'archived') {
    return 'archived';
  }
  if (deprecationEntry && deprecationEntry.alias_shim) {
    return 'shim';
  }
  if (fileContainsStubSignature(script.path)) {
    return 'stub';
  }
  return 'implemented';
}

function inferPublicContract(script, existingEntry, surface) {
  if (existingEntry && typeof existingEntry.public_contract === 'boolean') {
    return existingEntry.public_contract;
  }
  if (surface === 'public') {
    return true;
  }
  if (
    script.direct_references.some((ref) =>
      ref.startsWith('.claude/commands/') ||
      ref.startsWith('.github/workflows/') ||
      ref === 'package.json' ||
      ref.startsWith('.claude/settings'))
  ) {
    return true;
  }
  return CRITICAL_PUBLIC_PREFIXES.some((prefix) => script.path.startsWith(prefix));
}

function inferAgeDays(scriptPath) {
  try {
    const childProcess = require('child_process');
    const stdout = childProcess.execFileSync(
      'git',
      ['log', '-1', '--format=%cI', '--', scriptPath],
      { cwd: PROJECT_ROOT, encoding: 'utf8' }
    ).trim();
    if (stdout) {
      const ageMs = Date.now() - new Date(stdout).getTime();
      return Math.floor(ageMs / (1000 * 60 * 60 * 24));
    }
  } catch (_) {
    // fallback to file mtime below
  }

  try {
    const stat = fs.statSync(resolveRepoPath(scriptPath));
    return Math.floor((Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24));
  } catch (_) {
    return null;
  }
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

function loadFreshReport(reportPath, scriptPath, args) {
  const result = runNodeScript(scriptPath, args);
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
    ['--check', 'all', '--output', 'json', '--no-write']
  );
}

function loadScriptAudit() {
  return buildAudit();
}

function loadPolicyCatalog() {
  return readJson(resolveRepoPath(POLICY_CATALOG_PATH), { policies: [] });
}

function loadWaivers() {
  const loaded = readJson(resolveRepoPath(POLICY_WAIVERS_PATH), { waivers: [] });
  return Array.isArray(loaded.waivers) ? loaded.waivers : [];
}

function normalizeRegistry() {
  const registry = readJson(resolveRepoPath(REGISTRY_PATH), { scripts: [], owners_by_prefix: {} });
  const scripts = Array.isArray(registry.scripts) ? registry.scripts : [];
  const byPath = new Map(scripts.map((entry) => [entry.path, entry]));
  return {
    raw: registry,
    owners_by_prefix: normalizeOwnersByPrefix(registry),
    byPath
  };
}

function normalizeDeprecations() {
  const ledger = readJson(resolveRepoPath(DEPRECATIONS_PATH), { deprecations: [] });
  const deprecations = Array.isArray(ledger.deprecations) ? ledger.deprecations : [];
  const byPath = new Map(deprecations.map((entry) => [entry.path, entry]));
  return { raw: ledger, byPath };
}

function buildPortfolioPayload(options = {}) {
  const audit = options.audit || loadScriptAudit();
  const registry = options.registry || normalizeRegistry();
  const deprecations = options.deprecations || normalizeDeprecations();
  const testFiles = options.testFiles || collectTestFiles();
  const testReferenceMap = buildTestReferenceMap(
    audit.scripts.map((script) => script.path),
    testFiles
  );

  const entries = audit.scripts.map((script) => {
    const existingEntry = registry.byPath.get(script.path) || null;
    const deprecationEntry = deprecations.byPath.get(script.path) || null;
    const owner = existingEntry?.owner || script.owner || getOwnerFromPrefixes(script.path, registry.owners_by_prefix) || 'unknown_owner';
    const surface = inferSurface(script, existingEntry);
    const publicContract = inferPublicContract(script, existingEntry, surface);
    const tests = uniq([
      ...(existingEntry?.tests || []),
      ...(testReferenceMap.get(script.path) ? [...testReferenceMap.get(script.path)] : []),
      ...script.direct_references.filter((reference) => /(\.test\.|\.spec\.|__tests__)/.test(reference))
    ]).sort();
    const consumers = uniq([
      ...(existingEntry?.consumers || []),
      ...script.direct_references.filter((reference) => !/(\.test\.|\.spec\.|__tests__)/.test(reference)),
      ...script.imported_by
    ]).sort();
    const lifecycle = inferLifecycle(script, existingEntry, deprecationEntry);
    const implementationStatus = inferImplementationStatus(script, existingEntry, deprecationEntry);

    return {
      path: script.path,
      owner,
      status: existingEntry?.status || script.status,
      lifecycle,
      surface,
      public_contract: publicContract,
      consumers,
      tests,
      implementation_status: implementationStatus,
      replacement: existingEntry?.replacement || deprecationEntry?.replacement_path || null,
      deprecated_at: existingEntry?.deprecated_at || deprecationEntry?.introduced_at || null,
      remove_after: existingEntry?.remove_after || deprecationEntry?.remove_after || null,
      compatibility_test: existingEntry?.compatibility_test || deprecationEntry?.backward_compatibility_test || null,
      direct_references: script.direct_references,
      imported_by: script.imported_by,
      age_days: inferAgeDays(script.path)
    };
  });

  return {
    version: '2.0.0',
    updated_at: nowIso(),
    status_enum: ['ACTIVE', 'LEGACY', 'ORPHAN', 'INTERNAL'],
    lifecycle_enum: ['proposed', 'active', 'deprecated', 'archived', 'removed'],
    surface_enum: ['operational', 'public', 'internal', 'archived'],
    implementation_status_enum: ['implemented', 'shim', 'stub', 'archived'],
    owners_by_prefix: registry.owners_by_prefix,
    scripts: entries.sort((left, right) => left.path.localeCompare(right.path))
  };
}

function deriveDeprecationsLedger(portfolio) {
  const deprecations = portfolio.scripts
    .filter((entry) => entry.lifecycle === 'deprecated')
    .map((entry) => ({
      path: entry.path,
      owner: entry.owner,
      status: 'active_deprecation',
      alias_shim: entry.implementation_status === 'shim',
      replacement_path: entry.replacement || entry.path,
      introduced_at: entry.deprecated_at || nowIso(),
      remove_after: entry.remove_after || addHours(nowIso(), 24 * 30),
      changelog_ref: '.claude/CHANGELOG.md',
      backward_compatibility_test: entry.compatibility_test || null
    }));

  return {
    version: '2.0.0',
    updated_at: nowIso(),
    deprecations
  };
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
    const stubbed = entry.implementation_status === 'stub' || fileContainsStubSignature(entry.path);
    if (!stubbed) {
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

function loadCurrentStateHash(input) {
  return buildChecksum(input);
}

function buildCertificationNameFromFile(fileName) {
  if (fileName.startsWith('production-ready-')) return 'production-ready';
  if (fileName.startsWith('release-ready-')) return 'release-ready';
  if (fileName.startsWith('framework-health-')) return 'framework-health';
  if (fileName.startsWith('CERT-')) return 'preflight';
  return fileName.replace(/-\d{4}-\d{2}-\d{2}.*$/, '');
}

function readCertificationPayload(filePath) {
  const data = readVersionedJsonFile(filePath, null);
  if (!data) {
    return null;
  }

  if (data.certification && typeof data.certification === 'object') {
    return {
      name: data.certification.name,
      status: data.certification.status,
      issued_at: data.metadata?.generated_at || null,
      expires_at: data.certification.expires_at || null,
      state_hash: data.certification.state_hash || null,
      prerequisites: data.certification.prerequisites || [],
      evidence_refs: data.certification.evidence_refs || [],
      invalidated_by: data.certification.invalidated_by || [],
      legacy: true
    };
  }

  return data;
}

function listCertificationFiles() {
  const certDir = resolveRepoPath('.claude/Framework/certifications');
  const preflightDir = resolveRepoPath('.claude/Framework/preflight/certificates');
  const files = [];

  for (const dir of [certDir, preflightDir]) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.json')) {
        continue;
      }
      files.push(path.join(dir, entry));
    }
  }

  return files.sort();
}

function groupLatestCertifications() {
  const latest = new Map();
  for (const filePath of listCertificationFiles()) {
    const fileName = path.basename(filePath);
    const name = buildCertificationNameFromFile(fileName);
    const existing = latest.get(name);
    if (!existing || fileName > existing.fileName) {
      latest.set(name, { filePath, fileName });
    }
  }
  return latest;
}

function evaluateCertificationExpiry(policyState, waivers, profile, verdicts, actions) {
  const latest = groupLatestCertifications();
  for (const [name, entry] of latest.entries()) {
    const payload = readCertificationPayload(entry.filePath);
    if (!payload) {
      continue;
    }
    const ttlHours = DEFAULT_TTL_HOURS[name] || 24;
    const issuedAt = payload.issued_at || nowIso();
    const expiresAt = payload.expires_at || addHours(issuedAt, ttlHours);
    const evidenceRefs = Array.isArray(payload.evidence_refs) ? payload.evidence_refs : [];
    const currentState = loadCurrentStateHash({
      name,
      profile,
      policy_summary: policyState.summary,
      evidence_refs: evidenceRefs.map((ref) => readJson(resolveRepoPath(ref), null))
    });
    const invalidatedBy = [];

    if (Date.now() > new Date(expiresAt).getTime()) {
      invalidatedBy.push('ttl_expired');
    }
    if (!payload.state_hash) {
      invalidatedBy.push('missing_state_hash');
    } else if (payload.state_hash !== currentState) {
      invalidatedBy.push('state_hash_changed');
    }
    if (name === 'framework-health' && policyState.healthGateStatus !== 'PASS') {
      invalidatedBy.push('health_gate_block');
    }
    if (name === 'release-ready' && policyState.summary.status !== 'PASS') {
      invalidatedBy.push('policy_gate_block');
    }

    if (invalidatedBy.length === 0) {
      continue;
    }

    pushVerdict(
      entry.filePath.replace(PROJECT_ROOT, '').replace(/^\/+/, ''),
      'certification_expired',
      'HIGH',
      'invalidate-cert',
      'VIOLATION',
      `Certification "${name}" is no longer valid`,
      { invalidated_by: invalidatedBy, expires_at: expiresAt },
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

function buildLifecycleReport(portfolio, actions) {
  const actionMap = new Map();
  for (const action of actions) {
    if (!actionMap.has(action.target)) {
      actionMap.set(action.target, []);
    }
    actionMap.get(action.target).push(action.action);
  }

  const byLifecycle = {};
  for (const entry of portfolio.scripts) {
    byLifecycle[entry.lifecycle] = (byLifecycle[entry.lifecycle] || 0) + 1;
  }

  return {
    generated_at: nowIso(),
    summary: {
      total_artifacts: portfolio.scripts.length,
      by_lifecycle: byLifecycle
    },
    artifacts: portfolio.scripts.map((entry) => ({
      path: entry.path,
      owner: entry.owner,
      lifecycle: entry.lifecycle,
      surface: entry.surface,
      status: entry.status,
      public_contract: entry.public_contract,
      implementation_status: entry.implementation_status,
      policy_actions: uniq(actionMap.get(entry.path) || []),
      age_days: entry.age_days
    }))
  };
}

function buildCertificationRecord(name, profile, status, evidenceRefs, prerequisites, invalidatedBy) {
  const issuedAt = nowIso();
  const expiresAt = addHours(issuedAt, DEFAULT_TTL_HOURS[name] || 24);
  const stateHash = loadCurrentStateHash({
    name,
    profile,
    evidence_refs: evidenceRefs.map((ref) => readJson(resolveRepoPath(ref), null)),
    prerequisites
  });

  return {
    name,
    target: 'repo',
    profile,
    status,
    issued_at: issuedAt,
    expires_at: expiresAt,
    state_hash: stateHash,
    prerequisites,
    evidence_refs: evidenceRefs,
    invalidated_by: invalidatedBy || []
  };
}

function buildCertificationTargetPath(name, issuedAt) {
  const date = (issuedAt || nowIso()).slice(0, 10);
  return `.claude/Framework/certifications/${name}-${date}.json`;
}

function writeCertificationRecord(name, record, options = {}) {
  const targetPath = buildCertificationTargetPath(name, record.issued_at);
  if (options.write !== false) {
    writeVersionedJsonFile(resolveRepoPath(targetPath), record, {
      schema: 'certification-record.v1',
      producer: 'policy-engine'
    });
  }
  return targetPath;
}

function buildClaimsPayload(policyReport, certificationPath) {
  return {
    generated_at: nowIso(),
    status: policyReport.summary.status === 'PASS' ? 'READY_FOR_RELEASE_GATE' : 'NOT_CERTIFIED',
    managed_block: README_MANAGED_BLOCK,
    readme_managed: true,
    certification_path: certificationPath,
    policy_report_path: POLICY_REPORT_PATH,
    lifecycle_report_path: LIFECYCLE_REPORT_PATH
  };
}

function renderClaimsMarkdown(claims, policyReport, certificationRecord) {
  return [
    '# Policy Claims',
    '',
    `Generated: ${claims.generated_at}`,
    `Readiness status: ${claims.status}`,
    `Policy gate: ${policyReport.summary.status}`,
    `Certification record: ${claims.certification_path || 'none'}`,
    `Certification status: ${certificationRecord.status}`,
    '',
    'This file is generated by the policy engine. Do not hand-edit readiness claims.'
  ].join('\n');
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
  }, waivers, profile, policyReport.verdicts, policyReport.actions);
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

  const claims = buildClaimsPayload(policyReport, releaseReadyPath);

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
