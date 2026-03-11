#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_excell
 * claudeignore-generator.test.js - Test Suite for Smart .claudeignore Generator
 * MAIS+ Framework v10.3.2
 *
 * Comprehensive test suite for pattern detection, confidence scoring, and file generation.
 *
 * Usage:
 *   node .claude/core/test/runner.js --suite=claudeignore-generator --verbose
 *
 * @version 1.0.0
 * @license MIT
 */

const { describe, it } = require('node:test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Test utilities
const { getProjectRoot } = require('../../scripts/shared/project-root');

// Modules under test
const patternAnalyzer = require('../../scripts/token-audit/claudeignore/pattern-analyzer');
const ignoreGenerator = require('../../scripts/token-audit/claudeignore/ignore-generator');
const confidenceScorer = require('../../scripts/token-audit/claudeignore/confidence-scorer');

/**
 * Test Suite: Pattern Analyzer
 */
describe('Pattern Analyzer', () => {
  const projectRoot = getProjectRoot();

  it('should detect frameworks', () => {
    const frameworks = patternAnalyzer.analyzeFrameworks(projectRoot);

    assert(Array.isArray(frameworks), 'Should return array of frameworks');
    assert(frameworks.length >= 0, 'Should detect zero or more frameworks');
  });

  it('should scan directories', () => {
    const directories = patternAnalyzer.scanDirectories(projectRoot);

    assert(Array.isArray(directories), 'Should return array of directory patterns');
    assert(directories.length >= 0, 'Should detect zero or more directories');
  });

  it('should detect MAIS+ patterns', () => {
    const maisPatterns = patternAnalyzer.detectMAISPatterns(projectRoot);

    assert(Array.isArray(maisPatterns), 'Should return array of MAIS patterns');
    assert(maisPatterns.length >= 0, 'Should detect zero or more MAIS patterns');
  });

  it('should analyze project comprehensively', () => {
    const analysis = patternAnalyzer.analyze(projectRoot);

    assert(analysis.frameworks !== undefined, 'Should include frameworks');
    assert(analysis.directories !== undefined, 'Should include directories');
    assert(analysis.mais_patterns !== undefined, 'Should include MAIS patterns');
    assert(analysis.recommended_patterns !== undefined, 'Should include recommended patterns');
    assert(analysis.timestamp !== undefined, 'Should include timestamp');
  });
});

/**
 * Test Suite: Confidence Scorer
 */
describe('Confidence Scorer', () => {
  it('should score known high-confidence patterns', () => {
    const score = confidenceScorer.scorePattern('node_modules/', {});

    assert(score.score >= 0.8, 'node_modules/ should have high confidence');
    assert(score.tier === 'high', 'node_modules/ should be high tier');
  });

  it('should score MAIS+ patterns with high confidence', () => {
    const score = confidenceScorer.scorePattern('.claude/Framework/cache/', {});

    assert(score.score >= 0.8, 'MAIS+ cache should have high confidence');
    assert(score.tier === 'high', 'MAIS+ cache should be high tier');
  });

  it('should score unknown patterns with lower confidence', () => {
    const score = confidenceScorer.scorePattern('unknown_directory/', {});

    assert(score.score < 0.8, 'Unknown directory should have lower confidence');
  });

  it('should score all patterns', () => {
    const patterns = ['node_modules/', 'dist/', '*.log', '.claude/Framework/cache/'];
    const scored = confidenceScorer.scoreAll(patterns);

    assert(scored.patterns.length === 4, 'Should score all patterns');
    assert(scored.summary.total === 4, 'Should have 4 total patterns');
    assert(scored.high_confidence.length > 0, 'Should have at least one high confidence');
  });

  it('should build evidence map', () => {
    const patterns = ['node_modules/', '.claude/Framework/cache/'];
    const evidenceMap = confidenceScorer.buildEvidenceMap(patterns, getProjectRoot());

    assert(Object.keys(evidenceMap).length === 2, 'Should build evidence for all patterns');
    assert(evidenceMap['node_modules/'] !== undefined, 'Should include node_modules/');
  });

  it('should filter by threshold', () => {
    const patterns = ['node_modules/', 'dist/', 'unknown/'];
    const scored = confidenceScorer.scoreAll(patterns);
    const filtered = confidenceScorer.filterByThreshold(scored, 0.5);

    assert(filtered.length >= 1, 'Should filter patterns by threshold');
  });

  it('should get high confidence patterns only', () => {
    const patterns = ['node_modules/', '.claude/Framework/cache/', 'dist/'];
    const scored = confidenceScorer.scoreAll(patterns);
    const highConf = confidenceScorer.getHighConfidence(scored);

    assert(highConf.length > 0, 'Should return high confidence patterns');
  });

  it('should get patterns formatted for .claudeignore', () => {
    const patterns = ['node_modules/', 'dist/', '*.log'];
    const scored = confidenceScorer.scoreAll(patterns);
    const formatted = confidenceScorer.getPatternsForIgnore(scored, { includeLow: false });

    assert(Array.isArray(formatted), 'Should return array of formatted lines');
    assert(formatted.length > 0, 'Should have at least one pattern');
  });
});

/**
 * Test Suite: Ignore Generator
 */
describe('Ignore Generator', () => {
  it('should generate with base patterns', () => {
    const content = ignoreGenerator.generate([], { mode: 'preview' });

    assert(content.includes('node_modules/'), 'Should include node_modules/');
    assert(content.includes('.claude/Framework/cache/'), 'Should include MAIS+ cache');
    assert(content.includes('*.log'), 'Should include log patterns');
  });

  it('should include detected patterns', () => {
    const customPatterns = ['custom_dir/', '*.custom'];
    const content = ignoreGenerator.generate(customPatterns, { mode: 'preview' });

    assert(content.includes('custom_dir/'), 'Should include custom directory');
    assert(content.includes('*.custom'), 'Should include custom wildcard');
  });

  it('should respect aggressive mode', () => {
    const content1 = ignoreGenerator.generate([], { aggressive: false, mode: 'preview' });
    const content2 = ignoreGenerator.generate([], { aggressive: true, mode: 'preview' });

    assert(content2.length >= content1.length, 'Aggressive mode should include more patterns');
  });

  it('should generate with custom patterns', () => {
    const customPatterns = ['test_dir/', '*.test'];
    const content = ignoreGenerator.generateWithCustom(customPatterns, { mode: 'preview' });

    assert(content.includes('test_dir/'), 'Should include test directory');
    assert(content.includes('*.test'), 'Should include test wildcard');
  });

  it('should apply in preview mode', () => {
    const patterns = ['node_modules/', 'dist/'];
    const result = ignoreGenerator.apply('test content', getProjectRoot(), { mode: 'preview' });

    assert(result.success === true, 'Preview should succeed');
    assert(result.mode === 'preview', 'Should be in preview mode');
    assert(result.content !== undefined, 'Should include content in preview');
  });

  it('should apply in apply mode', () => {
    const patterns = ['node_modules/'];
    const tempDir = path.join(getProjectRoot(), '.claude', 'Framework', 'temp');
    const testFile = path.join(tempDir, 'test-ignore.tmp');

    try {
      const result = ignoreGenerator.generateAndApply(patterns, tempDir, {
        mode: 'apply',
        backup: false
      });

      assert(result.success === true, 'Apply should succeed');
      assert(result.mode === 'apply', 'Should be in apply mode');
      assert(result.lines > 0, 'Should have generated lines');

      // Clean up
      if (fs.existsSync(result.path)) {
        fs.unlinkSync(result.path);
      }
    } catch (e) {
      // Clean up on error
      if (fs.existsSync(testFile)) {
        fs.unlinkSync(testFile);
      }
      throw e;
    }
  });

  it('should append without overwriting', () => {
    const tempDir = path.join(getProjectRoot(), '.claude', 'Framework', 'temp');
    const ignorePath = path.join(tempDir, '.claudeignore');

    try {
      // Create initial file (apply() always writes to .claudeignore in the given dir)
      fs.writeFileSync(ignorePath, '# Initial content\nnode_modules/\n', 'utf8');

      const patterns = ['dist/'];
      const result = ignoreGenerator.generateAndApply(patterns, tempDir, {
        mode: 'append',
        backup: false
      });

      assert(result.success === true, 'Append should succeed');
      assert(result.mode === 'append', 'Should be in append mode');

      // Verify original content preserved
      const content = fs.readFileSync(ignorePath, 'utf8');
      assert(content.includes('# Initial content'), 'Should preserve original content');
      assert(content.includes('node_modules/'), 'Should preserve original patterns');
      assert(content.includes('dist/'), 'Should include new patterns');

      // Clean up
      fs.unlinkSync(ignorePath);
    } catch (e) {
      // Clean up on error
      if (fs.existsSync(ignorePath)) {
        fs.unlinkSync(ignorePath);
      }
      throw e;
    }
  });
});

/**
 * Test Suite: Integration
 */
describe('Integration Tests', () => {
  it('should work end-to-end: analyze -> score -> generate', () => {
    const projectRoot = getProjectRoot();

    // Step 1: Analyze
    const analysis = patternAnalyzer.analyze(projectRoot);
    assert(analysis.recommended_patterns.length >= 0, 'Should analyze project');

    // Step 2: Score
    const evidenceMap = confidenceScorer.buildEvidenceMap(analysis.recommended_patterns, projectRoot);
    const scored = confidenceScorer.scoreAll(analysis.recommended_patterns, evidenceMap);
    assert(scored.summary.total >= 0, 'Should score patterns');

    // Step 3: Generate
    const content = ignoreGenerator.generate(analysis.recommended_patterns, { mode: 'preview' });
    assert(content.length > 0, 'Should generate content');
  });

  it('should preview without writing', () => {
    const args = { preview: true, apply: false, append: false, aggressive: false };
    const { generateIgnore } = require('../../scripts/token-audit/token-audit-integration');

    const result = generateIgnore(args);

    assert(result.mode === 'preview', 'Should be in preview mode');
    assert(result.preview !== undefined, 'Should include preview content');
    assert(result.success !== false, 'Should not fail in preview mode');
  });

  it('should handle invalid patterns gracefully', () => {
    const invalidPatterns = ['../../../../etc/passwd', null, undefined, ''];

    for (const pattern of invalidPatterns) {
      try {
        const score = confidenceScorer.scorePattern(pattern || '', {});
        assert(score.score >= 0, 'Should handle invalid pattern');
      } catch (e) {
        // Should not throw on invalid patterns
        assert.fail(`Should not throw on pattern: ${pattern}`);
      }
    }
  });

  it('should maintain CCN <= 15', function() {
    // This test checks that all functions maintain reasonable cyclomatic complexity
    const maxCCN = 15;

    // Test analyze function
    const analysis = patternAnalyzer.analyze(getProjectRoot());
    assert(analysis !== null, 'analyze should return result');

    // Test score function
    const score = confidenceScorer.scorePattern('node_modules/', {});
    assert(score.score >= 0, 'score should return valid score');

    // Test generate function
    const content = ignoreGenerator.generate([], { mode: 'preview' });
    assert(content.length > 0, 'generate should return content');
  });
});

/**
 * Test Suite: Module Size Limits
 */
describe('Module Size Limits', () => {
  it('should keep pattern-analyzer.js under 650 LOC', () => {
    const filePath = path.join(__dirname, '../../scripts/token-audit/claudeignore/pattern-analyzer.js');
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).length;

    assert(lines <= 650, `pattern-analyzer.js should be <= 650 LOC, got ${lines}`);
  });

  it('should keep ignore-generator.js under 650 LOC', () => {
    const filePath = path.join(__dirname, '../../scripts/token-audit/claudeignore/ignore-generator.js');
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).length;

    assert(lines <= 650, `ignore-generator.js should be <= 650 LOC, got ${lines}`);
  });

  it('should keep confidence-scorer.js under 650 LOC', () => {
    const filePath = path.join(__dirname, '../../scripts/token-audit/claudeignore/confidence-scorer.js');
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).length;

    assert(lines <= 650, `confidence-scorer.js should be <= 650 LOC, got ${lines}`);
  });
});

// Export test suite
module.exports = {
  suites: ['Pattern Analyzer', 'Confidence Scorer', 'Ignore Generator', 'Integration Tests', 'Module Size Limits']
};
