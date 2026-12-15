#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ CleanCode Gate
 * Validates JS files against CleanCode thresholds from YAML profiles.
 *
 * Usage:
 *   node cleancode-gate.js --profile general --all --output json
 *   node cleancode-gate.js --target ./src --output text
 *   node cleancode-gate.js --help
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { readFile, fileExists } = require('../shared/file-utils');
const {
  emitGateResult,
  emitGateFailure,
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION
} = require('../shared/gate-emitter');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const CLEANCODE_DIR = path.resolve(__dirname, '../../cleanCode');
const SCRIPTS_DIR = path.resolve(__dirname, '../../scripts');
const SCRIPT_REGISTRY_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'contracts', 'script-registry.json');
const GATE_ID = 'cleancode';
const WRAPPER_FUNCTION_NAMES = new Set(['applyTo']);

const DEFAULT_THRESHOLDS = {
  ccn: 15,
  function_loc: 125,
  module_loc: 650,
  nesting: 5
};

function showHelp() {
  const help = [
    'MAIS+ CleanCode Gate v1.0.0',
    '',
    'Usage: node cleancode-gate.js [options]',
    '',
    'Options:',
    '  --profile <name>  CleanCode profile (default: general)',
    '  --all             Scan .claude/core/scripts/**/*.js',
    '  --target <path>   Scan .js files in target directory',
    '  --output json|text Output format (default: json)',
    '  --help            Show this help',
    '',
    'Exit codes: 0 = PASS, 1 = FAIL (violations found)'
  ].join('\n');
  console.log(help);
}

function parseArgs(argv) {
  const args = { profile: 'general', all: false, target: null, output: 'json' };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--profile': args.profile = argv[++i] || 'general'; break;
      case '--all': args.all = true; break;
      case '--target': args.target = argv[++i] || null; break;
      case '--output': args.output = argv[++i] || 'json'; break;
      case '--help': showHelp(); process.exit(0);
    }
  }
  return args;
}

function parseYamlThresholds(content) {
  const thresholds = { ...DEFAULT_THRESHOLDS };
  const ccnMatch = content.match(/complexity_limit:\s*(\d+)/);
  const fnLocMatch = content.match(/function_size_limit:\s*(\d+)/);
  const modLocMatch = content.match(/module_size_limit:\s*(\d+)/);
  const nestMatch = content.match(/nesting_depth_limit:\s*(\d+)/);
  if (ccnMatch) thresholds.ccn = parseInt(ccnMatch[1], 10);
  if (fnLocMatch) thresholds.function_loc = parseInt(fnLocMatch[1], 10);
  if (modLocMatch) thresholds.module_loc = parseInt(modLocMatch[1], 10);
  if (nestMatch) thresholds.nesting = parseInt(nestMatch[1], 10);
  return thresholds;
}

function loadThresholds(profile) {
  const yamlPath = path.join(CLEANCODE_DIR, `${profile}.yaml`);
  if (!fileExists(yamlPath)) {
    console.error(`Profile not found: ${yamlPath}, using defaults`);
    return DEFAULT_THRESHOLDS;
  }
  const content = readFile(yamlPath);
  return parseYamlThresholds(content);
}

function loadScriptRegistry() {
  if (!fileExists(SCRIPT_REGISTRY_PATH)) {
    return new Map();
  }

  try {
    const raw = JSON.parse(readFile(SCRIPT_REGISTRY_PATH));
    const scripts = Array.isArray(raw?.data?.scripts)
      ? raw.data.scripts
      : (Array.isArray(raw?.scripts) ? raw.scripts : []);
    return new Map(scripts.map((script) => [script.path, script]));
  } catch (_error) {
    return new Map();
  }
}

function collectJsFiles(dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', 'build', 'coverage', '.git'].includes(entry.name)) continue;
      results.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(fullPath);
    }
  }
  return results;
}

function countNonBlankLines(content) {
  return content.split('\n').filter(line => line.trim().length > 0).length;
}

