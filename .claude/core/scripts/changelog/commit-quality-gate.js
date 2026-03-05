#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Commit Quality Gate - MAIS+ Framework v3.0
 * Validates commit messages according to Conventional Commits
 *
 * Usage:
 *   node commit-quality-gate.js <commit-file>
 *   node commit-quality-gate.js .git/COMMIT_EDITMSG
 */

const fs = require('fs');
const path = require('path');
const { validateCommitMessage, VALID_TYPES } = require('./common');

// Exit codes
const EXIT_CODES = {
  SUCCESS: 0,
  INVALID_FORMAT: 1,
  SUBJECT_TOO_SHORT: 2,
  SUBJECT_TOO_LONG: 3,
  BODY_LINE_TOO_LONG: 4,
  FORBIDDEN_PATTERN: 5,
  EMPTY_COMMIT: 6
};

function printError(errors) {
  const width = 76;
  console.error('');
  console.error('='.repeat(width));
  console.error('  [X] COMMIT MESSAGE QUALITY GATE');
  console.error('='.repeat(width));
  console.error('');
  errors.forEach(err => console.error(`  ${err}`));
  console.error('');
  console.error('-'.repeat(width));
  console.error('[TIP] Use git commit --amend to fix your message');
  console.error('='.repeat(width));
  console.error('');
}

function printSuccess() {
  console.log('[OK] Commit message validation passed');
}

function main() {
  // Get commit file path
  const commitFile = process.argv[2] || process.env.GIT_COMMIT_MSG_FILE || '.git/COMMIT_EDITMSG';

  // Read commit message
  let message;
  try {
    message = fs.readFileSync(commitFile, 'utf-8');
  } catch (error) {
    console.error(`Error reading commit file: ${error.message}`);
    process.exit(EXIT_CODES.INVALID_FORMAT);
  }

  // Validate
  const result = validateCommitMessage(message);

  if (!result.valid) {
    printError(result.errors);
    process.exit(EXIT_CODES.INVALID_FORMAT);
  }

  if (process.env.COMMIT_QC_VERBOSE) {
    printSuccess();
  }

  process.exit(EXIT_CODES.SUCCESS);
}

main();
