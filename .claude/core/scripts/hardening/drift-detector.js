#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Drift Detector
 *
 * Compares command specs, runtime scripts, templates, and tests for drift.
 */

const fs = require('fs');
const path = require('path');
const { globSync } = require('glob');
const {
  PROJECT_ROOT,
  parseCommonArgs,
  resolveRepoPath,
  repoRelative,
  listFilesRecursive,
  writeReport,
  nowIso
} = require('./hardening-utils');

function printUsage() {
  console.log(`
MAIS+ Drift Detector

Usage:
  node .claude/core/scripts/hardening/drift-detector.js --source .claude/commands --runtime .claude/core/scripts --output json

Options:
  --source <dir>       Source command/spec directory (default: .claude/commands)
  --runtime <dir>      Runtime scripts directory (default: .claude/core/scripts)
  --output json|text   Output format (default: json)
  --no-write           Do not overwrite canonical latest report
  --strict             Exit non-zero if critical/high drift found
  --help, -h           Show this help
`);
}

function parseArgs(argv) {
  const common = parseCommonArgs(argv);
  const args = {
    ...common,
    source: '.claude/commands',
    runtime: '.claude/core/scripts',
    noWrite: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source') args.source = argv[++i] || args.source;
    else if (arg === '--runtime') args.runtime = argv[++i] || args.runtime;
    else if (arg === '--no-write') args.noWrite = true;
  }

  return args;
}

