#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * tailwind-generator - MAIS+ Framework Design System
 * Generates Tailwind CSS v3 config and v4 @theme blocks from tokens
 * Pure function: f(tokens) -> {v3Config, v4Css}
 * @usage const { generateTailwindV3, generateTailwindV4 } = require('./tailwind-generator');
 */
'use strict';

/**
 * @owner mais_tech_one
 * Build Tailwind v3 colors object from tokens
 * @param {Object} tokens - Full tokens object
 * @returns {Object} Tailwind colors object
 */
function buildTailwindColors(tokens) {
  const { colors } = tokens.product_ui;
  const { scales } = tokens.marketing;

  const result = { mais: {} };

  for (const [name, value] of Object.entries(colors)) {
    const key = name.replace('mais-', '');
    result.mais[key] = value;
  }

  result['primary'] = scales.primary;
  result['secondary'] = scales.secondary;
  result['neutral'] = scales.neutral;

  return result;
}

/**
 * @owner mais_tech_one
 * Build Tailwind v3 box shadow config from tokens
 * @param {Object} tokens - Full tokens object
 * @returns {Object} Tailwind boxShadow config
 */
function buildTailwindShadows(tokens) {
  const { shadows } = tokens.product_ui;
  const result = {};
  for (const [name, value] of Object.entries(shadows)) {
    result[name.replace('shadow-', '')] = value;
  }
  return result;
}

/**
 * @owner mais_tech_one
 * Build Tailwind v3 spacing config from tokens
 * @param {Object} tokens - Full tokens object
 * @returns {Object} Tailwind spacing config
 */
function buildTailwindSpacing(tokens) {
  const { spacing } = tokens.product_ui;
  const result = {};
  for (const [name, value] of Object.entries(spacing)) {
    result[name.replace('space-', '')] = value;
  }
  return result;
}

/**
 * @owner mais_tech_one
 * Generate Tailwind v3 CommonJS config string
 * @param {Object} tokens - Tokens object
 * @returns {string} Tailwind v3 config as CommonJS module
 */
function generateTailwindV3Config(tokens) {
  const colors = buildTailwindColors(tokens);
  const shadows = buildTailwindShadows(tokens);
  const spacing = buildTailwindSpacing(tokens);
  const { approved } = tokens.typography;

  const header = [
    '/**',
    ' * MAIS+ Tailwind v3 Theme Extension',
    ` * Generated: ${new Date().toISOString().split('T')[0]}`,
    ' * Usage: require this file in tailwind.config.js theme.extend',
    ' * DO NOT EDIT - regenerate with: node compile-tokens.js --format tailwind',
    ' */',
    ''
  ].join('\n');

  const config = {
    colors,
    fontFamily: {
      display: [approved.display, 'sans-serif'],
      body: [approved.body, 'sans-serif'],
      editorial: [approved.editorial, 'serif'],
      utility: [approved.utility, 'sans-serif']
    },
    boxShadow: shadows,
    spacing
  };

  return header + `module.exports = ${JSON.stringify(config, null, 2)};\n`;
}

/**
 * @owner mais_tech_one
 * Generate Tailwind v4 @theme CSS block
 * @param {Object} tokens - Tokens object
 * @returns {string} Tailwind v4 @theme CSS string
 */
function generateTailwindV4Css(tokens) {
  const { colors, shadows, spacing } = tokens.product_ui;
  const { scales } = tokens.marketing;
  const { approved } = tokens.typography;

  const lines = [
    '/**',
    ' * MAIS+ Tailwind v4 Theme',
    ` * Generated: ${new Date().toISOString().split('T')[0]}`,
    ' * Usage: @import this file in your main CSS',
    ' * DO NOT EDIT - regenerate with: node compile-tokens.js --format tailwind',
    ' */',
    '',
    '@theme {',
    '  /* MAIS+ Product UI Colors */'
  ];

  for (const [name, value] of Object.entries(colors)) {
    const key = name.replace('mais-', '');
    lines.push(`  --color-mais-${key}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Marketing Primary Scale */');
  for (const [shade, value] of Object.entries(scales.primary)) {
    lines.push(`  --color-primary-${shade}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Marketing Secondary Scale */');
  for (const [shade, value] of Object.entries(scales.secondary)) {
    lines.push(`  --color-secondary-${shade}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Shadows */');
  for (const [name, value] of Object.entries(shadows)) {
    const key = name.replace('shadow-', '');
    lines.push(`  --shadow-${key}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Spacing */');
  for (const [name, value] of Object.entries(spacing)) {
    const key = name.replace('space-', '');
    lines.push(`  --spacing-${key}: ${value};`);
  }

  lines.push('', '  /* MAIS+ Typography */');
  lines.push(`  --font-display: '${approved.display}', sans-serif;`);
  lines.push(`  --font-body: '${approved.body}', sans-serif;`);
  lines.push(`  --font-editorial: '${approved.editorial}', serif;`);
  lines.push(`  --font-utility: '${approved.utility}', sans-serif;`);

  lines.push('}');

  return lines.join('\n') + '\n';
}

/**
 * @owner mais_tech_one
 * Generate both Tailwind v3 and v4 outputs
 * @param {Object} tokens - Tokens object
 * @returns {{v3Config: string, v4Css: string}}
 */
function generateTailwindV3(tokens) {
  return {
    v3Config: generateTailwindV3Config(tokens),
    v4Css: generateTailwindV4Css(tokens)
  };
}

module.exports = { generateTailwindV3, generateTailwindV3Config, generateTailwindV4Css, buildTailwindColors };
