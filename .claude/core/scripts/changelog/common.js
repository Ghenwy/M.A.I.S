#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * Common utilities for changelog scripts
 * MAIS+ Framework - Changelog Skill v3.0
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Categories with emoji
const CATEGORIES = {
  feat: { emoji: '*', name: 'NEW' },
  fix: { emoji: '!', name: 'FIX' },
  refactor: { emoji: '?', name: 'REFACTOR' },
  docs: { emoji: '#', name: 'DOCS' },
  style: { emoji: '$', name: 'STYLE' },
  test: { emoji: '+', name: 'TEST' },
  chore: { emoji: '~', name: 'CHORE' },
  perf: { emoji: '^', name: 'PERF' }
};

// Valid commit types
const VALID_TYPES = new Set(['feat', 'fix', 'refactor', 'docs', 'style', 'test', 'chore', 'perf', 'build', 'ci', 'revert']);

// Breaking change patterns
const BREAKING_PATTERN = /BREAKING CHANGE:/i;
const BREAKING_EXCLAMATION = /(feat|fix|refactor|perf|test|chore|docs|style)!/i;

// Forbidden patterns in commits
const FORBIDDEN_PATTERNS = [
  /fix\s+fix/i,
  /\bwip\b/i,
  /\btmp\b/i,
  /\btodo\b/i,
  /xxxx+/i,
  /aaaa+/i,
  /test\s+test/i
];

// Limits
const MIN_SUBJECT_LENGTH = 10;
const MAX_SUBJECT_LENGTH = 72;
const MAX_BODY_LINE_LENGTH = 72;
const MAX_LINES = 1000;
const MAX_DETAIL_DAYS = 7;
const MAX_MEDIUM_DAYS = 30;

/**
 * @owner mais_ops_docs_one
 * Get git commits using git log
 * @param {Object} options - Filter options
 * @returns {Array} Array of commit objects
 */
function getGitCommits(options = {}) {
  const { since, until, fromRef, toRef = 'HEAD', limit } = options;

  // Windows-compatible git log command with proper escaping
  let gitCmd = 'git log --all --pretty=format:"%H|%ai|%an|%s" --reverse';

  if (fromRef && toRef) {
    gitCmd = `git log "${fromRef}..${toRef}" --pretty=format:"%H|%ai|%an|%s" --reverse`;
  }

  if (limit) {
    gitCmd += ` -n ${limit}`;
  }

  try {
    const output = execSync(gitCmd, { encoding: 'utf-8', maxBuffer: 10 * 1024 * 1024 });
    const lines = output.trim().split('\n').filter(Boolean);

    return lines.map(line => {
      // Remove surrounding quotes if present (Windows artifact)
      const cleanLine = line.replace(/^"|"$/g, '');
      const parts = cleanLine.split('|');
      if (parts.length >= 4) {
        return {
          hash: parts[0].substring(0, 8),
          date: parts[1],
          author: parts[2],
          subject: parts.slice(3).join('|')
        };
      }
      return null;
    }).filter(Boolean);
  } catch (error) {
    console.error('Error getting git commits:', error.message);
    return [];
  }
}

/**
 * @owner mais_ops_docs_one
 * Parse a conventional commit subject
 * @param {string} subject - Commit subject
 * @returns {Object} Parsed result with type, scope, description
 */
function parseConventionalCommit(subject) {
  const result = { type: null, scope: null, description: subject, isValid: false };

  if (!subject) return result;

  // Format: type(scope): description or type: description
  const match = subject.match(/^(\w+)(?:\(([^)]+)\))?:\s*(.+)$/);

  if (match) {
    const [, type, scope, description] = match;
    if (VALID_TYPES.has(type)) {
      result.type = type;
      result.scope = scope || null;
      result.description = description;
      result.isValid = true;
    }
  }

  return result;
}

/**
 * @owner mais_ops_docs_one
 * Categorize a commit by its subject
 * @param {string} subject - Commit subject
 * @returns {Object} Category info with emoji and name
 */
function categorizeCommit(subject) {
  const parsed = parseConventionalCommit(subject);

  if (parsed.isValid && CATEGORIES[parsed.type]) {
    return { ...CATEGORIES[parsed.type], type: parsed.type };
  }

  return { emoji: '=', name: 'OTHER', type: 'other' };
}

/**
 * @owner mais_ops_docs_one
 * Detect if commit is a breaking change
 * @param {Object} commit - Commit object with subject and optional body
 * @returns {boolean}
 */
