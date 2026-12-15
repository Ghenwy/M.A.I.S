'use strict';

const fs = require('fs');
const path = require('path');

const JS_TS_EXTENSIONS = new Set([
  '.js', '.jsx', '.cjs', '.mjs',
  '.ts', '.tsx', '.cts', '.mts'
]);

const FUNCTION_KEYWORD_EXCLUSIONS = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'return', 'new',
  'throw', 'typeof', 'instanceof', 'delete', 'void', 'await',
  'yield', 'else', 'do', 'try', 'finally', 'import', 'export',
  'class', 'extends', 'super', 'const', 'let', 'var'
]);

function analyzeFiles(files, primaryProfile, gates, toProjectPath) {
  const unsupportedFiles = [];
  const supportedFiles = [];

  for (const file of files) {
    if (JS_TS_EXTENSIONS.has(path.extname(file))) {
      supportedFiles.push(file);
    } else {
      unsupportedFiles.push(file);
    }
  }

  const findings = [];
  const metrics = {
    files_total: files.length,
    files_supported: supportedFiles.length,
    files_unsupported: unsupportedFiles.length,
    function_count: 0,
    approx_any_count: 0,
    ts_ignore_count: 0
  };

  for (const file of supportedFiles) {
    try {
      const result = analyzeJsTsFile(file, primaryProfile, gates, toProjectPath);
      findings.push(...result.findings);
      metrics.function_count += result.metrics.function_count;
      metrics.approx_any_count += result.metrics.approx_any_count;
      metrics.ts_ignore_count += result.metrics.ts_ignore_count;
    } catch (err) {
      findings.push(createFinding(
        'medium',
        'CCE-READ-ERROR',
        toProjectPath(file),
        `Failed to analyze file: ${err && err.message ? err.message : String(err)}`,
        'error'
      ));
    }
  }

  for (const file of unsupportedFiles) {
    findings.push({
      severity: 'high',
      rule_id: 'CCE-UNSUPPORTED-FAMILY',
      file: toProjectPath(file),
      message: `File type ${path.extname(file)} is outside current runtime enforcement coverage.`,
      evidence: path.extname(file)
    });
  }

  return { findings, metrics };
}

function analyzeJsTsFile(filePath, primaryProfile, gates, toProjectPath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const relPath = toProjectPath(filePath);
  const findings = [];
  const stripped = stripCommentsAndStrings(content);
  const functions = extractFunctions(content, stripped);
  const isTypeScript = primaryProfile === 'typescript' || /\.(ts|tsx|mts|cts)$/.test(filePath);

  addModuleFindings(content, stripped, relPath, gates, findings);
  addFunctionFindings(functions, relPath, gates, findings);
  const domSinkRuleId = isTypeScript ? 'TS-DOMXSS-001' : 'JS-DOMXSS-001';
  addDomSinkFindings(stripped, relPath, domSinkRuleId, findings);

  const tsMetrics = isTypeScript
    ? analyzeTypeScriptPatterns(content, stripped, relPath, gates)
    : { findings: [], approx_any_count: 0, ts_ignore_count: 0 };
  findings.push(...tsMetrics.findings);

  return {
    findings,
    metrics: {
      function_count: functions.length,
      approx_any_count: tsMetrics.approx_any_count,
      ts_ignore_count: tsMetrics.ts_ignore_count
    }
  };
}

// innerHTML is a rule of security.md for every JS/TS file, not only TypeScript.
function addDomSinkFindings(stripped, relPath, ruleId, findings) {
  const domSinkCount = countRegex(stripped, /innerHTML\s*=/g);
  if (domSinkCount === 0) return;
  findings.push(createFinding(
    'critical',
    ruleId,
    relPath,
    'Unsafe DOM sink detected: innerHTML.',
    `${domSinkCount}`
  ));
}

