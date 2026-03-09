#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Console.log Cleaner - Batch removal tool
 *
 * Strategy: Remove console.log statements by category
 * - TIER 1: Pure debug logs (test files, temp debugging)
 * - TIER 2: Production logs (replace with structured logging)
 * - TIER 3: Critical logs (errors, validation - KEEP)
 *
 * Usage:
 *   node console-log-cleaner.js --dry-run
 *   node console-log-cleaner.js --apply
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

// File patterns to skip (critical logs)
const SKIP_PATTERNS = [
  'notification-hook.js',
  'notification-bridge.js',
  'bot-daemon.js',
  'logger.js',
  'test-runner.js',
  'error-handler.js'
];

// Pure test files (aggressive removal)
const TEST_PATTERNS = [
  '/test.js',
  '/test-',
  '-test.js',
  '.spec.js',
  '/tests/',
  '/__tests__/'
];

// Debug patterns to remove
const DEBUG_PATTERNS = [
  /console\.log\(['"]\[{=]{1,3}/,  // Arrays/objects in log
  /console\.log\(['"]DEBUG:/i,
  /console\.log\(['"]TEST:/i,
  /console\.log\(['"].*checkpoint/i,
  /console\.log\(['"].*step \d+/i,
  /console\.log\(['"]Processing /i,
  /console\.log\(['"]Loaded /i,
  /console\.log\(['"]Reading /i,
  /console\.log\(['"]Writing /i,
  /console\.log\(['"]Parsing /i
];

function shouldSkipFile(filePath) {
  const basename = path.basename(filePath);
  return SKIP_PATTERNS.some(pattern => basename.includes(pattern));
}

function isTestFile(filePath) {
  return TEST_PATTERNS.some(pattern => filePath.includes(pattern));
}

function countConsoleLogs(content) {
  const matches = content.match(/console\.log\(/g);
  return matches ? matches.length : 0;
}

function removeDebugConsoleLogs(content, filePath) {
  let modified = content;
  let removed = 0;

  if (isTestFile(filePath)) {
    // Aggressive removal for test files
    const lines = modified.split('\n');
    const filtered = lines.filter(line => {
      const trimmed = line.trim();
      // Keep error logs, assertion logs, critical debug info
      if (trimmed.includes('console.error')) return true;
      if (trimmed.includes('console.assert')) return true;
      if (trimmed.includes('console.log') && (
        trimmed.includes('PASS') ||
        trimmed.includes('FAIL') ||
        trimmed.includes('assert') ||
        trimmed.includes('Expected') ||
        trimmed.includes('Actual')
      )) return true;
      // Remove other console.log
      return !trimmed.includes('console.log');
    });
    removed = lines.length - filtered.length;
    modified = filtered.join('\n');
  } else {
    // Selective removal for production code
    DEBUG_PATTERNS.forEach(pattern => {
      const before = modified;
      modified = modified.replace(/^.*console\.log\(.*\).*$/gm, '');
      removed += (before.match(/console\.log\(/g) || []).length - (modified.match(/console\.log\(/g) || []).length;
    });
  }

  return { content: modified, removed };
}

function processDirectory(dir, options = {}) {
  const results = {
    files: 0,
    removed: 0,
    remaining: 0,
    processed: []
  };

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
      const subResults = processDirectory(fullPath, options);
      results.files += subResults.files;
      results.removed += subResults.removed;
      results.remaining += subResults.remaining;
      results.processed.push(...subResults.processed);
    } else if (entry.isFile() && (entry.name.endsWith('.js') || entry.name.endsWith('.ts'))) {
      if (shouldSkipFile(fullPath)) continue;

      const content = fs.readFileSync(fullPath, 'utf8');
      const beforeCount = countConsoleLogs(content);

      if (beforeCount === 0) continue;

      const { content: newContent, removed } = removeDebugConsoleLogs(content, fullPath);
      const afterCount = countConsoleLogs(newContent);

      results.files++;
      results.removed += removed;
      results.remaining += afterCount;

      results.processed.push({
        file: fullPath.replace(PROJECT_ROOT, ''),
        before: beforeCount,
        after: afterCount,
        removed
      });

      if (options.apply) {
        fs.writeFileSync(fullPath, newContent, 'utf8');
      }
    }
  }

  return results;
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--apply');
  const apply = args.includes('--apply');

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
MAIS+ Console.log Cleaner

Usage:
  node console-log-cleaner.js --dry-run    # Preview changes (default)
  node console-log-cleaner.js --apply      # Apply changes

Options:
  --dry-run    Show what would be removed without applying
  --apply      Actually remove console.log statements
  --help, -h   Show this help

Strategy:
  - TIER 1: Remove debug logs from test files
  - TIER 2: Remove debug patterns from production
  - TIER 3: Keep critical error/validation logs

Skip Patterns:
  - notification hooks
  - logger implementations
  - test runners
    `);
    process.exit(0);
  }






  const targetDirs = [
    path.join(PROJECT_ROOT, '.claude', 'core', 'scripts'),
    path.join(PROJECT_ROOT, '.claude', 'core', 'test'),
    path.join(PROJECT_ROOT, '.claude', 'templates'),
    path.join(PROJECT_ROOT, 'webos', 'src')
  ];

  let totalResults = {
    files: 0,
    removed: 0,
    remaining: 0
  };

  for (const dir of targetDirs) {
    if (!fs.existsSync(dir)) continue;


    const results = processDirectory(dir, { apply });

    totalResults.files += results.files;
    totalResults.removed += results.removed;
    totalResults.remaining += results.remaining;





    // Show top 10 files
    const top10 = results.processed
      .sort((a, b) => b.removed - a.removed)
      .slice(0, 10);

    if (top10.length > 0) {

      top10.forEach(f => {

      });
    }

  }








  if (dryRun) {



  }
}

main();
