#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ ID Generator v1.0
 * Genera IDs unicos para proyectos PRD con formato PREFIX-SUBPREFIX-NNNN
 *
 * Usage:
 *   node id-generator.js --stack "react,nodejs" --feature "auth-dashboard"
 *   node id-generator.js --stack "python" --feature "api-rest" --output json
 *
 * Exit codes:
 *   0: Success
 *   1: Invalid parameters
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { fileExists, writeFile } = require('../shared/file-utils');
const { getNextSequence, generateHash } = require('../shared/sequence-manager');
const logger = require('../../utils/logger');

const LAST_ID_PATH = path.join(__dirname, '../../../Framework/commands/mais_prd_gen/.last_id');

/**
 * @owner mais_tech_one
 * PREFIX mapping from stack
 */
const PREFIX_MAP = {
  // Frontend frameworks
  react: 'web',
  vue: 'web',
  angular: 'web',
  svelte: 'web',
  astro: 'web',
  html5: 'web',
  nextjs: 'web',
  nuxt: 'web',

  // Backend
  nodejs: 'api',
  express: 'api',
  fastify: 'api',
  nestjs: 'api',
  python: 'api',
  fastapi: 'api',
  django: 'api',
  flask: 'api',
  java: 'api',
  springboot: 'api',
  go: 'api',
  rust: 'api',
  php: 'api',
  dotnet: 'api',

  // Mobile
  'react-native': 'mobile',
  reactnative: 'mobile',  // normalized
  flutter: 'mobile',
  swift: 'mobile',
  kotlin: 'mobile',
  capacitor: 'mobile',

  // Desktop
  electron: 'desktop',
  tauri: 'desktop',
  qt: 'desktop',

  // CLI
  cli: 'cli',

  // Libraries
  lib: 'lib',
  library: 'lib',

  // Plugins
  plugin: 'plugin'
};

/**
 * @owner mais_tech_one
 * Stack priority for prefix selection (when multiple stacks)
 */
const PRIORITY_ORDER = ['mobile', 'desktop', 'cli', 'api', 'web', 'lib', 'plugin'];

/**
 * @owner mais_tech_one
 * Detect prefix from stack array
 */
function detectPrefix(stacks) {
  // Find all matching prefixes (check both original and normalized)
  const foundPrefixes = [];
  for (const stack of stacks) {
    const lower = stack.toLowerCase();
    const normalized = lower.replace(/[-.\s]/g, '');

    // Try exact match first, then normalized
    if (PREFIX_MAP[lower]) {
      foundPrefixes.push(PREFIX_MAP[lower]);
    } else if (PREFIX_MAP[normalized]) {
      foundPrefixes.push(PREFIX_MAP[normalized]);
    }
  }

  if (foundPrefixes.length === 0) {
    return 'web'; // Default
  }

  // Return by priority
  for (const priority of PRIORITY_ORDER) {
    if (foundPrefixes.includes(priority)) {
      return priority;
    }
  }

  return foundPrefixes[0];
}

/**
 * @owner mais_tech_one
 * Generate subprefix from feature description
 */
function generateSubprefix(feature) {
  if (!feature) {
    return 'project';
  }

  // Clean and normalize
  const cleaned = feature
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .split('-')
    .filter(Boolean)
    .slice(0, 3) // Max 3 words
    .join('-');

  return cleaned || 'project';
}

/**
 * @owner mais_tech_one
 * Get next ID number
 * @deprecated Use getNextSequence from sequence-manager.js
 */
function getNextId() {
  // Legacy wrapper for compatibility
  return getNextSequence(LAST_ID_PATH);
}

/**
 * @owner mais_tech_one
 * Save last ID
 * @deprecated Use sequence-manager.js directly
 */
function saveLastId(id) {
  // Legacy wrapper - now handled by sequence-manager
  // This is called after the sequence is already incremented
  try {
    writeFile(LAST_ID_PATH, String(id));
  } catch (e) {
    console.error('Warning: Could not save .last_id:', e.message);
  }
}

/**
 * @owner mais_tech_one
 * Generate project ID
 */
function generateId(stacks, feature, dryRun = false) {
  const stackArray = stacks.split(',').map(s => s.trim()).filter(Boolean);
  const prefix = detectPrefix(stackArray);
  const subprefix = generateSubprefix(feature);

  // Use sequence-manager for ID generation (pass dryRun to prevent increment)
  const idNum = getNextSequence(LAST_ID_PATH, dryRun);
  const formattedNum = String(idNum).padStart(4, '0');

  const projectId = `${prefix}-${subprefix}-${formattedNum}`;

  return {
    project_id: projectId,
    prefix: prefix,
    subprefix: subprefix,
    number: idNum,
    formatted_number: formattedNum,
    stacks: stackArray,
    feature: feature || null,
    dry_run: dryRun
  };
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  const lines = [
    'MAIS+ ID Generator',
    '==================',
    `Project ID: ${r.project_id}`,
    `Prefix: ${r.prefix} (from ${r.stacks.join(', ')})`,
    `Subprefix: ${r.subprefix}`,
    `Number: ${r.formatted_number}`,
    r.dry_run ? '(dry run - ID not saved)' : '(ID saved to .last_id)'
  ];
  return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Main CLI handler
 */
function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ ID Generator v1.0

USAGE:
  node id-generator.js --stack <STACK> [--feature <FEATURE>] [OPTIONS]

OPTIONS:
  --stack <STACK>     Comma-separated technologies (required)
  --feature <FEATURE> Feature/domain description (optional)
  --dry-run           Generate without saving
  --output <FORMAT>   text (default), json
  --help, -h          Show this help

EXAMPLES:
  node id-generator.js --stack "react,nodejs" --feature "auth-dashboard"
  node id-generator.js --stack "python" --feature "api-rest" --output json
  node id-generator.js --stack "react-native" --feature "mobile-app"

PREFIX MAPPING:
  web     <- react, vue, angular, svelte, astro, html5, nextjs
  api     <- nodejs, python, java, go, rust, fastapi, django
  mobile  <- react-native, flutter, swift, kotlin
  desktop <- electron, tauri
  cli     <- cli tools
  lib     <- libraries
  plugin  <- plugins

FORMAT: PREFIX-SUBPREFIX-NNNN
  PREFIX: 3-10 chars (stack-based)
  SUBPREFIX: max 3 words, kebab-case
  NNNN: 4-digit incremental
`);
    process.exit(0);
  }

  const stackIndex = args.indexOf('--stack');
  const featureIndex = args.indexOf('--feature');
  const outputIndex = args.indexOf('--output');
  const dryRun = args.includes('--dry-run');

  if (stackIndex === -1 || !args[stackIndex + 1]) {
    logger.error('ERROR: --stack is required');
    process.exit(1);
  }

  const stacks = args[stackIndex + 1];
  const feature = featureIndex !== -1 && args[featureIndex + 1] ? args[featureIndex + 1] : null;
  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  const result = generateId(stacks, feature, dryRun);

  if (output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result));
  }

  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = {
  generateId,
  detectPrefix,
  generateSubprefix,
  getNextId,
  PREFIX_MAP
};
