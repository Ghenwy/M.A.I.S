'use strict';

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const {
  PROJECT_ROOT,
  resolveRepoPath,
  repoRelative,
  listFilesRecursive,
  nowIso,
  readJson
} = require('./hardening-utils');
const { buildAudit } = require('./script-usage-audit');
const {
  REGISTRY_PATH,
  DEPRECATIONS_PATH,
  DEFAULT_OWNERS_BY_PREFIX,
  CRITICAL_PUBLIC_PREFIXES,
  STUB_SIGNATURES
} = require('./policy-engine-config');

function addHours(isoString, hours) {
  return new Date(new Date(isoString).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

// The config is the only source of prefixes: prefixes carried over from the
// previous registry kept owners of agents that no longer exist.
function normalizeOwnersByPrefix() {
  return { ...DEFAULT_OWNERS_BY_PREFIX };
}

function agentExists(agentName) {
  const agentFile = resolveRepoPath(path.join('.claude', 'agents', `${agentName}.md`));
  return fs.existsSync(agentFile);
}

function getOwnerFromPrefixes(filePath, ownersByPrefix) {
  const prefixes = Object.keys(ownersByPrefix).sort((left, right) => right.length - left.length);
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

// A test references a script when it names its path, its file name, or loads it
// as a module without extension (require('../x/build')). The bare module name is
// not enough: words like "build" or "generate" appear in unrelated tests.
function testMentionsScript(content, scriptPath) {
  const baseName = path.basename(scriptPath);
  if (content.includes(scriptPath) || content.includes(baseName)) {
    return true;
  }
  const moduleName = path.basename(scriptPath, '.js');
  const quotes = ["'", '"', '`'];
  if (quotes.some((quote) => content.includes(`/${moduleName}${quote}`))) {
    return true;
  }
  // require(path.join(..., 'module-name')): the module is the last segment of a joined path.
  const escapedModuleName = moduleName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const joinedPathPattern = new RegExp(`path\\.join\\([^;\\n]*['"\`]${escapedModuleName}['"\`]\\s*\\)\\s*\\)`);
  return joinedPathPattern.test(content);
}

function buildTestReferenceMap(scriptPaths, testFiles) {
  const references = new Map(scriptPaths.map((scriptPath) => [scriptPath, new Set()]));

  for (const testFile of testFiles) {
    let content = '';
    try {
      content = fs.readFileSync(resolveRepoPath(testFile), 'utf8');
    } catch (_) {
      continue;
    }

    for (const scriptPath of scriptPaths) {
      if (testMentionsScript(content, scriptPath)) {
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
    // Fallback to file mtime below.
  }

  try {
    const stat = fs.statSync(resolveRepoPath(scriptPath));
    return Math.floor((Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24));
  } catch (_) {
    return null;
  }
}

// The configured prefix wins over the owner carried in the registry, so a change
// in DEFAULT_OWNERS_BY_PREFIX reaches existing entries. An owner that is not an
// agent in .claude/agents/ is reported as unknown_owner instead of kept.
function resolvePortfolioOwner(script, registry, existingEntry, isKnownAgent = agentExists) {
  const candidates = [
    getOwnerFromPrefixes(script.path, registry.owners_by_prefix),
    existingEntry?.owner,
    script.owner
  ];
  const owner = candidates.find((candidate) => candidate && isKnownAgent(candidate));
  return owner || 'unknown_owner';
}

// Tests are recomputed from the tree on every run, never carried over, so a
// reference disappears when the test stops mentioning the script.
// References found in the current tree exist by construction. The ones carried
// over from the previous registry may point to files deleted since then, and
// without this filter they would stay in the registry forever.
function keepExistingReferences(references, referenceExists) {
  const carriedReferences = references || [];
  return carriedReferences.filter((reference) => referenceExists(reference));
}

function repoFileExists(reference) {
  const absolutePath = resolveRepoPath(reference);
  return fs.existsSync(absolutePath);
}

function buildPortfolioReferences(script, existingEntry, testReferenceMap, referenceExists = repoFileExists) {
  const carriedConsumers = keepExistingReferences(existingEntry?.consumers, referenceExists);
  const tests = uniq([
    ...(testReferenceMap.get(script.path) ? [...testReferenceMap.get(script.path)] : []),
    ...script.direct_references.filter((reference) => /(\.test\.|\.spec\.|__tests__)/.test(reference))
  ]).sort();
  const consumers = uniq([
    ...carriedConsumers,
    ...script.direct_references.filter((reference) => !/(\.test\.|\.spec\.|__tests__)/.test(reference)),
    ...script.imported_by
  ]).sort();
  return { tests, consumers };
}

function normalizeRegistry() {
  const registry = readJson(resolveRepoPath(REGISTRY_PATH), { scripts: [], owners_by_prefix: {} });
  const scripts = Array.isArray(registry.scripts) ? registry.scripts : [];
  const byPath = new Map(scripts.map((entry) => [entry.path, entry]));
  return {
    raw: registry,
    owners_by_prefix: normalizeOwnersByPrefix(),
    byPath
  };
}

function normalizeDeprecations() {
  const ledger = readJson(resolveRepoPath(DEPRECATIONS_PATH), { deprecations: [] });
  const deprecations = Array.isArray(ledger.deprecations) ? ledger.deprecations : [];
  const byPath = new Map(deprecations.map((entry) => [entry.path, entry]));
  return { raw: ledger, byPath };
}

function buildPortfolioEntry(script, registry, deprecations, testReferenceMap) {
  const existingEntry = registry.byPath.get(script.path) || null;
  const deprecationEntry = deprecations.byPath.get(script.path) || null;
  const owner = resolvePortfolioOwner(script, registry, existingEntry);
  const surface = inferSurface(script, existingEntry);
  const publicContract = inferPublicContract(script, existingEntry, surface);
  const { tests, consumers } = buildPortfolioReferences(script, existingEntry, testReferenceMap);
  const lifecycle = inferLifecycle(script, existingEntry, deprecationEntry);

  return {
    path: script.path,
    owner,
    status: existingEntry?.status || script.status,
    lifecycle,
    surface,
    public_contract: publicContract,
    consumers,
    tests,
    implementation_status: inferImplementationStatus(script, existingEntry, deprecationEntry),
    replacement: existingEntry?.replacement || deprecationEntry?.replacement_path || null,
    deprecated_at: existingEntry?.deprecated_at || deprecationEntry?.introduced_at || null,
    remove_after: existingEntry?.remove_after || deprecationEntry?.remove_after || null,
    compatibility_test: existingEntry?.compatibility_test || deprecationEntry?.backward_compatibility_test || null,
    direct_references: script.direct_references,
    imported_by: script.imported_by,
    age_days: inferAgeDays(script.path)
  };
}

function buildPortfolioPayload(options = {}) {
  const audit = options.audit || buildAudit();
  const registry = options.registry || normalizeRegistry();
  const deprecations = options.deprecations || normalizeDeprecations();
  const testFiles = options.testFiles || collectTestFiles();
  const testReferenceMap = buildTestReferenceMap(
    audit.scripts.map((script) => script.path),
    testFiles
  );

  const entries = audit.scripts
    .map((script) => buildPortfolioEntry(script, registry, deprecations, testReferenceMap))
    .sort((left, right) => left.path.localeCompare(right.path));

  return {
    version: '2.0.0',
    updated_at: nowIso(),
    status_enum: ['ACTIVE', 'LEGACY', 'ORPHAN', 'INTERNAL'],
    lifecycle_enum: ['proposed', 'active', 'deprecated', 'archived', 'removed'],
    surface_enum: ['operational', 'public', 'internal', 'archived'],
    implementation_status_enum: ['implemented', 'shim', 'stub', 'archived'],
    owners_by_prefix: registry.owners_by_prefix,
    scripts: entries
  };
}

function deriveDeprecationsLedger(portfolio) {
  const generatedAt = nowIso();
  const deprecations = portfolio.scripts
    .filter((entry) => entry.lifecycle === 'deprecated')
    .map((entry) => ({
      path: entry.path,
      owner: entry.owner,
      status: 'active_deprecation',
      alias_shim: entry.implementation_status === 'shim',
      replacement_path: entry.replacement || entry.path,
      introduced_at: entry.deprecated_at || generatedAt,
      remove_after: entry.remove_after || addHours(generatedAt, 24 * 30),
      changelog_ref: 'CHANGELOG.md',
      backward_compatibility_test: entry.compatibility_test || null
    }));

  return {
    version: '2.0.0',
    updated_at: generatedAt,
    deprecations
  };
}

module.exports = {
  collectTestFiles,
  buildTestReferenceMap,
  testMentionsScript,
  normalizeRegistry,
  normalizeDeprecations,
  buildPortfolioReferences,
  resolvePortfolioOwner,
  buildPortfolioPayload,
  deriveDeprecationsLedger
};
