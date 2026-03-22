'use strict';

const path = require('path');
const { readFile, collectFiles, toRelPath } = require('./shared/file-utils.js');

const DEFAULT_THRESHOLD = 6;

const SKIP_PREFIXES = ['//', '#', '/*', '*', 'import ', 'from ', 'package ', 'using ', '@'];

function isSkippable(line) {
  const t = line.trim();
  if (!t) return true;
  return SKIP_PREFIXES.some(p => t.startsWith(p));
}

function normalizeLine(line) {
  return line
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/['"]/g, '"')
    .replace(/\b\d+\b/g, 'N')
    .replace(/\b(?:var|let|const)\b/, 'decl')
    .toLowerCase();
}

function extractBlocks(filePath, content, threshold) {
  const relPath = toRelPath(filePath);
  const rawLines = content.split('\n');
  const codeLines = [];

  for (let i = 0; i < rawLines.length; i++) {
    if (!isSkippable(rawLines[i])) {
      codeLines.push({
        num: i + 1,
        raw: rawLines[i].trim(),
        norm: normalizeLine(rawLines[i])
      });
    }
  }

  const blocks = [];
  for (let i = 0; i <= codeLines.length - threshold; i++) {
    const slice = codeLines.slice(i, i + threshold);
    blocks.push({
      file: relPath,
      startLine: slice[0].num,
      endLine: slice[slice.length - 1].num,
      fingerprint: slice.map(l => l.norm).join('\n'),
      preview: slice.slice(0, 3).map(l => l.raw)
    });
  }
  return blocks;
}

function groupByFingerprint(allBlocks) {
  const map = new Map();
  for (const block of allBlocks) {
    if (!map.has(block.fingerprint)) map.set(block.fingerprint, []);
    map.get(block.fingerprint).push(block);
  }
  return map;
}

function deduplicateLocations(matches) {
  const seen = new Set();
  const unique = [];
  for (const m of matches) {
    const key = `${m.file}:${m.startLine}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push({ file: m.file, startLine: m.startLine, endLine: m.endLine });
    }
  }
  return unique;
}

function isSignificantDuplicate(locations, threshold) {
  if (locations.length < 2) return false;
  const distinctFiles = new Set(locations.map(l => l.file));
  if (distinctFiles.size > 1) return true;
  // Same file: only flag if blocks are far enough apart (not just sliding window overlap)
  return locations[1].startLine - locations[0].endLine > threshold;
}

function findDuplicateCode(targetPath, opts = {}) {
  const threshold = Math.max(4, opts.threshold || DEFAULT_THRESHOLD);
  const files = collectFiles(targetPath);
  if (files.length === 0) {
    return { error: 'CA-NO-FILES', target: targetPath };
  }

  let totalLines = 0;
  const allBlocks = [];

  for (const filePath of files) {
    const content = readFile(filePath);
    if (content === null) continue;
    totalLines += content.split('\n').length;
    allBlocks.push(...extractBlocks(filePath, content, threshold));
  }

  const byFingerprint = groupByFingerprint(allBlocks);
  const duplicates = [];
  let duplicateLines = 0;

  for (const [, matches] of byFingerprint) {
    if (matches.length < 2) continue;
    const locations = deduplicateLocations(matches);
    if (!isSignificantDuplicate(locations, threshold)) continue;

    const distinctFiles = new Set(locations.map(l => l.file));
    duplicates.push({
      type: distinctFiles.size > 1 ? 'CROSS_FILE' : 'SAME_FILE',
      block_lines: threshold,
      preview: matches[0].preview,
      locations
    });
    duplicateLines += threshold * (locations.length - 1);
  }

  const duplicationPercent = totalLines > 0
    ? Math.round((duplicateLines / totalLines) * 10000) / 100
    : 0;

  const summary = {
    files_scanned: files.length,
    total_lines: totalLines,
    duplicate_groups: duplicates.length,
    duplicate_lines: duplicateLines,
    duplication_percent: duplicationPercent
  };

  const recommendation =
    duplicationPercent > 10 ? 'REFACTOR_REQUIRED' :
    duplicationPercent > 5  ? 'REVIEW_SUGGESTED' : 'HEALTHY';

  return {
    tool: 'findDuplicateCode',
    target: targetPath,
    generated_at: new Date().toISOString(),
    threshold,
    duplicates,
    summary,
    recommendation
  };
}

module.exports = { findDuplicateCode };