function estimateCCN(content) {
  const keywords = (content.match(/\b(?:if|for|while|do|case|catch)\b/g) || []).length;
  const operators = (content.match(/&&|\|\||\?\?/g) || []).length;
  return 1 + keywords + operators;
}

function stripLiterals(line) {
  let result = '';
  let i = 0;
  const len = line.length;
  while (i < len) {
    if (line[i] === '\\' && (line[i + 1] === '{' || line[i + 1] === '}')) {
      result += 'XX';
      i += 2;
    } else if (line[i] === '/' && line[i + 1] === '/') {
      result += ' '.repeat(len - i);
      break;
    } else if (line[i] === '"' || line[i] === "'" || line[i] === '`') {
      const q = line[i];
      result += q;
      i++;
      while (i < len && line[i] !== q) {
        if (line[i] === '\\') { result += 'XX'; i += 2; }
        else { result += 'X'; i++; }
      }
      if (i < len) { result += q; i++; }
    } else {
      result += line[i];
      i++;
    }
  }
  return result;
}

function estimateMaxNesting(content) {
  let max = 0;
  let current = 0;
  for (const line of content.split('\n')) {
    const stripped = stripLiterals(line);
    for (const char of stripped) {
      if (char === '{') { current++; if (current > max) max = current; }
      else if (char === '}') { current = Math.max(0, current - 1); }
    }
  }
  return max;
}

function tryMatchFunction(line, fnPatterns) {
  for (const pat of fnPatterns) {
    const m = line.match(pat);
    if (m) {
      const name = m[2] || m[1] || 'anonymous';
      if (!['const', 'let', 'var', 'async'].includes(name)) {
        return { name, line };
      }
    }
  }
  return null;
}

function extractFunctions(content) {
  const functions = [];
  const lines = content.split('\n');
  const fnPatterns = [
    /^\s*function\s+(\w+)/,
    /^\s*(const|let|var)\s+(\w+)\s*=\s*(async\s+)?function/,
    /^\s*(const|let|var)\s+(\w+)\s*=\s*(async\s+)?\(/,
    /^\s*(const|let|var)\s+(\w+)\s*=\s*(async\s+)?\w+\s*=>/,
    /^\s*(async\s+)?(\w+)\s*\([^)]*\)\s*\{/
  ];
  let braceDepth = 0;
  let currentFn = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!currentFn) {
      const match = tryMatchFunction(line, fnPatterns);
      if (match) {
        currentFn = { name: match.name, startLine: i, lines: [line] };
        braceDepth = 0;
      }
    }
    if (currentFn) {
      if (i !== currentFn.startLine) currentFn.lines.push(line);
      const stripped = stripLiterals(line);
      for (const ch of stripped) {
        if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth--;
      }
      if (braceDepth <= 0 && currentFn.lines.length > 1) {
        functions.push(currentFn);
        currentFn = null;
      }
    }
  }
  if (currentFn) functions.push(currentFn);
  return functions;
}

function addCCNViolation(fn, relPath, thresholds, violations) {
  if (fn.cyclomatic > thresholds.ccn) {
    violations.push({
      file: relPath,
      type: 'CCN',
      value: fn.cyclomatic,
      limit: thresholds.ccn,
      function: fn.name || 'anonymous'
    });
  }
}

function detectSilentCatches(content, relPath, violations) {
  const pat = /catch\s*\([^)]*\)\s*\{\s*\}/;
  content.split('\n').forEach((line, idx) => {
    if (pat.test(line)) {
      violations.push({ file: relPath, type: 'SILENT_CATCH', value: line.trim(), limit: 0, line: idx + 1 });
    }
  });
}

