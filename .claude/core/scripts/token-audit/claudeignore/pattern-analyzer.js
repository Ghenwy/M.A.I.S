#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * pattern-analyzer.js - Smart Pattern Detection for .claudeignore
 * MAIS+ Framework v10.3.2
 *
 * Purpose: Scan codebase and detect common patterns to ignore
 *
 * Usage:
 *   const { analyze } = require('./pattern-analyzer');
 *   const patterns = analyze(projectRoot);
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');

const { fileExists } = require('../../shared/file-utils');
const { getProjectRoot } = require('../../shared/project-root');

/**
 * Framework detection patterns
 */
const FRAMEWORK_PATTERNS = {
  nextjs: ['next.config.', 'pages/', 'app/', '.next/'],
  react: ['src/App.', 'package.json (react)'],
  vue: ['vue.config.', 'src/main.', 'vite.config.'],
  nuxt: ['nuxt.config.', '.nuxt/'],
  angular: ['angular.json', 'tsconfig.app.json'],
  svelte: ['svelte.config.', 'src/App.svelte'],
  nestjs: ['nest-cli.json', 'src/main.'],
  express: ['package.json (express)', 'server.js'],
  fastify: ['package.json (fastify)'],
  django: ['manage.py', 'settings.py', 'urls.py'],
  flask: ['app.py', 'wsgi.py', 'requirements.txt'],
  rails: ['Gemfile', 'config/routes.rb', 'db/'],
  go: ['go.mod', 'main.go'],
  rust: ['Cargo.toml', 'src/main.rs']
};

/**
 * Common directory patterns to detect
 */
const DIRECTORY_PATTERNS = {
  dependencies: ['node_modules/', 'vendor/', 'bower_components/', 'third_party/'],
  build: ['dist/', 'build/', 'out/', 'output/', '.next/', '.nuxt/', '.output/'],
  cache: ['.cache/', 'cache/', 'tmp/', 'temp/', '.turbo/'],
  coverage: ['coverage/', '.nyc_output/', 'lcov.info'],
  logs: ['logs/', '*.log', '*.log.*'],
  testing: ['test-results/', '.test-results/', 'junit.xml'],
  ide: ['.vscode/', '.idea/', '.vs/', '*.swp', '*.swo'],
  os: ['.DS_Store', 'Thumbs.db', 'desktop.ini'],
  env: ['.env.', '*.env.local', '*.env.*.local'],
  docs: ['docs/_build/', 'site/output/']
};

/**
 * Detect framework from project structure
 */
function detectFramework(projectRoot) {
  const detected = [];

  for (const [framework, patterns] of Object.entries(FRAMEWORK_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.includes(' ')) {
        // Special case: check package.json for dependencies
        const [file, dep] = pattern.split(' ');
        const filePath = path.join(projectRoot, file);
        if (fileExists(filePath)) {
          try {
            const content = fs.readFileSync(filePath, 'utf8');
            if (content.includes(dep)) {
              detected.push(framework);
              break;
            }
          } catch (e) {
            // Skip read errors
          }
        }
      } else if (pattern.endsWith('/')) {
        // Directory check
        const dirPath = path.join(projectRoot, pattern);
        if (fs.existsSync(dirPath)) {
          detected.push(framework);
          break;
        }
      } else {
        // File pattern check
        const matches = fs.readdirSync(projectRoot).filter(f => f.startsWith(pattern));
        if (matches.length > 0) {
          detected.push(framework);
          break;
        }
      }
    }

    if (detected.includes(framework)) {
      continue;
    }
  }

  return detected;
}

/**
 * Scan for common directory patterns
 */
function scanDirectories(projectRoot) {
  const found = [];
  const maxDepth = 3; // Limit scan depth for performance

  function scanDir(dir, depth) {
    if (depth > maxDepth) return;

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const fullPath = path.join(dir, entry.name);
          const relativePath = path.relative(projectRoot, fullPath);

          // Check against known patterns
          for (const [category, patterns] of Object.entries(DIRECTORY_PATTERNS)) {
            for (const pattern of patterns) {
              if (pattern.endsWith('/')) {
                if (relativePath === pattern.slice(0, -1) || relativePath.startsWith(pattern)) {
                  found.push({
                    pattern: pattern,
                    category: category,
                    path: relativePath,
                    confidence: 'high'
                  });
                }
              } else if (pattern.includes('*')) {
                const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
                if (regex.test(entry.name)) {
                  found.push({
                    pattern: pattern,
                    category: category,
                    path: relativePath,
                    confidence: 'medium'
                  });
                }
              }
            }
          }

          scanDir(fullPath, depth + 1);
        }
      }
    } catch (e) {
      // Skip directories we can't read
    }
  }

  scanDir(projectRoot, 0);
  return found;
}

/**
 * Detect MAIS+ specific patterns
 */
function detectMAISPatterns(projectRoot) {
  const patterns = [];
  const claudePath = path.join(projectRoot, '.claude');

  if (fs.existsSync(claudePath)) {
    // Framework temp directories
    const frameworkDirs = ['cache', 'logs', 'temp', 'agents', 'commands', 'reports'];
    for (const dir of frameworkDirs) {
      const dirPath = path.join(claudePath, 'Framework', dir);
      if (fs.existsSync(dirPath)) {
        patterns.push({
          pattern: `.claude/Framework/${dir}/`,
          category: 'mais',
          confidence: 'high',
          description: 'MAIS+ Framework directory'
        });
      }
    }

    // Generated files
    const generatedPatterns = ['*.toon', '*.toon.gz'];
    for (const pattern of generatedPatterns) {
      patterns.push({
        pattern: pattern,
        category: 'mais',
        confidence: 'high',
        description: 'MAIS+ TOON format files'
      });
    }
  }

  return patterns;
}

/**
 * Analyze project and return detected patterns
 */
function analyze(projectRoot = getProjectRoot()) {
  const results = {
    frameworks: [],
    directories: [],
    mais_patterns: [],
    recommended_patterns: [],
    timestamp: new Date().toISOString()
  };

  try {
    // Detect frameworks
    results.frameworks = detectFramework(projectRoot);

    // Scan for directories
    const dirPatterns = scanDirectories(projectRoot);

    // Deduplicate and organize directory patterns
    const seen = new Set();
    for (const item of dirPatterns) {
      const key = item.pattern;
      if (!seen.has(key)) {
        seen.add(key);
        results.directories.push(item);
      }
    }

    // Detect MAIS+ patterns
    results.mais_patterns = detectMAISPatterns(projectRoot);

    // Build recommended patterns list
    results.recommended_patterns = [
      ...results.mais_patterns.map(p => p.pattern),
      ...results.directories.map(d => d.pattern)
    ];

    // Add framework-specific recommendations
    if (results.frameworks.includes('nextjs')) {
      results.recommended_patterns.push('.next/');
    }
    if (results.frameworks.includes('nuxt')) {
      results.recommended_patterns.push('.nuxt/');
    }
    if (results.frameworks.includes('nestjs')) {
      results.recommended_patterns.push('dist/');
    }

  } catch (e) {
    results.error = e.message;
  }

  return results;
}

/**
 * Analyze frameworks specifically
 */
function analyzeFrameworks(projectRoot = getProjectRoot()) {
  return detectFramework(projectRoot);
}

module.exports = {
  analyze,
  analyzeFrameworks,
  detectFramework,
  scanDirectories,
  detectMAISPatterns
};
