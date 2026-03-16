'use strict';

const fs = require('fs');
const path = require('path');
const {
  loadProfile,
  resolveProfileName,
  getLoadOrder
} = require(path.join(__dirname, '../../../core/scripts/shared/yaml-loader.js'));

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const KNOWN_EXTENSIONS = new Set([
  '.js', '.jsx', '.cjs', '.mjs',
  '.ts', '.tsx', '.cts', '.mts',
  '.vue', '.svelte', '.astro'
]);
const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage', '.next',
  '.nuxt', '.svelte-kit', '.turbo', '.vite', '.cache'
]);

function parseArgs(argv) {
  const args = {
    mode: 'diff',
    target: null,
    files: [],
    profile: null,
    agent: 'manual',
    output: 'text',
    writeReport: true
  };

  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    switch (token) {
      case '--mode':
        args.mode = argv[++i] || args.mode;
        break;
      case '--target':
        args.target = argv[++i] || null;
        break;
      case '--files':
        args.files = parseCsv(argv[++i] || '');
        break;
      case '--profile':
        args.profile = argv[++i] || null;
        break;
      case '--agent':
        args.agent = argv[++i] || args.agent;
        break;
      case '--output':
        args.output = argv[++i] || args.output;
        break;
      case '--no-report':
        args.writeReport = false;
        break;
      case '--help':
        showHelp();
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${token}`);
    }
  }

  if (!args.target && args.files.length === 0) {
    args.target = '.';
  }

  return args;
}

function parseCsv(value) {
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function showHelp() {
  const text = [
    'MAIS+ CleanCode Runtime Helper v1.0',
    '',
    'Usage:',
    '  node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js [options]',
    '',
    'Options:',
    '  --mode <preflight|diff|full|approval>',
    '  --target <dir>',
    '  --files <csv>',
    '  --profile <name>',
    '  --agent <name>',
    '  --output <text|json>',
    '  --no-report',
    '  --help'
  ].join('\n');
  console.log(text);
}

function resolvePath(inputPath) {
  return path.isAbsolute(inputPath)
    ? inputPath
    : path.resolve(PROJECT_ROOT, inputPath);
}

function collectFiles(args) {
  if (args.files.length > 0) {
    return args.files
      .map(resolvePath)
      .filter(file => fs.existsSync(file))
      .filter(file => fs.statSync(file).isFile())
      .filter(file => KNOWN_EXTENSIONS.has(path.extname(file)));
  }

  const targetPath = resolvePath(args.target);
  if (!fs.existsSync(targetPath)) {
    return [];
  }

  if (fs.statSync(targetPath).isFile()) {
    return KNOWN_EXTENSIONS.has(path.extname(targetPath)) ? [targetPath] : [];
  }

  return walkDir(targetPath);
}

function walkDir(dirPath) {
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath));
      continue;
    }

    if (entry.isFile() && KNOWN_EXTENSIONS.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }

  return results;
}

function detectPrimaryProfile(files, explicitProfile) {
  if (explicitProfile) {
    const resolved = resolveProfileName(explicitProfile);
    if (!resolved) {
      throw new Error(`CCE-PROFILE-UNKNOWN: ${explicitProfile}`);
    }
    return resolved;
  }

  const extCounts = new Map();
  for (const file of files) {
    const ext = path.extname(file);
    extCounts.set(ext, (extCounts.get(ext) || 0) + 1);
  }

  const tsCount = sumCounts(extCounts, ['.ts', '.tsx', '.mts', '.cts']);
  const jsCount = sumCounts(extCounts, ['.js', '.jsx', '.mjs', '.cjs']);

  if (tsCount > 0) return 'typescript';
  if (jsCount > 0) return 'javascript';
  if (extCounts.get('.vue')) return 'vue';
  if (extCounts.get('.svelte')) return 'svelte';
  if (extCounts.get('.astro')) return 'astro';
  return 'general';
}

function sumCounts(map, keys) {
  return keys.reduce((sum, key) => sum + (map.get(key) || 0), 0);
}

function detectContextProfiles(files) {
  const profiles = new Set();
  const packageJsonPath = findNearestPackageJson(files);
  if (!packageJsonPath) {
    return [];
  }

  profiles.add('nodejs');

  try {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    const deps = {
      ...(pkg.dependencies || {}),
      ...(pkg.devDependencies || {}),
      ...(pkg.peerDependencies || {})
    };

    if (deps.react || deps['react-dom']) profiles.add('react');
    if (deps.next) profiles.add('nextjs');
    if (deps.express) profiles.add('express');
    if (deps.vue) profiles.add('vue');
    if (deps.svelte) profiles.add('svelte');
    if (deps.astro) profiles.add('astro');
  } catch (_) {
    return Array.from(profiles);
  }

  return Array.from(profiles);
}

function findNearestPackageJson(files) {
  const candidates = new Set();

  for (const file of files) {
    const baseDir = fs.existsSync(file) && fs.statSync(file).isDirectory()
      ? file
      : path.dirname(file);
    let current = baseDir;

    while (current && current.startsWith(PROJECT_ROOT)) {
      candidates.add(current);
      const parent = path.dirname(current);
      if (parent === current) break;
      current = parent;
    }
  }

  for (const dir of candidates) {
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      return pkgPath;
    }
  }

  return null;
}

function loadAppliedProfiles(primaryProfile, contextProfiles) {
  const loadOrder = getLoadOrder(primaryProfile);
  const applied = [];

  for (const name of loadOrder) {
    const data = loadProfile(name);
    if (data) {
      applied.push({ name, data, role: 'enforced' });
    }
  }

  for (const name of contextProfiles) {
    if (loadOrder.includes(name)) continue;
    const data = loadProfile(name);
    if (data) {
      applied.push({ name, data, role: 'context' });
    }
  }

  return applied;
}

function mergeGates(appliedProfiles) {
  const merged = {
    complexity_limit: 15,
    function_size_limit: 125,
    module_size_limit: 650,
    nesting_depth_limit: 5,
    any_usage_ratio_max: 0.15,
    ts_ignore_count_max: 12
  };

  for (const profile of appliedProfiles) {
    const gates = profile.data && profile.data.policy && profile.data.policy.gates;
    if (gates) {
      Object.assign(merged, gates);
    }
  }

  return merged;
}

function buildCoverageGaps(primaryProfile, contextProfiles) {
  const gaps = [];

  if (primaryProfile === 'typescript') {
    gaps.push(
      'TS strict tsconfig parity is not fully validated.',
      'Floating promises are not fully validated.',
      'Exhaustive switch analysis is not fully validated.',
      'Decorator limits are not fully validated.',
      'Max statements per function and max exports per module are not fully validated.'
    );
  }

  if (['javascript', 'typescript'].includes(primaryProfile)) {
    gaps.push(
      'General hardcoded-secret and dependency-coupling heuristics are not fully enforced by this helper.',
      'Framework-specific structure rules remain partial unless a dedicated evaluator exists.'
    );
  }

  for (const profile of contextProfiles) {
    if (['react', 'nextjs', 'nodejs', 'express', 'vue', 'svelte', 'astro'].includes(profile)) {
      gaps.push(`Profile ${profile} is loaded as context, not full runtime parity.`);
    }
  }

  if (!['general', 'javascript', 'typescript'].includes(primaryProfile)) {
    gaps.push(`Primary profile ${primaryProfile} is outside current strong runtime support.`);
  }

  return Array.from(new Set(gaps));
}

function toProjectPath(filePath) {
  return path.relative(PROJECT_ROOT, filePath).replaceAll(path.sep, '/');
}

module.exports = {
  parseArgs,
  collectFiles,
  detectPrimaryProfile,
  detectContextProfiles,
  loadAppliedProfiles,
  mergeGates,
  buildCoverageGaps,
  PROJECT_ROOT,
  toProjectPath
};
