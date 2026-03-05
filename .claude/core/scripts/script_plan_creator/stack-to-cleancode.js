#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Stack to CleanCode Mapper v1.0
 * Maps technology stack to CleanCode profile files
 *
 * Usage:
 *   node stack-to-cleancode.js --stack "react,nodejs,postgresql"
 *   node stack-to-cleancode.js --stack "python,fastapi" --output json
 *
 * Exit codes:
 *   0: Success
 *   1: Invalid parameters
 */

const fs = require('fs');
const path = require('path');

const CLEANCODE_DIR = path.resolve(__dirname, '../../cleanCode');
const INDEX_PATH = path.join(CLEANCODE_DIR, 'index.yaml');

/**
 * @owner mais_tech_one
 * Stack to CleanCode profile mapping
 * Based on index.yaml stacks and aliases
 */
const STACK_MAPPING = {
  // Frontend
  react: { profile: 'react', domain: 'frontend', load_order: ['general', 'javascript', 'typescript', 'styles', 'html5', 'react'] },
  vue: { profile: 'vue', domain: 'frontend', load_order: ['general', 'javascript', 'typescript', 'styles', 'html5', 'vue'] },
  angular: { profile: 'angular', domain: 'frontend', load_order: ['general', 'typescript', 'styles', 'html5', 'angular'] },
  svelte: { profile: 'general', domain: 'frontend', load_order: ['general', 'javascript', 'styles', 'html5'] },
  astro: { profile: 'astro', domain: 'frontend', load_order: ['general', 'javascript', 'typescript', 'styles', 'html5', 'astro'] },
  html5: { profile: 'html5', domain: 'frontend', load_order: ['general', 'styles', 'html5'] },
  nextjs: { profile: 'react', domain: 'frontend', load_order: ['general', 'javascript', 'typescript', 'styles', 'html5', 'react'] },
  nuxt: { profile: 'vue', domain: 'frontend', load_order: ['general', 'javascript', 'typescript', 'styles', 'html5', 'vue'] },

  // Backend
  nodejs: { profile: 'nodejs', domain: 'backend', load_order: ['general', 'javascript', 'typescript', 'nodejs'] },
  express: { profile: 'express', domain: 'backend', load_order: ['general', 'javascript', 'nodejs', 'express'] },
  python: { profile: 'python', domain: 'backend', load_order: ['general', 'python'] },
  fastapi: { profile: 'fastapi', domain: 'backend', load_order: ['general', 'python', 'fastapi'] },
  django: { profile: 'django', domain: 'backend', load_order: ['general', 'python', 'django'] },
  flask: { profile: 'flask', domain: 'backend', load_order: ['general', 'python', 'flask'] },
  java: { profile: 'java', domain: 'backend', load_order: ['general', 'java'] },
  springboot: { profile: 'springboot', domain: 'backend', load_order: ['general', 'java', 'springboot'] },
  go: { profile: 'go', domain: 'backend', load_order: ['general', 'go'] },
  rust: { profile: 'rust', domain: 'backend', load_order: ['general', 'rust'] },
  php: { profile: 'php', domain: 'backend', load_order: ['general', 'php'] },
  dotnet: { profile: 'dotnet', domain: 'backend', load_order: ['general', 'dotnet'] },

  // Mobile
  'react-native': { profile: 'react', domain: 'mobile', load_order: ['general', 'javascript', 'typescript', 'react'] },
  flutter: { profile: 'flutter', domain: 'mobile', load_order: ['general', 'dart', 'flutter'] },
  dart: { profile: 'dart', domain: 'mobile', load_order: ['general', 'dart'] },

  // Languages (generic)
  javascript: { profile: 'javascript', domain: 'language', load_order: ['general', 'javascript'] },
  typescript: { profile: 'typescript', domain: 'language', load_order: ['general', 'javascript', 'typescript'] },

  // Styles
  styles: { profile: 'styles', domain: 'styles', load_order: ['general', 'styles'] },
  tailwind: { profile: 'styles', domain: 'styles', load_order: ['general', 'styles'] },
  css: { profile: 'styles', domain: 'styles', load_order: ['general', 'styles'] },

  // Testing
  testing: { profile: 'testing', domain: 'testing', load_order: ['general', 'testing'] },

  // MCP
  mcp: { profile: 'mcp', domain: 'integration', load_order: ['general', 'mcp'] },

  // General fallback
  general: { profile: 'general', domain: 'general', load_order: ['general'] }
};

/**
 * @owner mais_tech_one
 * Aliases for common stack name variations
 */
