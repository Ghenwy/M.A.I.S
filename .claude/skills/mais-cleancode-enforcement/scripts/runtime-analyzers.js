'use strict';

const path = require('path');

const JS_TS_EXTENSIONS = new Set([
  '.js', '.jsx', '.cjs', '.mjs',
  '.ts', '.tsx', '.cts', '.mts'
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
    const result = analyzeJsTsFile(file, primaryProfile, gates, toProjectPath);
    findings.push(...result.findings);
    metrics.function_count += result.metrics.function_count;
    metrics.approx_any_count += result.metrics.approx_any_count;
    metrics.ts_ignore_count += result.metrics.ts_ignore_count;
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
  const fs = require('fs');
  const content = fs.readFileSync(filePath, 'utf8');
  const relPath = toProjectPath(filePath);
  const findings = [];
  const functions = extractFunctions(content);
  const isTypeScript = primaryProfile === 'typescript' || /\.(ts|tsx|mts|cts)$/.test(filePath);

  addModuleFindings(content, relPath, gates, findings);
  addFunctionFindings(functions, relPath, gates, findings);

  const tsMetrics = isTypeScript
    ? analyzeTypeScriptPatterns(content, relPath, gates)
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

function addModuleFindings(content, relPath, gates, findings) {
  const nonBlankModuleLines = countNonBlankLines(content);
  if (nonBlankModuleLines > (gates.module_size_limit || 650)) {
    findings.push(createFinding(
      'medium',
      'GEN-SIZE-001',
      relPath,
      `Module exceeds ${gates.module_size_limit} non-blank lines.`,
      `${nonBlankModuleLines}`
    ));
  }

  const moduleNesting = estimateMaxNesting(content);
  if (moduleNesting > (gates.nesting_depth_limit || 5)) {
    findings.push(createFinding(
      'high',
      'GEN-COMPLEXITY-001',
      relPath,
      `Module nesting depth exceeds ${gates.nesting_depth_limit}.`,
      `${moduleNesting}`
    ));
  }

  const silentCatchCount = countRegex(content, /catch\s*\([^)]*\)\s*\{\s*\}/g);
  if (silentCatchCount > 0) {
    findings.push(createFinding(
      'medium',
      'GEN-ERRORS-001',
      relPath,
      'Silent catch detected.',
      `${silentCatchCount}`
    ));
  }
}

function addFunctionFindings(functions, relPath, gates, findings) {
  for (const fn of functions) {
    const fnBody = fn.body.join('\n');
    const fnLines = countNonBlankLines(fnBody);
    const fnCcn = estimateCCN(fnBody);
    const fnNesting = estimateMaxNesting(fnBody);

    if (fnLines > (gates.function_size_limit || 125)) {
      findings.push(createFinding(
        'high',
        'GEN-COMPLEXITY-001',
        relPath,
        `Function ${fn.name} exceeds ${gates.function_size_limit} non-blank lines.`,
        `${fnLines}`
      ));
    }

    if (fnCcn > (gates.complexity_limit || 15)) {
      findings.push(createFinding(
        'high',
        'GEN-COMPLEXITY-001',
        relPath,
        `Function ${fn.name} exceeds CCN ${gates.complexity_limit}.`,
        `${fnCcn}`
      ));
    }

    if (fnNesting > (gates.nesting_depth_limit || 5)) {
      findings.push(createFinding(
        'high',
        'GEN-COMPLEXITY-001',
        relPath,
        `Function ${fn.name} exceeds nesting depth ${gates.nesting_depth_limit}.`,
        `${fnNesting}`
      ));
    }
  }
}

function analyzeTypeScriptPatterns(content, relPath, gates) {
  const findings = [];
  const explicitAnyPatterns = [
    /:\s*any\b/g,
    /<\s*any\s*>/g,
    /\bas\s+any\b/g,
    /\bas\s+unknown\s+as\b/g,
    /\bArray<\s*any\s*>/g,
    /\bPromise<\s*any\s*>/g,
    /\bany\[\]/g
  ];

  let anyCount = 0;
  for (const pattern of explicitAnyPatterns) {
    anyCount += countRegex(content, pattern);
  }

  const typedSiteCount =
    countRegex(content, /:\s*[A-Za-z_{[]/g) +
    countRegex(content, /\bas\s+[A-Za-z_]/g) +
    countRegex(content, /\bsatisfies\s+[A-Za-z_]/g);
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

  const tsIgnoreCount = countRegex(content, /@ts-ignore|@ts-expect-error/g);
  if (tsIgnoreCount > (gates.ts_ignore_count_max || 12)) {
    findings.push(createFinding(
      'high',
      'TS-TSIGNORE-001',
      relPath,
      `ts-ignore count exceeds ${gates.ts_ignore_count_max}.`,
      `${tsIgnoreCount}`
    ));
  }

  const unsafeCastCount =
    countRegex(content, /\bas\s+any\b/g) +
    countRegex(content, /\bas\s+unknown\s+as\b/g);
  if (unsafeCastCount > 0) {
    findings.push(createFinding(
      'high',
      'TS-UNSAFE-001',
      relPath,
      'Unsafe type assertions detected.',
      `${unsafeCastCount}`
    ));
  }

  const domSinkCount = countRegex(content, /innerHTML\s*=/g);
  if (domSinkCount > 0) {
    findings.push(createFinding(
      'critical',
      'TS-DOMXSS-001',
      relPath,
      'Unsafe DOM sink detected: innerHTML.',
      `${domSinkCount}`
    ));
  }

  return {
    findings,
    approx_any_count: anyCount,
    ts_ignore_count: tsIgnoreCount
  };
}

function extractFunctions(content) {
  const lines = content.split('\n');
  const patterns = [
    /^\s*function\s+([A-Za-z0-9_$]+)/,
    /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)/,
    /^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?function/,
    /^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/,
    /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/
  ];

  const functions = [];
  let current = null;
  let braceDepth = 0;

  for (const line of lines) {
    if (!current) {
      const name = matchFunctionName(line, patterns);
      if (name) {
        current = { name, body: [line] };
        braceDepth = 0;
      }
    } else {
      current.body.push(line);
    }

    if (!current) {
      continue;
    }

    const stripped = stripLiterals(line);
    for (const char of stripped) {
      if (char === '{') braceDepth += 1;
      if (char === '}') braceDepth -= 1;
    }

    if (braceDepth <= 0 && current.body.length > 1) {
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
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

function stripLiterals(line) {
  let out = '';
  let quote = null;

  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    const next = line[index + 1];

    if (!quote && char === '/' && next === '/') {
      break;
    }

    if (!quote && (char === '"' || char === '\'' || char === '`')) {
      quote = char;
      out += char;
      continue;
    }

    if (quote) {
      if (char === '\\') {
        index += 1;
        out += 'XX';
        continue;
      }
      if (char === quote) {
        quote = null;
        out += char;
        continue;
      }
      out += 'X';
      continue;
    }

    out += char;
  }

  return out;
}

function countNonBlankLines(content) {
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .length;
}

function estimateCCN(content) {
  const branchKeywords = countRegex(content, /\b(if|for|while|case|catch|switch)\b/g);
  const logicalOps = countRegex(content, /&&|\|\||\?\?/g);
  return 1 + branchKeywords + logicalOps;
}

function estimateMaxNesting(content) {
  let current = 0;
  let max = 0;

  for (const line of content.split('\n')) {
    const stripped = stripLiterals(line);
    for (const char of stripped) {
      if (char === '{') {
        current += 1;
        if (current > max) max = current;
      } else if (char === '}') {
        current = Math.max(0, current - 1);
      }
    }
  }

  return max;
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
