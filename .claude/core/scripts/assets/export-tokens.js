#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * export-tokens - MAIS+ Framework Design System
 * Exports design tokens from tokens.json to CSS and Tailwind formats
 * @usage node export-tokens.js [--output path]
 */
'use strict';
const path = require('path');
const { readJson, writeFile, ensureDir } = require('../shared/file-utils');
const { generateCss } = require('./generators/css-generator');
const { generateTailwindV3 } = require('./generators/tailwind-generator');

const ROOT = path.resolve(__dirname, '../../../../');
const TOKENS_PATH = path.join(ROOT, '.claude/core/brandBook/tokens.json');
const EXPORTS_DIR = path.join(ROOT, '.claude/core/brandBook/exports');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 * @returns {Object} Parsed options
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = { output: EXPORTS_DIR };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output' && args[i + 1]) {
      opts.output = path.resolve(args[++i]);
    }
  }
  return opts;
}

/**
 * @owner mais_tech_one
 * Export CSS tokens
 * @param {Object} tokens - Tokens object
 * @param {string} outputDir - Output directory
 */
function exportCss(tokens, outputDir) {
  const css = generateCss(tokens);
  const outPath = path.join(outputDir, 'mais-tokens.css');
  writeFile(outPath, css);
  console.log(`[OK] CSS -> ${outPath}`);
}

/**
 * @owner mais_tech_one
 * Export Tailwind theme files
 * @param {Object} tokens - Tokens object
 * @param {string} outputDir - Output directory
 */
function exportTailwind(tokens, outputDir) {
  const { v3Config, v4Css } = generateTailwindV3(tokens);
  const v3Path = path.join(outputDir, 'mais-tailwind-theme.js');
  const v4Path = path.join(outputDir, 'mais-tailwind-v4.css');
  writeFile(v3Path, v3Config);
  console.log(`[OK] Tailwind v3 -> ${v3Path}`);
  writeFile(v4Path, v4Css);
  console.log(`[OK] Tailwind v4 -> ${v4Path}`);
}

/**
 * @owner mais_tech_one
 * Main export pipeline
 */
function main() {
  const opts = parseArgs();
  ensureDir(opts.output);

  const tokens = readJson(TOKENS_PATH);
  if (!tokens) {
    console.error(`[FAIL] tokens.json not found at ${TOKENS_PATH}`);
    process.exit(1);
  }

  console.log(`[INFO] Exporting tokens v${tokens.meta.version} to ${opts.output}`);

  exportCss(tokens, opts.output);
  exportTailwind(tokens, opts.output);

  console.log('[OK] Export complete');
}

main();
