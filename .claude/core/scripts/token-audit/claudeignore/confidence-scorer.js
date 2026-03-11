#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * confidence-scorer.js - Pattern Confidence Scoring
 * MAIS+ Framework v10.3.2
 *
 * Purpose: Score patterns based on reliability and usefulness
 *
 * Usage:
 *   const { scorePattern, scoreAll } = require('./confidence-scorer');
 *   const score = scorePattern('node_modules/', evidence);
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');

const { fileExists } = require('../../shared/file-utils');
const { getProjectRoot } = require('../../shared/project-root');

/**
 * Scoring weights
 */
const WEIGHTS = {
  frequency: 0.4,      // How often pattern appears
  location: 0.3,       // Where pattern is located
  type: 0.2,           // Type of file/directory
  size: 0.1            // Estimated size impact
};

/**
 * Known high-confidence patterns
 */
const HIGH_CONFIDENCE_PATTERNS = [
  'node_modules/',
  'dist/',
  'build/',
  '.next/',
  '.nuxt/',
  '.claude/Framework/cache/',
  '.claude/Framework/logs/',
  '.claude/Framework/temp/',
  'coverage/',
  '*.log',
  '*.toon',
  '.env.local',
  '.env.*.local'
];

/**
 * Known medium-confidence patterns
 */
const MEDIUM_CONFIDENCE_PATTERNS = [
  'out/',
  '.cache/',
  'tmp/',
  'temp/',
  '.vscode/',
  '.idea/',
  'test-results/',
  '*.sqlite',
  '*.db',
  '.DS_Store',
  'Thumbs.db'
];

/**
 * Score a single pattern
 */
function scorePattern(pattern, evidence = {}) {
  let score = 0.5; // Base score
  const factors = [];

  // Factor 1: Known pattern bonus
  if (HIGH_CONFIDENCE_PATTERNS.some(p => pattern.includes(p) || p.includes(pattern))) {
    score += 0.3;
    factors.push({ name: 'known_high', value: 0.3 });
  } else if (MEDIUM_CONFIDENCE_PATTERNS.some(p => pattern.includes(p) || p.includes(pattern))) {
    score += 0.15;
    factors.push({ name: 'known_medium', value: 0.15 });
  }

  // Factor 2: Frequency (how many times pattern appears)
  if (evidence.count && evidence.count > 0) {
    const freqBonus = Math.min(evidence.count * 0.05, 0.2);
    score += freqBonus;
    factors.push({ name: 'frequency', value: freqBonus });
  }

  // Factor 3: Location (root-level patterns are more reliable)
  if (pattern.includes('/') && !pattern.includes('*')) {
    const parts = pattern.split('/').filter(p => p);
    if (parts.length === 1) {
      score += 0.1;
      factors.push({ name: 'root_level', value: 0.1 });
    } else if (parts.length === 2 && parts[0] === '.claude') {
      score += 0.15;
      factors.push({ name: 'claude_framework', value: 0.15 });
    }
  }

  // Factor 4: Type (directories are more reliable than wildcards)
  if (pattern.endsWith('/')) {
    score += 0.1;
    factors.push({ name: 'directory', value: 0.1 });
  } else if (pattern.startsWith('*.') || pattern.includes('*')) {
    score -= 0.05;
    factors.push({ name: 'wildcard', value: -0.05 });
  }

  // Factor 5: Size impact (MAIS+ patterns have high impact)
  if (pattern.includes('.claude/Framework')) {
    score += 0.2;
    factors.push({ name: 'mais_framework', value: 0.2 });
  } else if (pattern === 'node_modules/') {
    score += 0.25;
    factors.push({ name: 'node_modules', value: 0.25 });
  } else if (pattern.includes('dist/') || pattern.includes('build/')) {
    score += 0.15;
    factors.push({ name: 'build_output', value: 0.15 });
  }

  // Factor 6: Evidence from filesystem
  if (evidence.exists) {
    score += 0.1;
    factors.push({ name: 'exists', value: 0.1 });
  }

  if (evidence.size && evidence.size > 1000000) { // > 1MB
    score += 0.15;
    factors.push({ name: 'large_size', value: 0.15 });
  }

  // Clamp score
  score = Math.max(0, Math.min(1, score));

  // Determine tier
  let tier = 'low';
  if (score >= 0.8) tier = 'high';
  else if (score >= 0.5) tier = 'medium';

  return {
    pattern,
    score: Math.round(score * 1000) / 1000,
    tier,
    factors,
    recommendation: getRecommendation(score, tier)
  };
}