function analyzeFile(filePath, thresholds) {
  const violations = [];
  const content = readFile(filePath);
  const relPath = path.relative(PROJECT_ROOT, filePath);
  const nonBlank = countNonBlankLines(content);

  if (nonBlank > thresholds.module_loc) {
    violations.push({
      file: relPath,
      type: 'MODULE_LOC',
      value: nonBlank,
      limit: thresholds.module_loc
    });
  }

  let ccnFromEscomplex = false;
  let escomplex = null;
  try { escomplex = require('escomplex'); } catch (_) { /* fallback to per-function estimateCCN */ }

  if (escomplex) {
    try {
      const result = escomplex.analyse(content);
      for (const fn of (result.functions || [])) {
        addCCNViolation(fn, relPath, thresholds, violations);
      }
      ccnFromEscomplex = true;
    } catch (_) { /* parse error, fall through to estimateCCN */ }
  }

  const functions = extractFunctions(content);
  for (const fn of functions) {
    const fnNonBlank = fn.lines.filter(l => l.trim().length > 0).length;
    if (fnNonBlank > thresholds.function_loc) {
      violations.push({
        file: relPath,
        type: 'FUNCTION_LOC',
        value: fnNonBlank,
        limit: thresholds.function_loc,
        function: fn.name
      });
    }
    if (!ccnFromEscomplex) {
      const fnCCN = estimateCCN(fn.lines.join('\n'));
      if (fnCCN > thresholds.ccn) {
        violations.push({ file: relPath, type: 'CCN', value: fnCCN, limit: thresholds.ccn, function: fn.name });
      }
    }
  }

  detectSilentCatches(content, relPath, violations);

  const maxNesting = estimateMaxNesting(content);
  if (maxNesting > thresholds.nesting) {
    violations.push({
      file: relPath,
      type: 'NESTING',
      value: maxNesting,
      limit: thresholds.nesting
    });
  }

  return violations;
}

function isLiveSurface(surface) {
  return surface === 'public' || surface === 'operational';
}

function isMinorOverflow(value, limit, type, functionName) {
  if (!Number.isFinite(value) || !Number.isFinite(limit)) {
    return false;
  }

  if (functionName && WRAPPER_FUNCTION_NAMES.has(functionName)) {
    return true;
  }

  if (type === 'FUNCTION_LOC' || type === 'MODULE_LOC') {
    return value <= Math.ceil(limit * 1.10);
  }

  if (type === 'NESTING') {
    return value <= limit + 3;
  }

  return false;
}

function classifyViolation(violation, registryByPath) {
  const registryEntry = registryByPath.get(violation.file) || {};
  const surface = registryEntry.surface || 'unknown';
  const status = registryEntry.status || 'UNREGISTERED';
  const liveSurface = isLiveSurface(surface);
  let blocking = false;
  let policyReason = 'warning_only';

  if (!liveSurface) {
    policyReason = 'non_live_surface';
  } else if (violation.type === 'SILENT_CATCH') {
    blocking = true;
    policyReason = 'silent_catch_live_surface';
  } else if (violation.type === 'CCN') {
    policyReason = 'ccn_warning_only';
  } else if (isMinorOverflow(violation.value, violation.limit, violation.type, violation.function)) {
    policyReason = WRAPPER_FUNCTION_NAMES.has(violation.function)
      ? 'registration_wrapper_warning'
      : 'minor_overflow_warning';
  } else {
    blocking = true;
    policyReason = 'severe_structural_violation_live_surface';
  }

  return {
    ...violation,
    script_surface: surface,
    script_status: status,
    blocking,
    severity: blocking ? 'blocking' : 'warning',
    policy_reason: policyReason
  };
}

