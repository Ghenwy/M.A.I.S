#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * css-generator - MAIS+ Framework Design System
 * Generates CSS custom properties from tokens object
 * Pure function: f(tokens) -> CSS string
 * @usage const { generateCss } = require('./css-generator');
 */
'use strict';

/**
 * @owner mais_tech_one
 * Generate product_ui CSS variables block
 * @param {Object} tokens - Tokens object from tokens.json
 * @returns {string} CSS variables string
 */
function generateProductUiVars(tokens) {
  const { colors, shadows, spacing, backgrounds } = tokens.product_ui;
  const lines = [':root {', '  /* MAIS+ Product UI Colors */'];

  for (const [name, value] of Object.entries(colors)) {
    lines.push(`  --mais-${name}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Shadows */');
  for (const [name, value] of Object.entries(shadows)) {
    lines.push(`  --mais-${name}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Spacing */');
  for (const [name, value] of Object.entries(spacing)) {
    lines.push(`  --mais-${name}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Dark Background Tokens */');
  lines.push(`  --mais-bg-elevated: ${backgrounds.dark['bg-elevated']};`);
  lines.push(`  --mais-bg-elevated-soft: ${backgrounds.dark['bg-elevated-soft']};`);
  lines.push(`  --mais-page-bg: ${backgrounds.dark.base[0]};`);

  lines.push('}');
  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Generate light theme override block
 * @param {Object} tokens - Tokens object
 * @returns {string} CSS block for light theme
 */
function generateLightThemeVars(tokens) {
  const { backgrounds } = tokens.product_ui;
  const lines = ['body.light-theme {', '  /* MAIS+ Light Theme Overrides */'];
  lines.push(`  --mais-bg-elevated: ${backgrounds.light['bg-elevated']};`);
  lines.push(`  --mais-bg-elevated-soft: ${backgrounds.light['bg-elevated-soft']};`);
  lines.push(`  --mais-page-bg: ${backgrounds.light.base[0]};`);
  lines.push('}');
  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Generate marketing CSS variables block
 * @param {Object} tokens - Tokens object
 * @returns {string} CSS variables for marketing domain
 */
function generateMarketingVars(tokens) {
  const { semantic, modes, scales } = tokens.marketing;
  const lines = ['.mkt-root, [data-domain="marketing"] {', '  /* MAIS+ Marketing Light Mode (default) */'];

  for (const [name, value] of Object.entries(modes.light)) {
    lines.push(`  --mais-${name}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Marketing Semantic */');
  for (const [name, value] of Object.entries(semantic)) {
    lines.push(`  --mais-${name}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Marketing Primary Scale */');
  for (const [shade, value] of Object.entries(scales.primary)) {
    lines.push(`  --mais-primary-${shade}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Marketing Secondary Scale */');
  for (const [shade, value] of Object.entries(scales.secondary)) {
    lines.push(`  --mais-secondary-${shade}: ${value};`);
  }

  lines.push('}');
  lines.push('');
  lines.push('[data-domain="marketing"][data-mode="dark"] {');
  lines.push('  /* MAIS+ Marketing Dark Mode */');
  for (const [name, value] of Object.entries(modes.dark)) {
    lines.push(`  --mais-${name}: ${value};`);
  }
  lines.push('}');

  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Generate typography CSS
 * @param {Object} tokens - Tokens object
 * @returns {string} CSS typography declarations
 */
function generateTypographyVars(tokens) {
  const { approved } = tokens.typography;
  const lines = [':root {', '  /* MAIS+ Typography */'];
  lines.push(`  --mais-font-display: '${approved.display}', sans-serif;`);
  lines.push(`  --mais-font-body: '${approved.body}', sans-serif;`);
  lines.push(`  --mais-font-editorial: '${approved.editorial}', serif;`);
  lines.push(`  --mais-font-utility: '${approved.utility}', sans-serif;`);
  lines.push('}');
  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Generate complete CSS file from tokens
 * @param {Object} tokens - Full tokens object
 * @returns {string} Complete CSS string
 */
function generateCss(tokens) {
  const header = [
    '/**',
    ' * MAIS+ Design System Tokens',
    ` * Generated: ${new Date().toISOString().split('T')[0]}`,
    ` * Source: tokens.json v${tokens.meta.version}`,
    ' * DO NOT EDIT DIRECTLY - regenerate with: node compile-tokens.js --format css',
    ' */',
    ''
  ].join('\n');

  const sections = [
    header,
    generateProductUiVars(tokens),
    '',
    generateLightThemeVars(tokens),
    '',
    generateMarketingVars(tokens),
    '',
    generateTypographyVars(tokens)
  ];

  return sections.join('\n');
}

module.exports = { generateCss, generateProductUiVars, generateLightThemeVars, generateMarketingVars, generateTypographyVars };
