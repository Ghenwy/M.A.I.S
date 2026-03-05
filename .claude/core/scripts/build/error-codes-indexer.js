#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Error Codes Indexer
 * Scans .claude/rules/*.md for error codes and validates against canonical index.
 *
 * Sources:
 *   1. YAML frontmatter error_codes field (added by MR3)
 *   2. Inline regex scan for [A-Z]+-[A-Z0-9]+-[0-9]+ patterns
 *
 * Output: .claude/core/index/error-codes.json (updated generated_at)
 */

const path = require('path');
const fs = require('fs');
const { readFile, readJson, writeJson } = require('../shared/file-utils');

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const RULES_DIR = path.join(PROJECT_ROOT, '.claude', 'rules');
const OUTPUT_FILE = path.join(PROJECT_ROOT, '.claude', 'core', 'index', 'error-codes.json');

const CODE_PATTERN = /[A-Z]+-[A-Z0-9]+-\d{3}/g;

function printUsage() {
  console.log(`
MAIS+ Error Codes Indexer
Scans .claude/rules/*.md for error codes and validates against canonical index.

Usage:
  node .claude/core/scripts/build/error-codes-indexer.js [--output json|text] [--help]

Options:
  --output json|text   Output format (default: json)
  --help, -h           Show this help

Exit codes:
  0 = no duplicates found
  1 = duplicates detected (same code claimed by different source_file)
`);
}

function parseArgs(argv) {
  const args = { output: 'json', help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--output') args.output = argv[++i] || 'json';
    else if (arg === '--help' || arg === '-h') args.help = true;
  }
  return args;
}

/**
 * @owner mais_tech_one
 * Parse YAML frontmatter from markdown content.
 */
function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    const value = line.slice(colonIndex + 1).trim();

    if (value.startsWith('[') && value.endsWith(']')) {
      frontmatter[key] = value.slice(1, -1)
        .split(',')
        .map(s => s.trim().replace(/['"]/g, ''))
        .filter(Boolean);
    } else {
      frontmatter[key] = value;
    }
  }

  return frontmatter;
}

/**
 * @owner mais_tech_one
 * Scan a single rule file for error codes via frontmatter + inline regex.
 * Returns array of { code, source_file }.
 */
function extractCodesFromFile(filePath) {
  const relativePath = path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
  const content = readFile(filePath);
  const seen = new Set();
  const results = [];

  // Source 1: frontmatter error_codes field
  const fm = parseFrontmatter(content);
  const fmCodes = (fm && Array.isArray(fm.error_codes)) ? fm.error_codes : [];
  for (const code of fmCodes) {
    if (/^[A-Z]+-[A-Z0-9]+-\d{3}$/.test(code)) {
      results.push({ code, source_file: relativePath });
      seen.add(code);
    }
  }

  // Source 2: inline regex scan (skip frontmatter block)
  const bodyStart = content.indexOf('---', content.indexOf('---') + 3);
  const body = bodyStart > -1 ? content.slice(bodyStart + 3) : content;
  const inlineMatches = body.match(CODE_PATTERN) || [];

  for (const code of inlineMatches) {
    if (!seen.has(code)) {
      results.push({ code, source_file: relativePath });
      seen.add(code);
    }
  }

  return results;
}

/**
 * @owner mais_tech_one
 * Build a map of code -> { files_found: string[], count: number }.
 * Scan all rule files and aggregate findings.
 */
function buildIndex() {
  const ruleFiles = fs.readdirSync(RULES_DIR)
    .filter(f => f.endsWith('.md'))
    .map(f => path.join(RULES_DIR, f));

  const codeMap = {};

  for (const filePath of ruleFiles) {
    const entries = extractCodesFromFile(filePath);
    for (const entry of entries) {
      if (!codeMap[entry.code]) {
        codeMap[entry.code] = { files_found: [], count: 0 };
      }
      if (!codeMap[entry.code].files_found.includes(entry.source_file)) {
        codeMap[entry.code].files_found.push(entry.source_file);
      }
      codeMap[entry.code].count++;
    }
  }

  // Detect duplicates: code found in multiple files with different source_file claims
  const duplicates = [];
  for (const [code, info] of Object.entries(codeMap)) {
    if (info.files_found.length > 1) {
      duplicates.push({ code, files: info.files_found });
    }
  }

  return { codeMap, duplicates };
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  // Read existing canonical index
  const existingIndex = readJson(OUTPUT_FILE, { version: '1.0.0', generated_at: '', codes: {} });

  // Scan rule files
  const { codeMap, duplicates } = buildIndex();

  // Update generated_at timestamp
  existingIndex.generated_at = new Date().toISOString();

  // Write updated index
  writeJson(OUTPUT_FILE, existingIndex);

  // Report
  const totalCanonical = Object.keys(existingIndex.codes).length;
  const totalScanned = Object.keys(codeMap).length;

  if (args.output === 'text') {
    console.log('MAIS+ Error Codes Indexer');
    console.log('Canonical codes: ' + totalCanonical);
    console.log('Scanned codes:   ' + totalScanned);
    console.log('');

    console.log('Canonical index:');
    for (const [code, entry] of Object.entries(existingIndex.codes)) {
      const desc = entry.description ? ' - ' + entry.description : '';
      console.log('  ' + code + ' [' + entry.severity + '] ' + entry.source_file + desc);
    }

    console.log('');
    console.log('Scan results:');
    for (const [code, info] of Object.entries(codeMap)) {
      const inCanonical = existingIndex.codes[code] ? 'OK' : 'NEW';
      console.log('  ' + code + ' [' + inCanonical + '] found in: ' + info.files_found.join(', '));
    }

    if (duplicates.length > 0) {
      console.log('');
      console.log('WARN: Duplicates detected (' + duplicates.length + '):');
      for (const dup of duplicates) {
        console.log('  ' + dup.code + ' -> ' + dup.files.join(', '));
      }
    }

    console.log('');
    console.log('Output: ' + OUTPUT_FILE);
  } else {
    const report = {
      canonical_codes: totalCanonical,
      scanned_codes: totalScanned,
      duplicates_count: duplicates.length,
      duplicates,
      scan_map: codeMap,
      output_file: OUTPUT_FILE
    };
    console.log(JSON.stringify(report, null, 2));
  }

  if (duplicates.length > 0) {
    process.exit(1);
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { buildIndex, extractCodesFromFile, parseFrontmatter, main };