function isBreakingChange(commit) {
  const subject = commit.subject || '';
  const body = commit.body || '';
  return BREAKING_PATTERN.test(body) || BREAKING_EXCLAMATION.test(subject);
}

/**
 * @owner mais_ops_docs_one
 * Validate a commit message
 * @param {string} message - Full commit message
 * @returns {Object} Validation result
 */
function validateCommitMessage(message) {
  const errors = [];

  if (!message || !message.trim()) {
    return { valid: false, errors: ['Commit message is empty'] };
  }

  // Split into header and body
  const lines = message.split('\n');
  const header = lines[0].trim();
  const body = lines.slice(1).join('\n').trim();

  // Validate format
  const parsed = parseConventionalCommit(header);
  if (!parsed.isValid) {
    errors.push(`Invalid format. Expected: type(scope): subject or type: subject`);
    errors.push(`Valid types: ${[...VALID_TYPES].join(', ')}`);
    return { valid: false, errors };
  }

  // Validate subject length
  const subjectLen = parsed.description.length;
  if (subjectLen < MIN_SUBJECT_LENGTH) {
    errors.push(`Subject too short (${subjectLen} chars). Minimum: ${MIN_SUBJECT_LENGTH}`);
  }
  if (subjectLen > MAX_SUBJECT_LENGTH) {
    errors.push(`Subject too long (${subjectLen} chars). Maximum: ${MAX_SUBJECT_LENGTH}`);
  }

  // Validate body line lengths
  if (body) {
    const bodyLines = body.split('\n');
    bodyLines.forEach((line, i) => {
      if (line.length > MAX_BODY_LINE_LENGTH) {
        errors.push(`Body line ${i + 1} too long (${line.length} chars). Maximum: ${MAX_BODY_LINE_LENGTH}`);
      }
    });
  }

  // Check forbidden patterns
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(message)) {
      errors.push(`Forbidden pattern found: ${pattern.source}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * @owner mais_ops_docs_one
 * Calculate stats from commits
 * @param {Array} commits - Array of commit objects
 * @returns {Object} Stats object
 */
function calculateStats(commits) {
  const stats = {
    total: commits.length,
    byCategory: {},
    breaking: 0,
    lastDate: null
  };

  Object.keys(CATEGORIES).forEach(type => {
    stats.byCategory[CATEGORIES[type].name] = 0;
  });
  stats.byCategory.OTHER = 0;

  commits.forEach(commit => {
    const cat = categorizeCommit(commit.subject);
    stats.byCategory[cat.name] = (stats.byCategory[cat.name] || 0) + 1;

    if (isBreakingChange(commit)) {
      stats.breaking++;
    }

    if (commit.date) {
      stats.lastDate = commit.date;
    }
  });

  return stats;
}

/**
 * @owner mais_ops_docs_one
 * Get repository root path
 * @returns {string}
 */
function getRepoRoot() {
  try {
    return execSync('git rev-parse --show-toplevel', { encoding: 'utf-8' }).trim();
  } catch {
    return process.cwd();
  }
}

/**
 * @owner mais_ops_docs_one
 * Get framework root (parent of .claude)
 * @returns {string}
 */
function getFrameworkRoot() {
  return path.resolve(__dirname, '../../../..');
}

/**
 * @owner mais_ops_docs_one
 * Format date for display (Spanish format)
 * @param {string} dateStr - ISO date string
 * @returns {string}
 */
function formatDate(dateStr) {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

/**
 * @owner mais_ops_docs_one
 * Format date short (DD/MM - Spanish format)
 * @param {string} dateStr - ISO date string
 * @returns {string}
 */
function formatDateShort(dateStr) {
  try {
    const date = new Date(dateStr);
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  } catch {
    return dateStr;
  }
}

module.exports = {
  CATEGORIES,
  VALID_TYPES,
  BREAKING_PATTERN,
  BREAKING_EXCLAMATION,
  FORBIDDEN_PATTERNS,
  MIN_SUBJECT_LENGTH,
  MAX_SUBJECT_LENGTH,
  MAX_BODY_LINE_LENGTH,
  MAX_LINES,
  MAX_DETAIL_DAYS,
  MAX_MEDIUM_DAYS,
  getGitCommits,
  parseConventionalCommit,
  categorizeCommit,
  isBreakingChange,
  validateCommitMessage,
  calculateStats,
  getRepoRoot,
  getFrameworkRoot,
  formatDate,
  formatDateShort
};
