#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * token-audit-integration.js - Integration for Smart .claudeignore Generator
 * MAIS+ Framework v10.3.2
 *
 * This module provides the integration layer for the smart .claudeignore generator.
 * It's designed to be imported by token-audit.js to add the generate-ignore subcommand.
 *
 * Usage:
 *   const { generateIgnore } = require('./token-audit-integration');
 *   const result = generateIgnore(args);
 *
 * @version 1.0.0
 * @license MIT
 */

const { getProjectRoot } = require('../shared/project-root');

/**
 * P6: Generate .claudeignore
 */
function generateIgnore(args) {
  const { analyze } = require('./claudeignore/pattern-analyzer');
  const { generate, generateAndApply } = require('./claudeignore/ignore-generator');
  const { scoreAll, buildEvidenceMap } = require('./claudeignore/confidence-scorer');

  const root = getProjectRoot();
  const result = {
    project_root: root,
    mode: 'preview',
    patterns_detected: 0,
    patterns_generated: 0,
    high_confidence: 0,
    medium_confidence: 0,
    low_confidence: 0
  };

  try {
    // Analyze project
    const analysis = analyze(root);

    if (analysis.error) {
      result.error = analysis.error;
      return result;
    }

    result.frameworks = analysis.frameworks;
    result.directories_found = analysis.directories.length;
    result.mais_patterns_found = analysis.mais_patterns.length;

    // Extract patterns
    const patterns = analysis.recommended_patterns || [];
    result.patterns_detected = patterns.length;

    // Score patterns
    const evidenceMap = buildEvidenceMap(patterns, root);
    const scored = scoreAll(patterns, evidenceMap);

    result.high_confidence = scored.summary.high;
    result.medium_confidence = scored.summary.medium;
    result.low_confidence = scored.summary.low;

    // Determine mode
    let mode = 'preview';
    if (args.apply) mode = 'apply';
    else if (args.append) mode = 'append';

    result.mode = mode;

    // Generate content
    const options = {
      mode: mode,
      includeBase: true,
      aggressive: args.aggressive || false
    };

    if (mode === 'preview') {
      const content = generate(patterns, options);
      result.content = content;
      result.patterns_generated = content.split('\n').filter(l => l.trim() && !l.startsWith('#')).length;
      result.preview_lines = content.split('\n').length;

      // In preview mode, show first 50 lines
      result.preview = content.split('\n').slice(0, 50).join('\n');
      if (content.split('\n').length > 50) {
        result.preview += '\n... (truncated)';
      }
    } else {
      // Apply mode
      const applyResult = generateAndApply(patterns, root, options);
      result.success = applyResult.success;
      result.file_path = applyResult.path;
      result.backup = applyResult.backup;
      result.patterns_generated = applyResult.lines;

      if (!applyResult.success) {
        result.error = 'Failed to generate .claudeignore';
      }
    }

    result.recommendations = [
      `Review generated patterns (${result.patterns_generated} total)`,
      `High confidence: ${result.high_confidence}, Medium: ${result.medium_confidence}`,
      mode === 'preview' ? 'Use --apply to write to file' : 'File written successfully'
    ];

  } catch (e) {
    result.error = e.message;
    result.stack = args.verbose ? e.stack : undefined;
  }

  return result;
}

module.exports = {
  generateIgnore
};
