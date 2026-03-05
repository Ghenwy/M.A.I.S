#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * audit-templates - MAIS+ Framework Brand Compliance Auditor
 * Scans template files for brand violations
 * @usage node audit-templates.js [--targets path] [--output path]
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { readJson, writeJson, ensureDir } = require('../shared/file-utils');

const ROOT = path.resolve(__dirname, '../../../../');
const TOKENS_PATH = path.join(ROOT, '.claude/core/brandBook/tokens.json');
const DEFAULT_REPORTS_DIR = path.join(ROOT, '.claude/Framework/reports/brand-compliance');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 * @returns {{targets: string, output: string}}
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    targets: path.join(ROOT, '.claude/templates'),
    output: DEFAULT_REPORTS_DIR
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--targets' && args[i + 1]) opts.targets = path.resolve(args[++i]);
    if (args[i] === '--output' && args[i + 1]) opts.output = path.resolve(args[++i]);
  }
  return opts;
}

/**
 * @owner mais_tech_one
 * Get all approved color hex values from tokens
 * @param {Object} tokens
 * @returns {Set<string>} Set of lowercase hex values
 */
function getApprovedColors(tokens) {
  const approved = new Set();
  const addHex = (val) => { if (typeof val === 'string' && val.startsWith('#')) approved.add(val.toLowerCase()); };

  Object.values(tokens.product_ui.colors).forEach(addHex);
  Object.values(tokens.marketing.scales.primary).forEach(addHex);
  Object.values(tokens.marketing.scales.secondary).forEach(addHex);
  Object.values(tokens.marketing.scales.neutral).forEach(addHex);
  Object.values(tokens.marketing.semantic).forEach(addHex);
  Object.values(tokens.marketing.modes.light).forEach(addHex);
  Object.values(tokens.marketing.modes.dark).forEach(addHex);

  return approved;
}

/**
 * @owner mais_tech_one
 * Recursively find files matching extensions
 * @param {string} dir - Directory to scan
 * @param {string[]} exts - File extensions to include
 * @returns {string[]} Array of file paths
 */
function findFiles(dir, exts) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(full, exts));
    } else if (exts.some(ext => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

/**
 * @owner mais_tech_one
 * Audit a single file for brand violations
 * @param {string} filePath - Path to file
 * @param {Set<string>} approvedColors - Set of approved hex values
 * @returns {Object[]} Array of violations
 */
function auditFile(filePath, approvedColors) {
  const violations = [];
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (e) {
    return violations;
  }

  const lines = content.split('\n');
  const relPath = path.relative(ROOT, filePath);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    // COLOR-01: Hex color not in approved tokens
    const hexMatches = line.match(/#([0-9A-Fa-f]{6})\b/g) || [];
    for (const hex of hexMatches) {
      if (!approvedColors.has(hex.toLowerCase())) {
        violations.push({
          file: relPath, line: lineNum, rule: 'COLOR-01', severity: 'P2',
          found: hex, suggestion: `Use a token from tokens.json instead of hardcoded ${hex}`
        });
      }
    }

    // FONT-01: Forbidden font families
    const forbiddenFonts = ['Inter', 'Roboto', 'Arial'];
    for (const font of forbiddenFonts) {
      if (line.includes(font)) {
        violations.push({
          file: relPath, line: lineNum, rule: 'FONT-01', severity: 'P0',
          found: font, suggestion: `Replace ${font} with an approved MAIS+ font: Clash Display, Satoshi, Cormorant Garamond, or DM Sans`
        });
      }
    }

    // FONT-02: No approved font referenced in font-family declarations
    if (line.includes('font-family') && !/(Clash Display|Satoshi|Cormorant Garamond|DM Sans|--mais-font)/.test(line)) {
      violations.push({
        file: relPath, line: lineNum, rule: 'FONT-02', severity: 'P1',
        found: line.trim().substring(0, 80), suggestion: 'Use --mais-font-display, --mais-font-body, --mais-font-editorial, or --mais-font-utility'
      });
    }

    // STYLE-01: Inline style with hardcoded color (not using var())
    if (line.includes('style=') && line.includes('color:') && !line.includes('var(--')) {
      const hasHex = /#[0-9A-Fa-f]{3,6}/.test(line);
      if (hasHex) {
        violations.push({
          file: relPath, line: lineNum, rule: 'STYLE-01', severity: 'P2',
          found: line.trim().substring(0, 80), suggestion: 'Use CSS variables: var(--mais-*) instead of hardcoded colors'
        });
      }
    }
  });

  return violations;
}

/**
 * @owner mais_tech_one
 * Build severity summary from violations
 * @param {string[]} allFiles
 * @param {Object[]} violations
 * @returns {{total: number, violations: number, P0: number, P1: number, P2: number}}
 */
function buildSummary(allFiles, violations) {
  return {
    total: allFiles.length,
    violations: violations.length,
    P0: violations.filter(v => v.severity === 'P0').length,
    P1: violations.filter(v => v.severity === 'P1').length,
    P2: violations.filter(v => v.severity === 'P2').length
  };
}

/**
 * @owner mais_tech_one
 * Main audit pipeline
 */
function main() {
  const opts = parseArgs();
  console.log(`[INFO] audit-templates.js`);
  console.log(`[INFO] Targets: ${opts.targets}`);

  const tokens = readJson(TOKENS_PATH);
  if (!tokens) {
    console.error(`[FAIL] tokens.json not found at ${TOKENS_PATH}`);
    process.exit(1);
  }

  const approvedColors = getApprovedColors(tokens);
  console.log(`[INFO] Loaded ${approvedColors.size} approved colors from tokens.json`);

  const exts = ['.html', '.css', '.svg', '.md'];
  const files = findFiles(opts.targets, exts);
  console.log(`[INFO] Scanning ${files.length} files in ${opts.targets}`);

  const allViolations = [];
  for (const file of files) {
    const fileViolations = auditFile(file, approvedColors);
    allViolations.push(...fileViolations);
  }

  const summary = buildSummary(files, allViolations);
  const report = {
    meta: {
      generated: new Date().toISOString(),
      targets: opts.targets,
      tokensVersion: tokens.meta.version
    },
    summary,
    violations: allViolations
  };

  ensureDir(opts.output);
  const date = new Date().toISOString().split('T')[0];
  const outPath = path.join(opts.output, `template-audit-${date}.json`);
  writeJson(outPath, report);

  console.log(`[OK] Report -> ${outPath}`);
  console.log(`[SUMMARY] Files: ${summary.total} | Violations: ${summary.violations} | P0: ${summary.P0} | P1: ${summary.P1} | P2: ${summary.P2}`);

  if (summary.P0 > 0) {
    console.warn(`[WARN] ${summary.P0} P0 violations found (FONT-01 -- forbidden fonts). Review immediately.`);
  }
}

main();