function addModuleFindings(content, stripped, relPath, gates, findings) {
  const nonBlankModuleLines = countNonBlankLines(content);
  if (nonBlankModuleLines > (gates.module_size_limit || 650)) {
    findings.push(createFinding(
      'medium',
      'GEN-SIZE-001',
      relPath,
      `Module exceeds ${gates.module_size_limit || 650} non-blank lines.`,
      `${nonBlankModuleLines}`
    ));
  }

  const moduleNesting = estimateMaxNesting(stripped);
  if (moduleNesting > (gates.nesting_depth_limit || 5)) {
    findings.push(createFinding(
      'high',
      'GEN-NESTING-001',
      relPath,
      `Module nesting depth exceeds ${gates.nesting_depth_limit || 5}.`,
      `${moduleNesting}`
    ));
  }

  const silentCatchCount = countRegex(stripped, /catch\s*\([^)]*\)\s*\{\s*\}/g);
  if (silentCatchCount > 0) {
    findings.push(createFinding(
      'medium',
      'GEN-ERRORS-001',
      relPath,
      'Silent catch detected.',
      `${silentCatchCount}`
    ));
  }

  const exportCount = countRegex(stripped, /\bexport\b/g);
  if (exportCount > (gates.max_exports_per_module || 15)) {
    findings.push(createFinding(
      'medium',
      'GEN-EXPORTS-001',
      relPath,
      `Module exceeds ${gates.max_exports_per_module || 15} exports.`,
      `${exportCount}`
    ));
  }
}

function checkGate(value, limit, severity, ruleId, relPath, message, findings) {
  if (value > limit) {
    findings.push(createFinding(severity, ruleId, relPath, message, `${value}`));
  }
}

function addFunctionFindings(functions, relPath, gates, findings) {
  for (const fn of functions) {
    const fnBody = fn.body.join('\n');
    const fnStripped = fn.bodyStripped.join('\n');
    const fnLines = countNonBlankLines(fnBody);
    const fnCcn = estimateCCN(fnStripped);
    const fnNesting = estimateMaxNesting(fnStripped);
    const stmtCount = countStatements(fnStripped);
    const sizeLimit = gates.function_size_limit || 125;
    const ccnLimit = gates.complexity_limit || 15;
    const nestLimit = gates.nesting_depth_limit || 5;
    const paramLimit = gates.max_params_per_fn || 5;
    const stmtLimit = gates.max_statements_per_fn || 50;

    checkGate(fnLines, sizeLimit, 'high', 'GEN-FUNC-SIZE-001', relPath,
      `Function ${fn.name} exceeds ${sizeLimit} non-blank lines.`, findings);
    checkGate(fnCcn, ccnLimit, 'high', 'GEN-CCN-001', relPath,
      `Function ${fn.name} exceeds CCN ${ccnLimit}.`, findings);
    checkGate(fnNesting, nestLimit, 'high', 'GEN-NESTING-001', relPath,
      `Function ${fn.name} exceeds nesting depth ${nestLimit}.`, findings);
    checkGate(fn.paramCount, paramLimit, 'medium', 'GEN-PARAMS-001', relPath,
      `Function ${fn.name} exceeds ${paramLimit} parameters.`, findings);
    checkGate(stmtCount, stmtLimit, 'medium', 'GEN-STATEMENTS-001', relPath,
      `Function ${fn.name} exceeds ${stmtLimit} statements.`, findings);
  }
}

