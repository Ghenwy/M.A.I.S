#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * compile-tokens - MAIS+ Framework Design System Orchestrator
 * Compiles all token formats from tokens.json SOT
 * @usage node compile-tokens.js [--format all|css|tailwind|js|ts|styleguide] [--watch]
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { readJson, writeFile, ensureDir } = require('../shared/file-utils');
const { generateCss } = require('./generators/css-generator');
const { generateTailwindV3 } = require('./generators/tailwind-generator');

const ROOT = path.resolve(__dirname, '../../../../');
const TOKENS_PATH = path.join(ROOT, '.claude/core/brandBook/tokens.json');
const EXPORTS_DIR = path.join(ROOT, '.claude/core/brandBook/exports');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 * @returns {{format: string, watch: boolean}}
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = { format: 'all', watch: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--format' && args[i + 1]) opts.format = args[++i];
    if (args[i] === '--watch') opts.watch = true;
  }
  return opts;
}

/**
 * @owner mais_tech_one
 * Load and validate tokens from tokens.json
 * @returns {Object} Tokens object
 */
function loadTokens() {
  const tokens = readJson(TOKENS_PATH);
  if (!tokens || !tokens.meta || !tokens.product_ui || !tokens.marketing) {
    throw new Error(`Invalid or missing tokens.json at ${TOKENS_PATH}`);
  }
  console.log(`[INFO] Loaded tokens v${tokens.meta.version}`);
  return tokens;
}

/**
 * @owner mais_tech_one
 * Generate JS/ESM export from tokens
 * @param {Object} tokens - Tokens object
 * @returns {string} JS module string
 */
function generateJsExport(tokens) {
  const header = [
    '/**',
    ' * MAIS+ Design System Tokens - JS Export',
    ` * Generated: ${new Date().toISOString().split('T')[0]}`,
    ' * DO NOT EDIT - regenerate with: node compile-tokens.js --format js',
    ' */',
    ''
  ].join('\n');

  const cjsExport = `// CommonJS\nif (typeof module !== 'undefined') module.exports = tokens;\n`;
  const esmExport = `// ESM\nexport default tokens;\n`;
  const tokensVar = `const tokens = ${JSON.stringify(tokens, null, 2)};\n\n`;

  return header + tokensVar + cjsExport + '\n' + esmExport;
}

/**
 * @owner mais_tech_one
 * Generate TypeScript declarations from tokens
 * @param {Object} tokens - Tokens object
 * @returns {string} TypeScript declaration string
 */
function generateTsExport(tokens) {
  const { colors, shadows, spacing } = tokens.product_ui;
  const { approved, forbidden } = tokens.typography;

  const colorKeys = Object.keys(colors).map(k => `  '${k}': string;`).join('\n');
  const shadowKeys = Object.keys(shadows).map(k => `  '${k}': string;`).join('\n');
  const spacingKeys = Object.keys(spacing).map(k => `  '${k}': string;`).join('\n');
  const approvedFonts = Object.values(approved).map(f => `'${f}'`).join(' | ');
  const forbiddenFonts = forbidden.map(f => `'${f}'`).join(' | ');

  return [
    '/**',
    ' * MAIS+ Design System Tokens - TypeScript Declarations',
    ` * Generated: ${new Date().toISOString().split('T')[0]}`,
    ' * DO NOT EDIT - regenerate with: node compile-tokens.js --format ts',
    ' */',
    '',
    'export interface MaisProductUiColors {',
    colorKeys,
    '}',
    '',
    'export interface MaisShadows {',
    shadowKeys,
    '}',
    '',
    'export interface MaisSpacing {',
    spacingKeys,
    '}',
    '',
    `export type MaisApprovedFont = ${approvedFonts};`,
    `export type MaisForbiddenFont = ${forbiddenFonts};`,
    '',
    'export interface MaisTokens {',
    '  meta: { version: string; generated: string; description: string; };',
    '  product_ui: { colors: MaisProductUiColors; shadows: MaisShadows; spacing: MaisSpacing; };',
    '  marketing: { scales: Record<string, Record<string, string>>; semantic: Record<string, string>; modes: { light: Record<string, string>; dark: Record<string, string>; }; variants: Record<string, unknown>; };',
    '  typography: { approved: Record<string, MaisApprovedFont>; forbidden: MaisForbiddenFont[]; };',
    '}',
    '',
    'declare const tokens: MaisTokens;',
    'export default tokens;',
    ''
  ].join('\n');
}