/**
 * Score all patterns
 */
function scoreAll(patterns, evidenceMap = {}) {
  const results = [];

  for (const pattern of patterns) {
    const evidence = evidenceMap[pattern] || {};
    const scored = scorePattern(pattern, evidence);
    results.push(scored);
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  return {
    patterns: results,
    high_confidence: results.filter(r => r.tier === 'high'),
    medium_confidence: results.filter(r => r.tier === 'medium'),
    low_confidence: results.filter(r => r.tier === 'low'),
    summary: {
      total: results.length,
      high: results.filter(r => r.tier === 'high').length,
      medium: results.filter(r => r.tier === 'medium').length,
      low: results.filter(r => r.tier === 'low').length
    }
  };
}

/**
 * Get recommendation based on score
 */
function getRecommendation(score, tier) {
  if (tier === 'high') {
    return {
      action: 'include',
      reason: 'High confidence pattern, always include',
      priority: 'critical'
    };
  } else if (tier === 'medium') {
    return {
      action: 'include',
      reason: 'Medium confidence, include with comment',
      priority: 'high'
    };
  } else {
    return {
      action: 'optional',
      reason: 'Low confidence, include only with --aggressive',
      priority: 'low'
    };
  }
}

/**
 * Build evidence map for patterns
 */
function buildEvidenceMap(patterns, projectRoot = getProjectRoot()) {
  const evidenceMap = {};

  for (const pattern of patterns) {
    const evidence = {
      exists: false,
      count: 0,
      size: 0,
      type: 'unknown'
    };

    if (pattern.endsWith('/')) {
      // Directory pattern
      const dirPath = path.join(projectRoot, pattern.slice(0, -1));

      if (fs.existsSync(dirPath)) {
        evidence.exists = true;
        evidence.type = 'directory';

        try {
          const stat = fs.statSync(dirPath);
          evidence.size = stat.size || 0;

          // Count files in directory
          if (stat.isDirectory()) {
            try {
              const files = fs.readdirSync(dirPath);
              evidence.count = files.length;
            } catch (e) {
              // Can't read directory
            }
          }
        } catch (e) {
          // Can't stat
        }
      }
    } else if (pattern.includes('*')) {
      // Wildcard pattern - try to find matches
      try {
        const regex = new RegExp('^' + pattern.replace(/\*/g, '.*').replace(/\./g, '\\.') + '$');
        const files = fs.readdirSync(projectRoot);
        const matches = files.filter(f => regex.test(f));

        if (matches.length > 0) {
          evidence.exists = true;
          evidence.count = matches.length;
          evidence.type = 'wildcard';

          // Get total size
          for (const file of matches) {
            try {
              const filePath = path.join(projectRoot, file);
              const stat = fs.statSync(filePath);
              evidence.size += stat.size;
            } catch (e) {
              // Can't stat
            }
          }
        }
      } catch (e) {
        // Can't read directory
      }
    } else {
      // Specific file pattern
      const filePath = path.join(projectRoot, pattern);
      if (fs.existsSync(filePath)) {
        evidence.exists = true;
        evidence.type = 'file';

        try {
          const stat = fs.statSync(filePath);
          evidence.size = stat.size;
        } catch (e) {
          // Can't stat
        }
      }
    }

    evidenceMap[pattern] = evidence;
  }

  return evidenceMap;
}

/**
 * Filter patterns by confidence threshold
 */
function filterByThreshold(scoredResults, threshold = 0.5) {
  return scoredResults.patterns.filter(p => p.score >= threshold);
}

/**
 * Get only high confidence patterns
 */
function getHighConfidence(scoredResults) {
  return scoredResults.patterns.filter(p => p.tier === 'high');
}

/**
 * Get patterns with comments ready for .claudeignore
 */
function getPatternsForIgnore(scoredResults, options = {}) {
  const {
    includeLow = false,
    comments = true
  } = options;

  const lines = [];

  for (const scored of scoredResults.patterns) {
    const shouldInclude = scored.tier === 'high' ||
                         scored.tier === 'medium' ||
                         (includeLow && scored.tier === 'low');

    if (shouldInclude) {
      if (comments && scored.tier !== 'high') {
        lines.push(`# ${scored.pattern} # ${scored.recommendation.reason}`);
      } else {
        lines.push(scored.pattern);
      }
    }
  }

  return lines;
}

module.exports = {
  scorePattern,
  scoreAll,
  buildEvidenceMap,
  filterByThreshold,
  getHighConfidence,
  getPatternsForIgnore,
  getRecommendation
};