function extractNodeScriptRefs(text) {
  const refs = new Set();
  const regex = /\bnode\s+["']?([^"'`\s]+\.js)\b/g;
  let match;
  while ((match = regex.exec(text))) {
    refs.add(sanitizeRef(match[1]));
  }
  return [...refs];
}

function extractTemplateRefs(text) {
  const refs = new Set();
  const regex = /(\.claude\/core\/templates\/[^\s`"')]+)/g;
  let match;
  while ((match = regex.exec(text))) {
    refs.add(sanitizeRef(match[1]));
  }
  return [...refs];
}

function sanitizeRef(refValue) {
  if (!refValue) return '';
  let value = String(refValue).trim();
  value = value.replace(/^[`"'(]+/, '');
  value = value.replace(/[`"'),.;:]+$/, '');
  return value.replace(/\\/g, '/');
}

function buildRuntimeIndex(runtimeFiles) {
  const byRelative = new Set(runtimeFiles.map(file => repoRelative(file).replace(/\\/g, '/')));
  const baseCounts = new Map();

  for (const rel of byRelative) {
    const base = path.basename(rel);
    baseCounts.set(base, (baseCounts.get(base) || 0) + 1);
  }

  const uniqueByBase = new Map();
  for (const rel of byRelative) {
    const base = path.basename(rel);
    if (baseCounts.get(base) === 1) {
      uniqueByBase.set(base, rel);
    }
  }

  return { byRelative, uniqueByBase };
}

function resolveScriptRef(ref, commandFile, runtimeIndex) {
  const normalized = sanitizeRef(ref);
  if (!normalized || !normalized.endsWith('.js')) return null;

  let resolved = null;
  if (normalized.startsWith('.claude/')) {
    resolved = normalized;
  } else if (normalized.startsWith('./') || normalized.startsWith('../')) {
    resolved = repoRelative(path.resolve(path.dirname(commandFile), normalized));
  } else {
    resolved = runtimeIndex.uniqueByBase.get(path.basename(normalized)) || null;
  }

  if (!resolved) return null;
  resolved = resolved.replace(/\\/g, '/');
  if (!runtimeIndex.byRelative.has(resolved)) return null;
  return resolved;
}

function resolveExistingScriptPath(ref, commandFile) {
  const normalized = sanitizeRef(ref);
  if (!normalized || !normalized.endsWith('.js')) return null;

  let candidate = null;
  if (normalized.startsWith('./') || normalized.startsWith('../')) {
    candidate = path.resolve(path.dirname(commandFile), normalized);
  } else if (normalized.startsWith('.claude/') || normalized.startsWith('/')) {
    candidate = resolveRepoPath(normalized);
  } else if (normalized.includes('/')) {
    candidate = resolveRepoPath(normalized);
  }

  if (!candidate) return null;
  if (!fs.existsSync(candidate)) return null;
  return repoRelative(candidate).replace(/\\/g, '/');
}

function splitTemplateRef(templateRef) {
  const normalized = sanitizeRef(templateRef);
  const hashIndex = normalized.indexOf('#');
  const pathOnly = hashIndex >= 0 ? normalized.slice(0, hashIndex) : normalized;
  const anchor = hashIndex >= 0 ? normalized.slice(hashIndex + 1) : null;
  return {
    normalized,
    pathOnly,
    anchor
  };
}

function hasGlobPattern(input) {
  return /[*?\[]/.test(input);
}

function templateReferenceExists(templateRef) {
  const parts = splitTemplateRef(templateRef);
  if (!parts.pathOnly) return { exists: false, resolvedPath: parts.pathOnly };

  const absPath = resolveRepoPath(parts.pathOnly);
  if (hasGlobPattern(parts.pathOnly)) {
    const matches = globSync(absPath.replace(/\\/g, '/'), { nodir: true });
    return {
      exists: matches.length > 0,
      resolvedPath: parts.pathOnly,
      glob_matches: matches.length
    };
  }

  return {
    exists: fs.existsSync(absPath),
    resolvedPath: parts.pathOnly,
    has_anchor: Boolean(parts.anchor)
  };
}

function loadTestCorpus() {
  const testFiles = listFilesRecursive('.claude/core/test', { extensions: ['.js'] });
  const corpus = [];
  for (const file of testFiles) {
    try {
      corpus.push(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      // ignore
    }
  }
  return corpus.join('\n');
}

function detectDrift(args) {
  const commandFiles = listFilesRecursive(args.source, { extensions: ['.md'] })
    .filter(f => {
      const name = path.basename(f).toLowerCase();
      return !['readme.md', 'license', 'claude.md'].includes(name);
    });

  const runtimeFiles = listFilesRecursive(args.runtime, { extensions: ['.js'] });
  const runtimeIndex = buildRuntimeIndex(runtimeFiles);
  const testCorpus = loadTestCorpus();

  const issues = [];
  const commandRefs = new Set();

  for (const file of commandFiles) {
    let content = '';
    try {
      content = fs.readFileSync(file, 'utf8');
    } catch (e) {
      continue;
    }

    const commandName = path.basename(file, '.md');
    const scriptRefs = extractNodeScriptRefs(content);
    const templateRefs = extractTemplateRefs(content);

    for (const ref of scriptRefs) {
      const resolvedScript = resolveScriptRef(ref, file, runtimeIndex);
      if (resolvedScript) {
        commandRefs.add(resolvedScript);
      } else {
        const externalScript = resolveExistingScriptPath(ref, file);
        if (externalScript) {
          issues.push({
            severity: 'LOW',
            code: 'DRIFT-SCRIPT-OUTSIDE-RUNTIME',
            command: commandName,
            reference: ref,
            file: repoRelative(file),
            message: `Command references script outside runtime directory: ${ref}`,
            details: {
              resolved_path: externalScript
            }
          });
        } else {
          issues.push({
            severity: 'CRITICAL',
            code: 'DRIFT-MISSING-RUNTIME-SCRIPT',
            command: commandName,
            reference: ref,
            file: repoRelative(file),
            message: `Command references missing runtime script: ${ref}`
          });
        }
      }
    }

    for (const tref of templateRefs) {
      const templateCheck = templateReferenceExists(tref);
      if (!templateCheck.exists) {
        issues.push({
          severity: 'HIGH',
          code: 'DRIFT-MISSING-TEMPLATE',
          command: commandName,
          reference: tref,
          file: repoRelative(file),
          message: `Command references missing template: ${tref}`,
          details: {
            resolved_path: templateCheck.resolvedPath
          }
        });
      }
    }
  }

  for (const runtimeFile of runtimeFiles) {
    const rel = repoRelative(runtimeFile).replace(/\\/g, '/');
    const base = path.basename(runtimeFile);
    const inCommands = commandRefs.has(rel) || [...commandRefs].some(ref => path.basename(ref) === base);
    const inTests = testCorpus.includes(base) || testCorpus.includes(rel);

    if (!inCommands) {
      issues.push({
        severity: 'LOW',
        code: 'DRIFT-UNDOCUMENTED-SCRIPT',
        runtime_script: rel,
        message: 'Runtime script not directly referenced in command specs'
      });
    }

    if (!inTests) {
      issues.push({
        severity: 'MEDIUM',
        code: 'DRIFT-UNTESTED-SCRIPT',
        runtime_script: rel,
        message: 'Runtime script has no direct reference in test suites'
      });
    }
  }

  const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const issue of issues) {
    severityCounts[issue.severity] = (severityCounts[issue.severity] || 0) + 1;
  }

  return {
    metadata: {
      generated_at: nowIso(),
      source: args.source,
      runtime: args.runtime,
      project_root: PROJECT_ROOT.replace(/\\/g, '/')
    },
    summary: {
      command_files: commandFiles.length,
      runtime_scripts: runtimeFiles.length,
      total_issues: issues.length,
      by_severity: severityCounts
    },
    issues
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  const report = detectDrift(args);
  const sourceExists = fs.existsSync(resolveRepoPath(args.source));
  const runtimeExists = fs.existsSync(resolveRepoPath(args.runtime));
  const canWrite = !args.noWrite && sourceExists && runtimeExists;
  if (canWrite) {
    writeReport('.claude/Framework/reports/hardening/latest/drift_report.json', report);
  }

  if (args.output === 'text') {
    console.log(`
Drift Detection Report
======================
Command Files: ${report.summary.command_files}
Runtime Scripts: ${report.summary.runtime_scripts}
Total Issues: ${report.summary.total_issues}
By Severity: CRITICAL=${report.summary.by_severity.CRITICAL} HIGH=${report.summary.by_severity.HIGH} MEDIUM=${report.summary.by_severity.MEDIUM} LOW=${report.summary.by_severity.LOW}

Generated: ${report.metadata.generated_at}
Canonical report write: ${canWrite ? 'enabled' : 'suppressed'}
`);
  } else {
    console.log(JSON.stringify(report));
  }

  if (args.strict && (report.summary.by_severity.CRITICAL + report.summary.by_severity.HIGH > 0)) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  detectDrift,
  extractNodeScriptRefs,
  extractTemplateRefs
};
