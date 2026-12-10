#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Script Usage Audit
 *
 * Classifies scripts into ACTIVE | LEGACY | ORPHAN | INTERNAL.
 */

const fs = require('fs');
const path = require('path');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  repoRelative,
  listFilesRecursive,
  writeReport,
  nowIso,
  readJson
} = require('./hardening-utils');

const SCRIPT_ROOT = resolveRepoPath('.claude/core/scripts');
const CONTRACT_PATH = '.claude/core/contracts/script-registry.json';
const DEPRECATIONS_PATH = '.claude/core/contracts/deprecations.json';
const EXTERNAL_REFERENCE_SOURCES = [
  { path: '.claude/commands', extensions: ['.md'] },
  // Skills and agents are entry points too: a script that only a SKILL.md runs is
  // in use, not an orphan.
  { path: '.claude/skills', extensions: ['.md'] },
  { path: '.claude/agents', extensions: ['.md'] },
  { path: '.claude/rules', extensions: ['.md'] },
  { path: 'CLAUDE.md', file: true },
  { path: '.claude/CLAUDE.md', file: true },
  { path: '.claude/core/CLAUDE.md', file: true },
  { path: '.github/workflows', extensions: ['.yml', '.yaml'] },
  // settings.local.json is gitignored and differs per machine. Reading it made the
  // committed registry depend on who generated it, so --check could never pass in CI.
  { path: '.claude/settings.template.json', file: true },
  { path: 'package.json', file: true },
  { path: '.claude/core/test', extensions: ['.js'] }
];

function printUsage() {
  console.log(`
MAIS+ Script Usage Audit

Usage:
  node .claude/core/scripts/hardening/script-usage-audit.js --output json

Options:
  --output json|text   Output format (default: json)
  --strict             Exit non-zero if ORPHAN scripts found
  --help, -h           Show this help
`);
}

function collectExternalSourceFiles() {
  const files = [];

  for (const source of EXTERNAL_REFERENCE_SOURCES) {
    const full = resolveRepoPath(source.path);
    if (!fs.existsSync(full)) continue;

    if (source.file) {
      files.push(full);
      continue;
    }

    const fromDir = listFilesRecursive(source.path, {
      extensions: source.extensions || null,
      includeHidden: true
    });

    for (const file of fromDir) {
      files.push(file);
    }
  }

  return [...new Set(files)];
}

function buildRuntimeIndex(scriptRelPaths) {
  const byRelative = new Set(scriptRelPaths.map(p => p.replace(/\\/g, '/')));
  const byBaseCounts = new Map();

  for (const rel of byRelative) {
    const base = path.basename(rel);
    byBaseCounts.set(base, (byBaseCounts.get(base) || 0) + 1);
  }

  const uniqueByBase = new Map();
  for (const rel of byRelative) {
    const base = path.basename(rel);
    if (byBaseCounts.get(base) === 1) {
      uniqueByBase.set(base, rel);
    }
  }

  return {
    byRelative,
    uniqueByBase
  };
}