function analyzeTypeScriptPatterns(content, stripped, relPath, gates) {
  const findings = [];

  let anyCount = 0;
  let unsafeCastCount = 0;
  const anyRx = /\bas\s+any\b|\bas\s+unknown\s+as\b|:\s*any\b|<\s*any\s*>|\bArray<\s*any\s*>|\bPromise<\s*any\s*>|\bany\[\]/g;
  for (const m of stripped.matchAll(anyRx)) {
    anyCount++;
    if (m[0].startsWith('as ')) unsafeCastCount++;
  }

  const typedSiteCount =
    countRegex(stripped, /:\s*[A-Za-z_{[]/g) +
    countRegex(stripped, /\bas\s+[A-Za-z_]/g) +
    countRegex(stripped, /\bsatisfies\s+[A-Za-z_]/g);
  const approxRatio = anyCount / Math.max(typedSiteCount, anyCount, 1);
  if (approxRatio > (gates.any_usage_ratio_max || 0.15)) {
    findings.push(createFinding(
      'high',
      'TS-ANY-001',
      relPath,
      `Approx any usage ratio exceeds ${(gates.any_usage_ratio_max || 0.15) * 100}%.`,
      approxRatio.toFixed(3)
    ));
  }

  // ts-ignore runs on raw content — it IS a comment directive
  const tsIgnoreCount = countRegex(content, /@ts-ignore|@ts-expect-error/g);
  if (tsIgnoreCount > (gates.ts_ignore_count_max || 12)) {
    findings.push(createFinding(
      'high',
      'TS-TSIGNORE-001',
      relPath,
      `ts-ignore count exceeds ${gates.ts_ignore_count_max || 12}.`,
      `${tsIgnoreCount}`
    ));
  }

  if (unsafeCastCount > 0) {
    findings.push(createFinding(
      'high',
      'TS-UNSAFE-001',
      relPath,
      'Unsafe type assertions detected.',
      `${unsafeCastCount}`
    ));
  }

  return {
    findings,
    approx_any_count: anyCount,
    ts_ignore_count: tsIgnoreCount
  };
}

function extractFunctions(content, stripped) {
  const rawLines = content.split('\n');
  const strippedLines = stripped.split('\n');
  const patterns = [
    /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/,
    /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?function/,
    /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/,
    /^\s*(?:export\s+default\s+)?function\s+([A-Za-z0-9_$]+)/,
    /^\s*(?:static\s+)?(?:async\s+)?([A-Za-z0-9_$]+)\s*\(/,
    /^\s*(?:get|set)\s+([A-Za-z0-9_$]+)\s*\(/
  ];

  const functions = [];
  let current = null;
  let braceDepth = 0;
  let parenDepth = 0;
  let waitingForBody = false;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const sLine = strippedLines[i] || '';

    if (!current) {
      const name = matchFunctionName(sLine, patterns);
      if (name) {
        current = { name, body: [rawLine], bodyStripped: [sLine], paramCount: estimateParamCount(rawLine) };
        braceDepth = 0;
        parenDepth = 0;
        waitingForBody = true;
      }
    } else {
      current.body.push(rawLine);
      current.bodyStripped.push(sLine);
    }

    if (!current) continue;

    const delta = countBracesInLine(sLine);

    if (waitingForBody) {
      for (const char of sLine) {
        if (char === '(') parenDepth += 1;
        if (char === ')') parenDepth -= 1;
      }
      if (parenDepth <= 0) waitingForBody = false;
      braceDepth += delta.open - delta.close;
    } else {
      braceDepth += delta.open - delta.close;
    }

    if (!waitingForBody && braceDepth <= 0 && current.body.length > 1) {
      functions.push(current);
      current = null;
      braceDepth = 0;
    }
  }

  return functions;
}

function matchFunctionName(line, patterns) {
  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match && match[1] && !FUNCTION_KEYWORD_EXCLUSIONS.has(match[1])) {
      return match[1];
    }
  }
  return null;
}

function estimateParamCount(declarationLine) {
  const parenStart = declarationLine.indexOf('(');
  if (parenStart === -1) return 0;
  let depth = 0;
  let commas = 0;
  let hasContent = false;
  for (let i = parenStart + 1; i < declarationLine.length; i++) {
    const ch = declarationLine[i];
    if (ch === '(' || ch === '{' || ch === '[') { depth += 1; continue; }
    if (ch === ')' || ch === '}' || ch === ']') {
      if (depth > 0) { depth -= 1; continue; }
      break;
    }
    if (ch === ',' && depth === 0) { commas += 1; continue; }
    if (ch !== ' ' && ch !== '\t' && ch !== '\n') hasContent = true;
  }
  return hasContent ? commas + 1 : 0;
}

function countBracesInLine(stripped) {
  let open = 0;
  let close = 0;
  for (const char of stripped) {
    if (char === '{') open += 1;
    if (char === '}') close += 1;
  }
  return { open, close };
}

// --- Strip Literals Engine (Phase 1) ---

function createInitialStripState() {
  return { inBlockComment: false, inTemplateLiteral: false, templateBraceDepth: 0 };
}

function processBlockCommentChar(ch, next, state) {
  if (ch === '*' && next === '/') {
    state.inBlockComment = false;
    return { out: '  ', skip: 1 };
  }
  return { out: ' ', skip: 0 };
}

function processTemplateLiteralChar(ch, next, state) {
  if (ch === '\\') return { out: 'XX', skip: 1 };
  if (ch === '$' && next === '{') {
    state.templateBraceDepth += 1;
    return { out: '${', skip: 1 };
  }
  if (state.templateBraceDepth > 0) {
    if (ch === '{') state.templateBraceDepth += 1;
    if (ch === '}') {
      state.templateBraceDepth -= 1;
      if (state.templateBraceDepth === 0) return { out: ch, skip: 0 };
    }
    return { out: ch, skip: 0 };
  }
  if (ch === '`') {
    state.inTemplateLiteral = false;
    return { out: ch, skip: 0 };
  }
  return { out: 'X', skip: 0 };
}

function processNormalChar(line, i, ch, next, out, state) {
  if (ch === '/' && next === '/') return { out: '', skip: 0, stop: true };
  if (ch === '/' && next === '*') {
    state.inBlockComment = true;
    return { out: '  ', skip: 1 };
  }
  if (ch === '`') {
    state.inTemplateLiteral = true;
    return { out: ch, skip: 0 };
  }
  if (ch === '"' || ch === '\'') return processStringChar(line, i, ch, out);
  if (ch === '/' && isRegexContext(out)) return processRegexChar(line, i);
  return { out: ch, skip: 0 };
}

function processStringChar(line, i, quote, out) {
  let result = quote;
  const end = skipStringLiteral(line, i, quote);
  const consumed = end - (out.length);
  for (let j = 0; j < consumed; j++) result += 'X';
  if (end < line.length && line[end] === quote) result += quote;
  return { out: result, skip: end - i };
}

function processRegexChar(line, startI) {
  let result = '/';
  let i = startI + 1;
  while (i < line.length && line[i] !== '/') {
    if (line[i] === '\\') { result += 'XX'; i += 2; continue; }
    result += 'X';
    i += 1;
  }
  if (i < line.length) result += '/';
  return { out: result, skip: i - startI };
}

function stripLiterals(line, state) {
  if (!state) return stripLiteralsSingleLine(line);

  let out = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    let result;

    if (state.inBlockComment) {
      result = processBlockCommentChar(ch, next, state);
    } else if (state.inTemplateLiteral) {
      result = processTemplateLiteralChar(ch, next, state);
    } else {
      result = processNormalChar(line, i, ch, next, out, state);
      if (result.stop) break;
    }

    out += result.out;
    i += result.skip || 0;
  }

  return { output: out, state };
}

