'use strict';
// @owner mais_back_master
// @module playbook-verifier
// @domain github
/**
 * playbook-verifier.js
 * G-14: Verify playbook structure and update verification dates.
 * Node.js built-ins only. CCN <= 10 per function. ASCII 7-bit output.
 */

const fs   = require('fs');
const path = require('path');

// ============================================
// VERIFICATION RULES
// ============================================

const RULES = [
  {
    id:    'step-ids',
    check: content => /STEP-\d{3}/.test(content),
    issue: 'No STEP-NNN identifiers found'
  },
  {
    id:    'verification-date',
    check: content => /Verified\s+\d{4}-\d{2}-\d{2}/.test(content),
    issue: 'No "Verified YYYY-MM-DD" date found'
  },
  {
    id:    'on-failure',
    check: content => /on_failure/.test(content),
    issue: 'No on_failure handlers found'
  }
];

// ============================================
// STEP COUNT
// ============================================

/**
 * Count the number of STEP-NNN identifiers in content.
 * Pure function -- no I/O.
 *
 * @param {string} content
 * @returns {number}
 */
function countSteps(content) {
  const matches = content.match(/STEP-\d{3}/g);
  return matches ? matches.length : 0;
}

// ============================================
// PLAYBOOK VERIFICATION
// ============================================

/**
 * Check if a playbook file has the minimum required structure.
 * Reads file from disk; returns structured result.
 *
 * @param {string} filePath - Absolute path to the playbook .md file
 * @returns {{valid: boolean, issues: string[], stepCount: number, hasVerificationDate: boolean, filePath: string}}
 */
function verifyPlaybook(filePath) {
  if (!fs.existsSync(filePath)) {
    return {
      valid:               false,
      issues:              ['File not found: ' + filePath],
      stepCount:           0,
      hasVerificationDate: false,
      filePath
    };
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const issues  = [];

  for (const rule of RULES) {
    if (!rule.check(content)) {
      issues.push(rule.issue);
    }
  }

  return {
    valid:               issues.length === 0,
    issues,
    stepCount:           countSteps(content),
    hasVerificationDate: /Verified\s+\d{4}-\d{2}-\d{2}/.test(content),
    filePath
  };
}

// ============================================
// DATE UPDATE
// ============================================

/**
 * Update the "Verified YYYY-MM-DD" date in a playbook file to today.
 * Writes the file only when a date pattern is found and updated.
 *
 * @param {string} filePath - Absolute path to the playbook .md file
 * @returns {{updated: boolean, oldDate: string|null, newDate: string|null}}
 */
function updateVerificationDate(filePath) {
  const today = new Date().toISOString().slice(0, 10);

  if (!fs.existsSync(filePath)) {
    return { updated: false, oldDate: null, newDate: today };
  }

  const content     = fs.readFileSync(filePath, 'utf8');
  const datePattern = /(Verified\s+)(\d{4}-\d{2}-\d{2})/;
  const match       = content.match(datePattern);

  if (!match) {
    return { updated: false, oldDate: null, newDate: today };
  }

  const oldDate = match[2];
  if (oldDate === today) {
    return { updated: false, oldDate, newDate: today };
  }

  const updated = content.replace(datePattern, `$1${today}`);
  fs.writeFileSync(filePath, updated, 'utf8');
  return { updated: true, oldDate, newDate: today };
}

// ============================================
// DIRECTORY LISTING
// ============================================

/**
 * List all .md playbook files in a directory.
 * Returns empty array when directory does not exist.
 *
 * @param {string} dir - Absolute path to playbooks directory
 * @returns {string[]} Absolute file paths
 */
function listPlaybooks(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .map(f => path.join(dir, f));
}

// ============================================
// EXPORTS
// ============================================

module.exports = { verifyPlaybook, updateVerificationDate, listPlaybooks };