function sanitizeToken(token) {
  if (!token) return '';
  let cleaned = String(token).trim();
  cleaned = cleaned.replace(/^[`"'(]+/, '');
  cleaned = cleaned.replace(/[`"'),.;:]+$/, '');
  return cleaned.replace(/\\/g, '/');
}

function extractScriptTokens(content) {
  const tokens = new Set();
  const nodeRegex = /\bnode\s+["']?([^"'`\s]+\.js)\b/g;
  const scriptPathRegex = /(\.claude[\\/]+core[\\/]+scripts[\\/][^\s`"')]+\.js)/g;

  let match;
  while ((match = nodeRegex.exec(content))) {
    tokens.add(sanitizeToken(match[1]));
  }
  while ((match = scriptPathRegex.exec(content))) {
    tokens.add(sanitizeToken(match[1]));
  }

  return [...tokens];
}

function resolveScriptToken(token, sourceFileAbsPath, runtimeIndex) {
  const value = sanitizeToken(token);
  if (!value || !value.endsWith('.js')) return null;
  if (value.includes('://')) return null;

  let candidate = null;
  if (value.startsWith('.claude/')) {
    candidate = value;
  } else if (value.startsWith('./') || value.startsWith('../')) {
    candidate = repoRelative(path.resolve(path.dirname(sourceFileAbsPath), value));
  } else {
    const base = path.basename(value);
    candidate = runtimeIndex.uniqueByBase.get(base) || null;
  }

  if (!candidate) return null;
  candidate = candidate.replace(/\\/g, '/');
  if (!runtimeIndex.byRelative.has(candidate)) return null;
  return candidate;
}

function collectExternalReferences(scriptRelPaths) {
  const runtimeIndex = buildRuntimeIndex(scriptRelPaths);
  const sourceFiles = collectExternalSourceFiles();
  const references = new Map();

  for (const sourceFile of sourceFiles) {
    let content = '';
    try {
      content = fs.readFileSync(sourceFile, 'utf8');
    } catch (e) {
      continue;
    }

    const tokens = extractScriptTokens(content);
    if (tokens.length === 0) continue;

    const evidence = repoRelative(sourceFile);
    for (const token of tokens) {
      const resolved = resolveScriptToken(token, sourceFile, runtimeIndex);
      if (!resolved) continue;

      if (!references.has(resolved)) {
        references.set(resolved, new Set());
      }
      references.get(resolved).add(evidence);
    }
  }

  return references;
}

function parseRequireDependencies(scriptFiles) {
  const byImporter = new Map();
  const byTarget = new Map();
  const allSet = new Set(scriptFiles.map(f => f.replace(/\\/g, '/')));

  for (const fullPath of scriptFiles) {
    const normalizedImporter = fullPath.replace(/\\/g, '/');
    let content = '';
    try {
      content = fs.readFileSync(fullPath, 'utf8');
    } catch (e) {
      continue;
    }

    const regex = /require\(['"](.+?)['"]\)/g;
    let match;
    while ((match = regex.exec(content))) {
      const importPath = match[1];
      if (!importPath.startsWith('.')) continue;
      const resolved = path.resolve(path.dirname(fullPath), importPath);
      const candidates = [
        resolved,
        `${resolved}.js`,
        path.join(resolved, 'index.js')
      ];

      let target = null;
      for (const candidate of candidates) {
        const normalized = candidate.replace(/\\/g, '/');
        if (allSet.has(normalized)) {
          target = normalized;
          break;
        }
      }
      if (!target) continue;

      if (!byImporter.has(normalizedImporter)) byImporter.set(normalizedImporter, new Set());
      byImporter.get(normalizedImporter).add(target);

      if (!byTarget.has(target)) byTarget.set(target, new Set());
      byTarget.get(target).add(normalizedImporter);
    }
  }

  return { byImporter, byTarget };
}

function classifyScript(scriptRelPath, context) {
  const {
    registry,
    deprecatedScripts,
    externalReferences,
    internalDependencyGraph
  } = context;

  const fullPath = resolveRepoPath(scriptRelPath).replace(/\\/g, '/');
  const directRefs = [...(externalReferences.get(scriptRelPath) || new Set())].sort();
  const importedBy = [...(internalDependencyGraph.byTarget.get(fullPath) || new Set())]
    .map(repoRelative)
    .sort();

  const registryEntry = (registry.scripts || []).find(s => s.path === scriptRelPath) || null;
  let owner = registryEntry?.owner || null;

  if (!owner && registry.owners_by_prefix && typeof registry.owners_by_prefix === 'object') {
    const prefixes = Object.keys(registry.owners_by_prefix).sort((a, b) => b.length - a.length);
    for (const prefix of prefixes) {
      if (scriptRelPath.replace(/\\/g, '/').startsWith(prefix)) {
        owner = registry.owners_by_prefix[prefix];
        break;
      }
    }
  }

  if (deprecatedScripts.has(scriptRelPath) || (registryEntry && registryEntry.status === 'LEGACY')) {
    return { status: 'LEGACY', directRefs, importedBy, owner };
  }

  if (directRefs.length > 0) {
    return { status: 'ACTIVE', directRefs, importedBy, owner };
  }

  if (importedBy.length > 0) {
    return { status: 'INTERNAL', directRefs, importedBy, owner };
  }

  return { status: 'ORPHAN', directRefs, importedBy, owner };
}

function buildAudit() {
  const registry = readJson(resolveRepoPath(CONTRACT_PATH), { scripts: [], owners: {} });
  const deprecations = readJson(resolveRepoPath(DEPRECATIONS_PATH), { deprecations: [] });
  const deprecatedScripts = new Set((deprecations.deprecations || []).map(d => d.path));

  const scriptFiles = listFilesRecursive('.claude/core/scripts', { extensions: ['.js'] });
  const scriptRelPaths = scriptFiles
    .map(f => repoRelative(f))
    .sort();

  const internalDependencyGraph = parseRequireDependencies(scriptFiles);
  const externalReferences = collectExternalReferences(scriptRelPaths);

  const scripts = [];
  const counts = {
    ACTIVE: 0,
    LEGACY: 0,
    ORPHAN: 0,
    INTERNAL: 0
  };

  for (const relPath of scriptRelPaths) {
    const classification = classifyScript(relPath, {
      registry,
      deprecatedScripts,
      externalReferences,
      internalDependencyGraph
    });

    counts[classification.status]++;
    scripts.push({
      path: relPath,
      status: classification.status,
      owner: classification.owner,
      direct_references: classification.directRefs,
      imported_by: classification.importedBy
    });
  }

  const unknownOwner = scripts.filter(s => !s.owner).map(s => s.path);

  return {
    metadata: {
      generated_at: nowIso(),
      project_root: PROJECT_ROOT.replace(/\\/g, '/'),
      source: 'script-usage-audit'
    },
    summary: {
      total_scripts: scripts.length,
      by_status: counts,
      unknown_owner_count: unknownOwner.length
    },
    unknown_owner: unknownOwner,
    scripts
  };
}

function main() {
  const args = parseCommonArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const report = buildAudit();
  writeReport('.claude/Framework/reports/hardening/latest/script_usage_audit.json', report);

  if (args.output === 'text') {
    console.log(`
Script Usage Audit
==================
Total Scripts: ${report.summary.total_scripts}
By Status: ACTIVE=${report.summary.by_status.ACTIVE} LEGACY=${report.summary.by_status.LEGACY} ORPHAN=${report.summary.by_status.ORPHAN} INTERNAL=${report.summary.by_status.INTERNAL}
Unknown Owner Count: ${report.summary.unknown_owner_count}

Generated: ${report.metadata.generated_at}
`);
  } else {
    console.log(JSON.stringify(report));
  }

  if (args.strict && report.summary.by_status.ORPHAN > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  buildAudit,
  classifyScript,
  parseRequireDependencies
};