const ALIASES = {
  js: 'javascript',
  ts: 'typescript',
  jsx: 'javascript',
  tsx: 'typescript',
  node: 'nodejs',
  'node.js': 'nodejs',
  'react.js': 'react',
  'vue.js': 'vue',
  'angular.js': 'angular',
  csharp: 'dotnet',
  golang: 'go',
  py: 'python',
  python3: 'python',
  html: 'html5',
  tailwindcss: 'tailwind',
  sass: 'styles',
  scss: 'styles',
  less: 'styles',
  reactnative: 'react-native',
  'react-native': 'react-native',
  next: 'nextjs',
  'next.js': 'nextjs'
};

/**
 * @owner mais_tech_one
 * Normalize stack name
 */
function normalizeStack(stack) {
  const lower = stack.toLowerCase().trim();

  // Check aliases first
  if (ALIASES[lower]) {
    return ALIASES[lower];
  }

  // Handle dot notation
  const noDot = lower.replace(/\./g, '');
  if (ALIASES[noDot]) {
    return ALIASES[noDot];
  }

  return lower;
}

/**
 * @owner mais_tech_one
 * Map stack array to CleanCode profiles
 */
function mapStackToCleanCode(stacks) {
  const stackArray = typeof stacks === 'string'
    ? stacks.split(',').map(s => s.trim()).filter(Boolean)
    : stacks;

  const profiles = [];
  const domains = new Set();
  const missing = [];
  const loadOrder = new Set();

  // Always include general first
  loadOrder.add('general');

  for (const stack of stackArray) {
    const normalized = normalizeStack(stack);
    const mapping = STACK_MAPPING[normalized];

    if (mapping) {
      profiles.push({
        stack: normalized,
        original: stack,
        profile: mapping.profile,
        domain: mapping.domain,
        path: path.join(CLEANCODE_DIR, `${mapping.profile}.yaml`),
        exists: fs.existsSync(path.join(CLEANCODE_DIR, `${mapping.profile}.yaml`))
      });
      domains.add(mapping.domain);
      mapping.load_order.forEach(p => loadOrder.add(p));
    } else {
      missing.push(stack);
    }
  }

  // Deduplicate profiles by profile name
  const uniqueProfiles = [];
  const seenProfiles = new Set();
  for (const p of profiles) {
    if (!seenProfiles.has(p.profile)) {
      seenProfiles.add(p.profile);
      uniqueProfiles.push(p);
    }
  }

  return {
    valid: missing.length === 0 || uniqueProfiles.length > 0,
    stacks: stackArray,
    profiles: uniqueProfiles,
    domains: Array.from(domains),
    load_order: Array.from(loadOrder),
    missing_stacks: missing,
    cleancode_dir: CLEANCODE_DIR
  };
}

/**
 * @owner mais_tech_one
 * Format output as text
 */
function formatText(r) {
  const lines = [
    'MAIS+ Stack to CleanCode Mapper',
    '================================',
    `Stacks: ${r.stacks.join(', ')}`,
    `Domains: ${r.domains.join(', ') || 'none'}`,
    '',
    'PROFILES:'
  ];

  for (const p of r.profiles) {
    const status = p.exists ? '[OK]' : '[MISSING]';
    lines.push(`  ${status} ${p.profile}.yaml (${p.domain}) <- ${p.original}`);
  }

  if (r.missing_stacks.length > 0) {
    lines.push('');
    lines.push(`UNKNOWN: ${r.missing_stacks.join(', ')}`);
  }

  lines.push('');
  lines.push(`Load Order: ${r.load_order.join(' -> ')}`);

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
MAIS+ Stack to CleanCode Mapper v1.0

USAGE:
  node stack-to-cleancode.js --stack <STACK> [OPTIONS]

OPTIONS:
  --stack <STACK>     Comma-separated technologies (required)
  --output <FORMAT>   text (default), json
  --help, -h          Show this help

EXAMPLES:
  node stack-to-cleancode.js --stack "react,nodejs"
  node stack-to-cleancode.js --stack "python,fastapi" --output json
  node stack-to-cleancode.js --stack "react-native,typescript"

SUPPORTED STACKS:
  Frontend: react, vue, angular, svelte, astro, html5, nextjs, nuxt
  Backend:  nodejs, express, python, fastapi, django, flask, java, springboot, go, rust, php, dotnet
  Mobile:   react-native, flutter, dart
  Languages: javascript, typescript
  Other:    styles, testing, mcp, general
`);
    process.exit(0);
  }

  const stackIndex = args.indexOf('--stack');
  const outputIndex = args.indexOf('--output');

  if (stackIndex === -1 || !args[stackIndex + 1]) {
    console.error('ERROR: --stack is required');
    process.exit(1);
  }

  const stacks = args[stackIndex + 1];
  const output = outputIndex !== -1 && args[outputIndex + 1] ? args[outputIndex + 1] : 'text';

  const result = mapStackToCleanCode(stacks);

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
  mapStackToCleanCode,
  normalizeStack,
  STACK_MAPPING,
  ALIASES
};