/**
 * @owner mais_tech_one
 * Write all output files based on format
 * @param {Object} tokens - Tokens object
 * @param {string} format - Output format
 * @param {string} outputDir - Output directory
 * @returns {string[]} List of generated file paths
 */
function generateAll(tokens, format, outputDir) {
  ensureDir(outputDir);
  const generated = [];

  if (format === 'all' || format === 'css') {
    const cssPath = path.join(outputDir, 'mais-tokens.css');
    writeFile(cssPath, generateCss(tokens));
    console.log(`[OK] CSS -> ${cssPath}`);
    generated.push(cssPath);
  }

  if (format === 'all' || format === 'tailwind') {
    const { v3Config, v4Css } = generateTailwindV3(tokens);
    const v3Path = path.join(outputDir, 'mais-tailwind-theme.js');
    const v4Path = path.join(outputDir, 'mais-tailwind-v4.css');
    writeFile(v3Path, v3Config);
    writeFile(v4Path, v4Css);
    console.log(`[OK] Tailwind v3 -> ${v3Path}`);
    console.log(`[OK] Tailwind v4 -> ${v4Path}`);
    generated.push(v3Path, v4Path);
  }

  if (format === 'all' || format === 'js') {
    const jsPath = path.join(outputDir, 'mais-tokens.js');
    writeFile(jsPath, generateJsExport(tokens));
    console.log(`[OK] JS -> ${jsPath}`);
    generated.push(jsPath);
  }

  if (format === 'all' || format === 'ts') {
    const tsPath = path.join(outputDir, 'mais-tokens.ts');
    writeFile(tsPath, generateTsExport(tokens));
    console.log(`[OK] TS -> ${tsPath}`);
    generated.push(tsPath);
  }

  if (format === 'all' || format === 'styleguide') {
    const styleGuidePath = path.join(outputDir, 'mais-tokens-report.html');
    try {
      const { generateStyleGuide } = require('./generators/style-guide-generator');
      const logoSvgPath = path.join(ROOT, '.claude/core/assetsGraficos/imagenes/logos/maisplus_framework_dark.svg');
      let logoDataUri = '';
      if (fs.existsSync(logoSvgPath)) {
        const svgContent = fs.readFileSync(logoSvgPath, 'utf8');
        logoDataUri = `data:image/svg+xml;base64,${Buffer.from(svgContent).toString('base64')}`;
      }
      writeFile(styleGuidePath, generateStyleGuide(tokens, logoDataUri));
      console.log(`[OK] Style Guide -> ${styleGuidePath}`);
      generated.push(styleGuidePath);
    } catch (e) {
      console.error(`[FAIL] Style guide: ${e.message}`);
      process.exit(1);
    }
  }

  return generated;
}

/**
 * @owner mais_tech_one
 * Print final report
 * @param {string[]} generated - List of generated files
 */
function report(generated) {
  console.log(`\n[DONE] ${generated.length} file(s) generated:`);
  for (const f of generated) {
    console.log(`  - ${path.relative(ROOT, f)}`);
  }
}

/**
 * @owner mais_tech_one
 * Main orchestrator
 */
function main() {
  const opts = parseArgs();
  console.log(`[INFO] compile-tokens.js format=${opts.format}`);

  try {
    const tokens = loadTokens();
    const generated = generateAll(tokens, opts.format, EXPORTS_DIR);
    report(generated);

    if (opts.watch) {
      console.log('[INFO] Watch mode: monitoring tokens.json for changes...');
      fs.watch(TOKENS_PATH, () => {
        console.log('[INFO] tokens.json changed, recompiling...');
        try {
          const updatedTokens = loadTokens();
          generateAll(updatedTokens, opts.format, EXPORTS_DIR);
        } catch (e) {
          console.error(`[FAIL] Recompile error: ${e.message}`);
        }
      });
    }
  } catch (e) {
    console.error(`[FAIL] ${e.message}`);
    process.exit(1);
  }
}

main();