function runCleanCodeGate(argv) {
  const args = parseArgs(argv);
  const thresholds = loadThresholds(args.profile);
  const registryByPath = loadScriptRegistry();
  let files = [];

  if (args.all) {
    files.push(...collectJsFiles(SCRIPTS_DIR));
  }
  if (args.target) {
    const targetPath = path.resolve(args.target);
    files.push(...collectJsFiles(targetPath));
  }
  if (!args.all && !args.target) {
    files.push(...collectJsFiles(SCRIPTS_DIR));
  }

  const uniqueFiles = [...new Set(files)];
  const rawViolations = [];

  for (const file of uniqueFiles) {
    rawViolations.push(...analyzeFile(file, thresholds));
  }

  const allViolations = rawViolations.map((violation) => classifyViolation(violation, registryByPath));
  const blockingViolations = allViolations.filter((violation) => violation.blocking);
  const warningViolations = allViolations.filter((violation) => !violation.blocking);

  const bySurface = {};
  const byStatus = {};
  const bySeverity = { blocking: blockingViolations.length, warning: warningViolations.length };
  for (const violation of allViolations) {
    bySurface[violation.script_surface] = (bySurface[violation.script_surface] || 0) + 1;
    byStatus[violation.script_status] = (byStatus[violation.script_status] || 0) + 1;
  }

  const pass = blockingViolations.length === 0;
  const status = pass ? 'PASS' : 'FAIL';
  const summaryMessage = pass
    ? (warningViolations.length === 0
      ? `CleanCode gate passed for ${uniqueFiles.length} file(s)`
      : `No blocking CleanCode violations on live surface; ${warningViolations.length} warning-level violation(s) remain across ${uniqueFiles.length} file(s)`)
    : `${blockingViolations.length} blocking CleanCode violation(s) detected on live surface; ${warningViolations.length} warning-level violation(s) remain`;

  const result = {
    gate_id: GATE_ID,
    profile: args.profile,
    thresholds: {
      ccn: thresholds.ccn,
      function_loc: thresholds.function_loc,
      module_loc: thresholds.module_loc,
      nesting: thresholds.nesting
    },
    violations: allViolations,
    files_scanned: uniqueFiles.length,
    blocking_violations: blockingViolations,
    warning_violations: warningViolations,
    pass,
    status,
    exit_code: pass ? 0 : 1,
    timestamp_utc: new Date().toISOString(),
    summary: {
      message: summaryMessage,
      totals: {
        files_scanned: uniqueFiles.length,
        violations: allViolations.length,
        blocking_violations: blockingViolations.length,
        warning_violations: warningViolations.length
      }
    },
    evidence: {
      generated_at: new Date().toISOString(),
      producer: 'cleancode-gate',
      target_scope: args.all ? '.claude/core/scripts/**/*.js' : (args.target || '.claude/core/scripts/**/*.js'),
      files_scanned: uniqueFiles.length,
      violations_count: allViolations.length,
      blocking_violations_count: blockingViolations.length,
      warning_violations_count: warningViolations.length
    },
    policy: {
      blocking_scope: 'live surfaces (public|operational) with severe structural violations or silent catches',
      warning_scope: 'CCN-only drift, archived/internal debt, registration wrappers, and minor threshold overflows',
      by_surface: bySurface,
      by_status: byStatus,
      by_severity: bySeverity
    },
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    text_lines: allViolations.map(v => {
      if (v.type === 'SILENT_CATCH') {
        return `${v.severity.toUpperCase()} SILENT_CATCH ${v.file}:${v.line} ${v.value} surface=${v.script_surface} status=${v.script_status} reason=${v.policy_reason}`;
      }
      const fn = v.function ? ` [${v.function}]` : '';
      return `${v.severity.toUpperCase()} ${v.type} ${v.file}${fn} value=${v.value} limit=${v.limit} surface=${v.script_surface} status=${v.script_status} reason=${v.policy_reason}`;
    })
  };

  return result;
}

function main() {
  const args = parseArgs(process.argv);
  try {
    const result = runCleanCodeGate(process.argv);
    emitGateResult(result, { format: args.output });
    process.exitCode = result.exit_code;
  } catch (error) {
    emitGateFailure({
      gateId: GATE_ID,
      format: args.output,
      exitCode: 1,
      message: 'CleanCode gate failed before producing a valid result',
      errorMessage: error.message,
      errorDetails: {
        stack: error.stack
      },
      producer: 'cleancode-gate',
      targetScope: args.all ? '.claude/core/scripts/**/*.js' : (args.target || '.claude/core/scripts/**/*.js'),
      legacy: {
        profile: args.profile,
        thresholds: loadThresholds(args.profile),
        violations: [],
        files_scanned: 0,
        pass: false,
        status: 'BROKEN_GATE',
        summary: {
          message: 'CleanCode gate failed before producing a valid result',
          totals: {
            files_scanned: 0,
            violations: 0
          }
        }
      }
    });
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { runCleanCodeGate, main };
