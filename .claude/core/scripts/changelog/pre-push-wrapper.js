#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Changelog Pre-Push Wrapper - Windows Compatible
 *
 * Run this manually before push, or integrate with Git GUI clients.
 * This is an alternative to the bash hook for Windows environments.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const readline = require('readline');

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

function info(msg) { log(colors.blue, '[INFO]', msg); }
function pass(msg) { log(colors.green, '[OK]', msg); }
function warn(msg) { log(colors.yellow, '[WARN]', msg); }

async function promptUser(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer || 'Y');
    });
  });
}

async function runPrePush() {
  console.log(colors.cyan + '\n=== MAIS+ Changelog Pre-Push Check ===' + colors.reset);

  const changelogPath = path.join(process.cwd(), '.claude', 'CHANGELOG.md');
  const generatorPath = path.join(
    process.cwd(),
    '.claude',
    'core',
    'scripts',
    'changelog',
    'generate.js'
  );

  // Step 1: Run generator
  info('Running changelog generator...');
  try {
    execSync(`node "${generatorPath}"`, {
      stdio: 'pipe',
      cwd: process.cwd()
    });
    pass('Changelog generated');
  } catch (error) {
    warn(`Generator warning: ${error.message}`);
  }

  // Step 2: Check for changes
  info('Checking for changes...');
  try {
    execSync(`git diff --quiet "${changelogPath}"`, {
      stdio: 'pipe'
    });
    info('No changelog changes detected');
    return 0;
  } catch (error) {
    // Has changes
    pass('Changelog has been updated');

    // Step 3: Show diff
    console.log('\n' + colors.cyan + '--- Changes ---' + colors.reset);
    try {
      const diff = execSync(`git diff --stat "${changelogPath}"`, {
        encoding: 'utf8'
      });
      console.log(diff);
    } catch (e) { console.warn('[WARN][pre-push-wrapper]', e.message || String(e)); }

    // Step 4: Prompt for commit
    console.log('');
    const answer = await promptUser('Commit generated changelog? [Y/n]: ');

    if (answer.toLowerCase() !== 'n') {
      info('Adding to git...');
      execSync(`git add "${changelogPath}"`, { stdio: 'pipe' });

      info('Committing...');
      execSync(
        'git commit -m "chore: update changelog [auto-generated]\\n\\nCo-Authored-By: MAIS+ Framework <noreply@mais.ai>"',
        { stdio: 'inherit' }
      );

      pass('Changelog committed successfully!');
      console.log('');
      return 0;
    } else {
      warn('Skipping changelog commit');
      warn('Push will continue without changelog update');
      return 0;
    }
  }
}

// CLI entry point
if (require.main === module) {
  runPrePush()
    .then(exitCode => process.exit(exitCode))
    .catch(err => {
      console.error(colors.red + '[ERROR]' + colors.reset, err.message);
      process.exit(1);
    });
}

module.exports = { runPrePush };
