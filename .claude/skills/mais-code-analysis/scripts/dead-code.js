'use strict';

const path = require('path');
const { readFile, detectLanguage, getLineNumber, collectFiles, toRelPath } = require('./shared/file-utils.js');

// Export patterns per language: capture group 1 = exported name
function getExportPatterns(lang) {
  const patterns = {
    typescript: [
      /export\s+(?:default\s+)?(?:function|class|const|let|var|type|interface|enum)\s+(\w+)/g,
      /export\s*\{[^}]*\b(\w+)\b[^}]*\}/g
    ],
    javascript: [
      /export\s+(?:default\s+)?(?:function|class|const|let|var)\s+(\w+)/g,
      /module\.exports(?:\.\w+)?\s*=\s*(?:function\s+)?(\w+)/g,
      /exports\.(\w+)\s*=/g
    ],
    python: [/^def\s+(\w+)\s*\(/gm, /^class\s+(\w+)/gm],
    java: [
      /public\s+(?:static\s+)?(?:class|interface|enum)\s+(\w+)/g,
      /public\s+(?:static\s+)?(?:\w+\s+)+(\w+)\s*\(/g
    ],
    go: [/^func\s+([A-Z]\w*)\s*\(/gm]  // Go: exported = capitalised
  };
  return patterns[lang] || patterns.javascript;
}

function isEntryFile(filePath) {
  const base = path.basename(filePath, path.extname(filePath)).toLowerCase();
  return ['main', 'index', 'app', 'server', '__init__', 'setup', 'entry'].includes(base);
}

function detectUnreachableBlocks(content, filePath) {
  const results = [];
  const lines = content.split('\n');
  let inBlock = false;
  let hasTerminated = false;
  let braceDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^\s*(function\s+\w+|(?:public|private|protected)\s+\w.*\{$|def\s+\w+|func\s+\w+)/.test(line)) {
      inBlock = true;
      hasTerminated = false;
      braceDepth = 0;
    }

    if (inBlock) {
      braceDepth += (line.match(/\{/g) || []).length;
      braceDepth -= (line.match(/\}/g) || []).length;

      if (/^\s*(return|throw|panic|raise)\b/.test(trimmed)) {
        hasTerminated = true;
      } else if (hasTerminated && trimmed && !/^\s*[})\]\/]|^\s*\/[/*]|^\s*#/.test(trimmed) && braceDepth > 0) {
        results.push({
          file: toRelPath(filePath),
          line: i + 1,
          type: 'UNREACHABLE',
          snippet: trimmed.substring(0, 70)
        });
        hasTerminated = false; // reset: don't cascade-flag entire block
      }

      if (braceDepth <= 0 && inBlock) {
        inBlock = false;
        hasTerminated = false;
      }
    }
  }
  return results;
}

function buildTokenFrequency(files) {
  const freq = new Map();
  for (const filePath of files) {
    const content = readFile(filePath);
    if (content === null) continue;
    for (const m of content.matchAll(/\b([a-zA-Z_$][\w$]{1,})\b/g)) {
      freq.set(m[1], (freq.get(m[1]) || 0) + 1);
    }
  }
  return freq;
}

function scanPatternsIntoMap(content, lang, filePath, exports) {
  for (const pattern of getExportPatterns(lang)) {
    const rx = new RegExp(pattern.source, pattern.flags);
    for (const m of content.matchAll(rx)) {
      const name = m[1];
      if (name && !exports.has(name)) {
        exports.set(name, { file: toRelPath(filePath), line: getLineNumber(content, m.index), lang });
      }
    }
  }
}

function collectExports(files) {
  const exports = new Map();
  for (const filePath of files) {
    const content = readFile(filePath);
    if (content === null) continue;
    scanPatternsIntoMap(content, detectLanguage(filePath), filePath, exports);
  }
  return exports;
}

function findDeadCode(targetPath) {
  const files = collectFiles(targetPath);
  if (files.length === 0) {
    return { error: 'CA-NO-FILES', target: targetPath };
  }

  const exports = collectExports(files);
  const tokenFreq = buildTokenFrequency(files);
  const unreachable = [];

  for (const filePath of files) {
    const content = readFile(filePath);
    if (content === null) continue;
    unreachable.push(...detectUnreachableBlocks(content, filePath));
  }

  // Exports whose name token appears only once total => not referenced anywhere else
  const unused = [];
  for (const [name, info] of exports) {
    if (isEntryFile(info.file) || name === 'default') continue;
    if ((tokenFreq.get(name) || 0) <= 1) {
      unused.push({ name, ...info });
    }
  }

  const summary = {
    files_scanned: files.length,
    unused_exports: unused.length,
    unreachable_blocks: unreachable.length,
    total: unused.length + unreachable.length
  };

  const recommendation =
    summary.total > 20 ? 'CLEANUP_REQUIRED' :
    summary.total > 5  ? 'REVIEW_SUGGESTED' : 'HEALTHY';

  return {
    tool: 'findDeadCode',
    target: targetPath,
    generated_at: new Date().toISOString(),
    unused,
    unreachable,
    summary,
    recommendation
  };
}

module.exports = { findDeadCode };
