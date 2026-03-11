'use strict';
// @owner mais_back_master
// @module issue-triager
// @domain github
/**
 * issue-triager.js — Pure domain logic for GitHub issue triage.
 * NO API calls. NO side effects. Pure functions only.
 *
 * Exports:
 *   KEYWORD_MAP   - mapping of keywords to priorities
 *   triageIssue(issue) -> { priority, suggestedLabels, confidence, reason }
 *   scoreIssue(issue)  -> number 0-100 (urgency score)
 */

// ============================================================
// KEYWORD MAP
// ============================================================

/**
 * Maps keyword groups to priority levels.
 * Keys are priority strings; values are arrays of keywords (lowercase).
 */
const KEYWORD_MAP = {
  P0: ['crash', 'down', 'critical', 'urgent', 'outage', 'data loss', 'security breach'],
  P1: ['error', 'fail', 'broken', 'bug', 'exception', 'regression', 'not working'],
  P2: ['slow', 'performance', 'improve', 'optimize', 'latency', 'timeout'],
  P3: []
};

// Label suggestion rules: keyword -> label
const LABEL_KEYWORD_MAP = {
  'crash':     'bug',
  'down':      'bug',
  'bug':       'bug',
  'error':     'bug',
  'fail':      'bug',
  'broken':    'bug',
  'exception': 'bug',
  'regression':'bug',
  'slow':      'performance',
  'performance':'performance',
  'optimize':  'performance',
  'latency':   'performance',
  'improve':   'enhancement',
  'feature':   'enhancement',
  'request':   'enhancement',
  'add':       'enhancement',
  'doc':       'documentation',
  'docs':      'documentation',
  'readme':    'documentation',
  'typo':      'documentation',
  'security':  'security',
  'urgent':    'priority:high',
  'critical':  'priority:high',
};

// ============================================================
// PURE HELPERS
// ============================================================

/**
 * Extract lowercased combined text from issue title + body.
 * @param {object} issue - GitHub issue object
 * @returns {string}
 */
function extractText(issue) {
  const title = (issue && issue.title) ? String(issue.title) : '';
  const body = (issue && issue.body) ? String(issue.body) : '';
  return (title + ' ' + body).toLowerCase();
}

/**
 * Determine priority from text by scanning KEYWORD_MAP groups.
 * Returns the highest-priority match found, or 'P3' as fallback.
 *
 * @param {string} text - lowercased combined text
 * @returns {{ priority: string, matchedKeyword: string|null }}
 */
function determinePriority(text) {
  const priorityOrder = ['P0', 'P1', 'P2'];
  for (const priority of priorityOrder) {
    const keywords = KEYWORD_MAP[priority];
    for (const kw of keywords) {
      if (text.includes(kw)) {
        return { priority, matchedKeyword: kw };
      }
    }
  }
  return { priority: 'P3', matchedKeyword: null };
}

/**
 * Build suggested label list from text content (deduped).
 * @param {string} text
 * @returns {string[]}
 */
function buildSuggestedLabels(text) {
  const labelsSet = new Set();
  for (const [kw, label] of Object.entries(LABEL_KEYWORD_MAP)) {
    if (text.includes(kw)) {
      labelsSet.add(label);
    }
  }
  return Array.from(labelsSet);
}

/**
 * Calculate confidence score (0-100) based on keyword match strength.
 * Multiple matches increase confidence.
 *
 * @param {string} text
 * @param {string} priority
 * @param {string|null} matchedKeyword
 * @returns {number}
 */
function calculateConfidence(text, priority, matchedKeyword) {
  if (priority === 'P3' && !matchedKeyword) {
    return 40; // default fallback, low confidence
  }

  let confidence = 60; // base if a keyword was found

  // Additional matches in P0/P1 keywords increase confidence
  const highPriorityKeywords = [...KEYWORD_MAP.P0, ...KEYWORD_MAP.P1];
  const matchCount = highPriorityKeywords.filter(kw => text.includes(kw)).length;
  confidence += Math.min(matchCount * 10, 35);

  // Body content present increases confidence
  if (text.length > 100) confidence += 5;

  return Math.min(confidence, 100);
}

// ============================================================
// MAIN EXPORTS
// ============================================================

/**
 * Triage a GitHub issue and return structured priority recommendation.
 * Pure function — no API calls, no mutations.
 *
 * @param {object} issue - GitHub issue object with title and body fields
 * @returns {{
 *   priority: 'P0'|'P1'|'P2'|'P3',
 *   suggestedLabels: string[],
 *   confidence: number,
 *   reason: string
 * }}
 */
function triageIssue(issue) {
  const text = extractText(issue);
  const { priority, matchedKeyword } = determinePriority(text);
  const suggestedLabels = buildSuggestedLabels(text);
  const confidence = calculateConfidence(text, priority, matchedKeyword);

  const reason = matchedKeyword
    ? `Keyword "${matchedKeyword}" matched ${priority} pattern`
    : 'No high-priority keywords detected; defaulting to P3';

  return {
    priority,
    suggestedLabels,
    confidence,
    reason
  };
}

/**
 * Score an issue for urgency on a 0-100 scale.
 * Higher score = more urgent.
 * Pure function — no API calls, no mutations.
 *
 * @param {object} issue - GitHub issue object
 * @returns {number} 0-100 urgency score
 */
function scoreIssue(issue) {
  const text = extractText(issue);
  const { priority } = determinePriority(text);

  const baseScores = { P0: 90, P1: 65, P2: 35, P3: 10 };
  let score = baseScores[priority] || 10;

  // Boost for multiple high-priority keywords
  const highKeywords = [...KEYWORD_MAP.P0, ...KEYWORD_MAP.P1];
  const extraMatches = highKeywords.filter(kw => text.includes(kw)).length;
  score = Math.min(score + extraMatches * 3, 100);

  return score;
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  KEYWORD_MAP,
  triageIssue,
  scoreIssue
};
