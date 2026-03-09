#!/usr/bin/env node
/**
 * @owner mais_tech_excell
 * ENFORCE-02: Stack Auto-Detection
 * Detects project stack from manifests (package.json, pyproject.toml, etc.)
 * and generates appropriate CleanCode profile load order.
 *
 * @version 1.0.0
 * Usage:
 *   node stack-detector.js                    # Auto-detect and output
 *   node stack-detector.js --output json      # JSON output
 *   node stack-detector.js --save-cache       # Cache result
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd();
const CACHE_PATH = path.join(PROJECT_ROOT, '.claude/Framework/temp/stack-detection.json');

// Manifest patterns for stack detection
const MANIFESTS = [
  {
    file: 'package.json',
    stacks: {
      react: (deps) => !!(deps.react && !deps.next),
      nextjs: (deps) => !!deps.next,
      vue: (deps) => !!deps.vue,
      svelte: (deps) => !!deps.svelte,
      angular: (deps) => !!deps['@angular/core'],
      express: (deps) => !!deps.express,
      nodejs: (deps) => true, // fallback for any package.json
      typescript: (deps, devDeps) => !!(deps.typescript || devDeps?.typescript)
    }
  },
  {
    file: 'pyproject.toml',
    stacks: { python: () => true, fastapi: (deps) => !!deps.fastapi, django: (deps) => !!deps.django, flask: (deps) => !!deps.flask }
  },
  {
    file: 'requirements.txt',
    stacks: { python: () => true }
  },
  {
    file: 'Cargo.toml',
    stacks: { rust: () => true }
  },
  {
    file: 'go.mod',
    stacks: { go: () => true }
  },
  {
    file: 'build.gradle',
    stacks: { java: () => true, springboot: (deps) => deps.includes('spring') }
  },
  {
    file: 'pom.xml',
    stacks: { java: () => true }
  },
  {
    file: 'pubspec.yaml',
    stacks: { dart: () => true, flutter: (deps) => !!deps.flutter }
  },
  {
    file: 'composer.json',
    stacks: { php: () => true }
  }
];

// Profile priority (more specific first)
const PROFILE_PRIORITY = [
  'nextjs', 'nuxt', 'svelte', 'angular', 'vue', 'react',
  'fastapi', 'flask', 'django', 'express', 'springboot',
  'typescript', 'javascript', 'nodejs',
  'python', 'java', 'rust', 'go', 'dart', 'flutter', 'php',
  'html5', 'styles', 'testing', 'general'
];

/**
 * Parse CLI arguments
 */
function parseArgs(argv) {
  const args = { output: 'json', saveCache: false, verbose: false };
  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--output': args.output = argv[++i] || 'json'; break;
      case '--save-cache': args.saveCache = true; break;
      case '--verbose': case '-v': args.verbose = true; break;
    }
  }
  return args;
}

/**
 * Parse package.json dependencies
 */
function parsePackageJson(filePath) {
  try {
    const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return {
      dependencies: content.dependencies || {},
      devDependencies: content.devDependencies || {}
    };
  } catch (e) {
    return null;
  }
}

/**
 * Parse pyproject.toml (basic extraction)
 */
function parsePyprojectToml(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const deps = {};

    // Basic TOML parsing for dependencies
    const depMatches = content.matchAll(/(\w+)\s*=\s*["'][^"']+["']/g);
    for (const match of depMatches) {
      deps[match[1].toLowerCase()] = true;
    }

    return deps;
  } catch (e) {
    return null;
  }
}

/**
 * Detect stacks from a single manifest
 */
function detectFromManifest(manifestConfig) {
  const manifestPath = path.join(PROJECT_ROOT, manifestConfig.file);

  if (!fs.existsSync(manifestPath)) {
    return [];
  }

  const detected = [];

  if (manifestConfig.file === 'package.json') {
    const parsed = parsePackageJson(manifestPath);
    if (parsed) {
      const allDeps = { ...parsed.dependencies, ...parsed.devDependencies };
      for (const [stackName, detector] of Object.entries(manifestConfig.stacks)) {
        if (detector(parsed.dependencies, parsed.devDependencies)) {
          detected.push(stackName);
        }
      }
    }
  } else if (manifestConfig.file === 'pyproject.toml') {
    const deps = parsePyprojectToml(manifestPath);
    if (deps) {
      for (const [stackName, detector] of Object.entries(manifestConfig.stacks)) {
        if (detector(deps)) {
          detected.push(stackName);
        }
      }
    }
  } else {
    // Simple presence detection for other manifests
    for (const stackName of Object.keys(manifestConfig.stacks)) {
      detected.push(stackName);
    }
  }

  return detected;
}

/**
 * Build composite load order from detected stacks
 */
function buildLoadOrder(detectedStacks) {
  // Sort by priority (more specific first)
  const sorted = detectedStacks.sort((a, b) => {
    const aIdx = PROFILE_PRIORITY.indexOf(a);
    const bIdx = PROFILE_PRIORITY.indexOf(b);
    return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
  });

  // Build load order: general -> base languages -> frameworks
  const loadOrder = ['general'];

  // Add language profiles first
  const languages = ['typescript', 'javascript', 'python', 'java', 'rust', 'go', 'dart', 'php'];
  for (const lang of languages) {
    if (detectedStacks.includes(lang) && !loadOrder.includes(lang)) {
      loadOrder.push(lang);
    }
  }

  // Add framework profiles
  for (const stack of sorted) {
    if (!loadOrder.includes(stack) && stack !== 'general') {
      loadOrder.push(stack);
    }
  }

  // Add testing and styles if relevant
  if (detectedStacks.some(s => ['react', 'vue', 'angular', 'svelte', 'nextjs'].includes(s))) {
    if (!loadOrder.includes('styles')) loadOrder.push('styles');
    if (!loadOrder.includes('html5')) loadOrder.push('html5');
  }

  // Always add testing at the end
  if (!loadOrder.includes('testing')) loadOrder.push('testing');

  return loadOrder;
}

/**
 * Main execution
 */
function main() {
  const args = parseArgs(process.argv);

  const detectedStacks = [];
  const manifestsFound = [];

  // Check each manifest
  for (const manifest of MANIFESTS) {
    const detected = detectFromManifest(manifest);
    if (detected.length > 0) {
      detectedStacks.push(...detected);
      manifestsFound.push(manifest.file);
    }
  }

  // Deduplicate
  const uniqueStacks = [...new Set(detectedStacks)];
  const loadOrder = buildLoadOrder(uniqueStacks);

  const result = {
    timestamp: new Date().toISOString(),
    projectRoot: PROJECT_ROOT,
    manifestsFound,
    stacksDetected: uniqueStacks,
    loadOrder,
    primaryStack: uniqueStacks[0] || 'general',
    confidence: manifestsFound.length > 0 ? 0.9 : 0.3
  };

  // Save cache if requested
  if (args.saveCache) {
    const cacheDir = path.dirname(CACHE_PATH);
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    fs.writeFileSync(CACHE_PATH, JSON.stringify(result, null, 2), 'utf8');
    result.cachePath = CACHE_PATH;
  }

  // Output
  if (args.output === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`\n=== Stack Detection ===`);
    console.log(`Manifests found: ${manifestsFound.join(', ') || 'none'}`);
    console.log(`Stacks detected: ${uniqueStacks.join(', ') || 'none'}`);
    console.log(`Primary stack: ${result.primaryStack}`);
    console.log(`Load order: ${loadOrder.join(' -> ')}`);
    console.log(`Confidence: ${Math.round(result.confidence * 100)}%`);
  }

  process.exit(0);
}

main();