function skipStringLiteral(line, startIndex, quote) {
  let i = startIndex + 1;
  while (i < line.length) {
    if (line[i] === '\\') { i += 2; continue; }
    if (line[i] === quote) return i;
    i += 1;
  }
  return i;
}

function isRegexContext(preceding) {
  const trimmed = preceding.trimEnd();
  if (trimmed.length === 0) return true;
  const last = trimmed[trimmed.length - 1];
  return '=({[,;!&|?:+->~%^'.includes(last);
}

function stripLiteralsSingleLine(line) {
  const state = createInitialStripState();
  const result = stripLiterals(line, state);
  return result.output;
}

function stripCommentsAndStrings(content) {
  const lines = content.split('\n');
  const state = createInitialStripState();
  const output = [];
  for (const line of lines) {
    const result = stripLiterals(line, state);
    output.push(result.output);
  }
  return output.join('\n');
}

// --- Metric Helpers ---

function countNonBlankLines(content) {
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .length;
}

function estimateCCN(stripped) {
  const branchKeywords = countRegex(stripped, /\b(if|for|while|case|catch|switch)\b/g);
  const logicalOps = countRegex(stripped, /&&|\|\||\?\?/g);
  const ternaryOps = countRegex(stripped, /(?<!\?)\?(?!\?|\.)/g);
  return 1 + branchKeywords + logicalOps + ternaryOps;
}

function estimateMaxNesting(stripped) {
  let current = 0;
  let max = 0;
  for (const line of stripped.split('\n')) {
    for (const ch of line) {
      if (ch === '{') { current += 1; if (current > max) max = current; }
      if (ch === '}') { current -= 1; if (current < 0) current = 0; }
    }
  }
  return max;
}

function countStatements(stripped) {
  return countRegex(stripped, /;/g);
}

function countRegex(content, pattern) {
  const matches = content.match(pattern);
  return matches ? matches.length : 0;
}

function createFinding(severity, ruleId, file, message, evidence) {
  return { severity, rule_id: ruleId, file, message, evidence };
}

module.exports = {
  analyzeFiles
};
