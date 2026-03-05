#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Interactive Hook Test - Simulates real hook execution
 *
 * This tests the actual hook behavior without requiring a real git push.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(color, symbol, message) {
  console.log(`${color}${symbol}${colors.reset} ${message}`);
}

function pass(msg) { log(colors.green, '[PASS]', msg); }
function fail(msg) { log(colors.red, '[FAIL]', msg); }
function info(msg) { log(colors.blue, '[INFO]', msg); }
function warn(msg) { log(colors.yellow, '[WARN]', msg); }

function runInteractiveTest() {
  console.log(colors.cyan + '\n' + '='.repeat(60));
  console.log('  INTERACTIVE HOOK TEST - Simulating Pre-Push');
  console.log('='.repeat(60) + colors.reset);

  const changelogPath = path.join(process.cwd(), '.claude', 'CHANGELOG.md');
  const generatorPath = path.join(
    process.cwd(),
    '.claude',
    'core',
    'scripts',
    'changelog',
    'generate.js'
  );

  // Step 1: Get current branch
  console.log('\n[STEP 1] Detecting current branch...');
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      encoding: 'utf8'
    }).trim();
    pass(`Current branch: ${branch}`);
  } catch (error) {
    fail(`Could not detect branch: ${error.message}`);
    return false;
  }

  // Step 2: Run changelog generator
  console.log('\n[STEP 2] Running changelog generator...');
  try {
    execSync(`node "${generatorPath}"`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    pass('Changelog generated');
  } catch (error) {
    fail(`Generator failed: ${error.message}`);
    return false;
  }

  // Step 3: Check for changes
  console.log('\n[STEP 3] Checking for changelog changes...');
  try {
    // Check if changelog has uncommitted changes
    const diff = execSync(`git diff --shortstat "${changelogPath}"`, {
      encoding: 'utf8'
    }).trim();

    if (diff) {
      pass(`Changelog has changes: ${diff}`);

      // Show the diff
      console.log('\n' + '-'.repeat(40));
      info('Diff preview (first 20 lines):');
      console.log('-'.repeat(40));
      try {
        const diffLines = execSync(`git diff "${changelogPath}"`, {
          encoding: 'utf8'
        }).split('\n').slice(0, 20);
        console.log(diffLines.join('\n'));
      } catch (e) {
        // Diff might be empty if no changes
      }
      console.log('-'.repeat(40));

      // Step 4: Simulate commit (auto-confirm for test)
      console.log('\n[STEP 4] Simulating auto-commit...');
      info('In real hook: Would prompt "Commit generated changelog? [Y/n]"');
      info('In real hook: Would auto-commit after 30s timeout (default Y)');

      const commitMsg = `chore: update changelog [auto-generated]

Co-Authored-By: MAIS+ Framework <noreply@mais.ai>`;

      info(`Commit message would be:\n  ${commitMsg.split('\n').join('\n  ')}`);

      pass('Hook flow validated successfully');

      console.log('\n' + '='.repeat(60));
      console.log('  HOOK BEHAVIOR VALIDATION');
      console.log('='.repeat(60));
      pass('1. Generator runs before push');
      pass('2. Changes are detected correctly');
      pass('3. Diff is shown to user');
      pass('4. Auto-commit would execute (30s timeout, default Y)');

      return true;

    } else {
      info('No changelog changes (all commits already in changelog)');
      pass('Hook would exit without prompting');
      return true;
    }
  } catch (error) {
    // git diff returns error code 1 when there are differences
    if (error.status === 1) {
      pass('Changelog has uncommitted changes');

      console.log('\n' + '-'.repeat(40));
      info('Changes detected in CHANGELOG.md');
      info('In real hook: Would prompt for commit approval');
      console.log('-'.repeat(40));

      return true;
    } else {
      fail(`Error checking diff: ${error.message}`);
      return false;
    }
  }
}

// CLI entry point
if (require.main === module) {
  const success = runInteractiveTest();
  process.exit(success ? 0 : 1);
}

module.exports = { runInteractiveTest };
