#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * build-tokens.js -- F4 (GC1): Brand Token Pipeline
 * Generates CSS + flat JSON + Tailwind config from tokens.json SOT.
 *
 * Usage: node .claude/core/scripts/assets/build-tokens.js
 * Outputs:
 *   .claude/core/brandBook/mais-tokens.css
 *   .claude/core/brandBook/mais-tokens-flat.json
 *   .claude/core/brandBook/mais-tokens-tailwind.js
 */

'use strict';

const fs   = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const TOKENS_PATH  = path.join(PROJECT_ROOT, '.claude/core/brandBook/tokens.json');
const OUT_DIR      = path.join(PROJECT_ROOT, '.claude/core/brandBook');

// ── CSS Generator Helpers ────────────────────────────────────────────────────

function generateProductUIDarkCSS(ui) {
  const lines = [
    `/* product_ui dark */`,
    `.mais-dark, [data-theme="dark"] {`,
  ];
  for (const [k, v] of Object.entries(ui.colors || {})) {
    lines.push(`  --${k}: ${v};`);
  }
  for (const [k, v] of Object.entries((ui.backgrounds || {}).dark || {})) {
    if (Array.isArray(v)) continue;
    lines.push(`  --${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(ui.shadows || {})) {
    lines.push(`  --${k}: ${v};`);
  }
  for (const [k, v] of Object.entries(ui.spacing || {})) {
    lines.push(`  --${k}: ${v};`);
  }
  lines.push(`}`, '');
  return lines;
}

function generateProductUILightCSS(ui) {
  const lines = [
    `/* product_ui light */`,
    `.mais-light, [data-theme="light"] {`,
  ];
  for (const [k, v] of Object.entries(ui.colors || {})) {
    lines.push(`  --${k}: ${v};`);
  }
  for (const [k, v] of Object.entries((ui.backgrounds || {}).light || {})) {
    if (Array.isArray(v)) continue;
    lines.push(`  --${k}: ${v};`);
  }
  lines.push(`}`, '');
  return lines;
}

function generateMarketingCSS(mkt) {
  const lines = [];
  for (const mode of ['light', 'dark']) {
    const mktMode = (mkt.modes || {})[mode];
    if (!mktMode) continue;
    lines.push(`/* marketing ${mode} */`);
    lines.push(`[data-domain="marketing"][data-theme="${mode}"] {`);
    for (const [k, v] of Object.entries(mktMode)) {
      lines.push(`  --${k}: ${v};`);
    }
    lines.push(`}`, '');
  }
  return lines;
}

function generateRootCSS(mkt, typo) {
  const lines = [
    `/* Semantic + typography (global) */`,
    `:root {`,
  ];
  for (const [k, v] of Object.entries(mkt.semantic || {})) {
    lines.push(`  --${k}: ${v};`);
  }
  for (const [role, family] of Object.entries((typo || {}).approved || {})) {
    lines.push(`  --font-${role}: '${family}';`);
  }
  lines.push(`}`, '');
  return lines;
}

// ── CSS Generator (Orchestrator) ───────────────────────────────────────────────

function generateCSS(tokens) {
  const ui   = tokens.product_ui;
  const mkt  = tokens.marketing;
  const typo = tokens.typography;
  const ver  = tokens.meta ? tokens.meta.version : '1.0.0';
  const lines = [
    `/* MAIS+ Design Tokens -- Generated from tokens.json v${ver} */`,
    `/* DO NOT EDIT: regenerate with: node .claude/core/scripts/assets/build-tokens.js */`,
    '',
  ];

  lines.push(...generateProductUIDarkCSS(ui));
  lines.push(...generateProductUILightCSS(ui));
  lines.push(...generateMarketingCSS(mkt));
  lines.push(...generateRootCSS(mkt, typo));

  return lines.join('\n');
}

// ── Flat JSON Generator ────────────────────────────────────────────────────────

function generateFlat(tokens) {
  const flat = {};
  const ui   = tokens.product_ui;
  const mkt  = tokens.marketing;

  // product_ui colors
  for (const [k, v] of Object.entries(ui.colors || {})) flat[k] = v;

  // product_ui dark backgrounds (non-array)
  for (const [k, v] of Object.entries((ui.backgrounds || {}).dark || {})) {
    if (!Array.isArray(v)) flat[k] = v;
  }

  // marketing scale stops (500 as canonical)
  for (const [scale, stops] of Object.entries(mkt.scales || {})) {
    if (stops['500']) flat[`mkt-${scale}-500`] = stops['500'];
  }

  // marketing semantic
  for (const [k, v] of Object.entries(mkt.semantic || {})) flat[k] = v;

  return flat;
}

// ── Tailwind v4 Generator ──────────────────────────────────────────────────────

function generateTailwind(tokens) {
  const colors = {};
  const ui  = tokens.product_ui;
  const mkt = tokens.marketing;

  for (const [k, v] of Object.entries(ui.colors || {})) {
    if (!v.startsWith('rgba')) colors[k] = v;
  }
  for (const [scale, stops] of Object.entries(mkt.scales || {})) {
    for (const [stop, val] of Object.entries(stops)) {
      colors[`${scale}-${stop}`] = val;
    }
  }

  const colorEntries = Object.entries(colors)
    .map(([k, v]) => `    '${k}': '${v}'`)
    .join(',\n');

  const ver = tokens.meta ? tokens.meta.version : '1.0.0';
  return [
    `// MAIS+ Tailwind v4 tokens -- Generated from tokens.json v${ver}`,
    `// Use in @theme {} block or extend.colors`,
    `module.exports = {`,
    `  colors: {`,
    colorEntries,
    `  }`,
    `};`,
    '',
  ].join('\n');
}

// ── Main ───────────────────────────────────────────────────────────────────────

function main() {


  if (!fs.existsSync(TOKENS_PATH)) {
    console.error(`[FAIL] tokens.json not found: ${TOKENS_PATH}`);
    process.exit(1);
  }

  const tokens = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf8'));
  const ver    = tokens.meta ? tokens.meta.version : '?';


  const css      = generateCSS(tokens);
  const flat     = generateFlat(tokens);
  const tailwind = generateTailwind(tokens);

  const cssPath      = path.join(OUT_DIR, 'mais-tokens.css');
  const flatPath     = path.join(OUT_DIR, 'mais-tokens-flat.json');
  const tailwindPath = path.join(OUT_DIR, 'mais-tokens-tailwind.js');

  fs.writeFileSync(cssPath,      css,                               'utf8');
  fs.writeFileSync(flatPath,     JSON.stringify(flat, null, 2) + '\n', 'utf8');
  fs.writeFileSync(tailwindPath, tailwind,                          'utf8');





}

main();
