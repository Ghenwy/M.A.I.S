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
const GATE_ID = 'cleancode';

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

function runCleanCodeGate(argv) {
  const args = parseArgs(argv);
  const thresholds = loadThresholds(args.profile);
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
  const allViolations = [];

  for (const file of uniqueFiles) {
    allViolations.push(...analyzeFile(file, thresholds));
  }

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
    pass: allViolations.length === 0,
    status: allViolations.length === 0 ? 'PASS' : 'FAIL',
    exit_code: allViolations.length === 0 ? 0 : 1,
    timestamp_utc: new Date().toISOString(),
    summary: {
      message: allViolations.length === 0
        ? `CleanCode gate passed for ${uniqueFiles.length} file(s)`
        : `${allViolations.length} CleanCode violation(s) detected across ${uniqueFiles.length} file(s)`,
      totals: {
        files_scanned: uniqueFiles.length,
        violations: allViolations.length
      }
    },
    evidence: {
      generated_at: new Date().toISOString(),
      producer: 'cleancode-gate',
      target_scope: args.all ? '.claude/core/scripts/**/*.js' : (args.target || '.claude/core/scripts/**/*.js'),
      files_scanned: uniqueFiles.length,
      violations_count: allViolations.length
    },
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    text_lines: allViolations.map(v => {
      if (v.type === 'SILENT_CATCH') {
        return `SILENT_CATCH ${v.file}:${v.line} ${v.value}`;
      }
      const fn = v.function ? ` [${v.function}]` : '';
      return `${v.type} ${v.file}${fn} value=${v.value} limit=${v.limit}`;
    })
  };

  return result;
}

function main() {
  const args = parseArgs(process.argv);
  try {
    const result = runCleanCodeGate(process.argv);
    emitGateResult(result, { format: args.output });
    process.exit(result.exit_code);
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
