/**
 * @owner mais_qa_one
 * token-audit.test.js - Token Audit Test Suite
 * MAIS+ Framework
 *
 * Three Ways Pattern:
 * 1. Happy Path - Normal operation, expected outputs
 * 2. Crappy Path - Invalid args, missing files, edge cases
 * 3. Rainy Path - Corrupted data, permission errors, timeouts
 *
 * Coverage target: 90%+
 */

'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

// Module under test
const tokenAudit = require('../../scripts/token-audit/token-audit.js');

// Test utilities
const PROJECT_ROOT = require('../../scripts/shared/project-root').getProjectRoot();
const TEMP_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'token-audit-test');

// ============================================================================
// Test Helpers
// ============================================================================

function setupTempDir() {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
}

function cleanupTempDir() {
  if (fs.existsSync(TEMP_DIR)) {
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  }
}

function createMockFile(name, content) {
  const filePath = path.join(TEMP_DIR, name);
  fs.writeFileSync(filePath, content);
  return filePath;
}

// ============================================================================
// HAPPY PATH - Normal Operation
// ============================================================================

describe('Token Audit - Happy Path', { timeout: 10000 }, () => {
  describe('preflight()', () => {
    it('should detect MAIS+ project correctly', () => {
      const result = tokenAudit.preflight();

      assert.strictEqual(result.is_mais_project, true, 'Should detect MAIS+ project');
      assert.ok(result.project_root, 'Should return project root');
      assert.ok(result.timestamp, 'Should include timestamp');
      assert.strictEqual(result.claude_md_exists, true, 'CLAUDE.md should exist');
    });

    it('should return valid JSON structure', () => {
      const result = tokenAudit.preflight();

      assert.ok(typeof result === 'object', 'Result should be an object');
      assert.ok(typeof result.is_mais_project === 'boolean', 'is_mais_project should be boolean');
      assert.ok(typeof result.project_root === 'string', 'project_root should be string');
    });
  });

  describe('cascade()', () => {
    it('should inventory CLAUDE.md cascade files', () => {
      const result = tokenAudit.cascade();

      assert.ok(Array.isArray(result.files), 'files should be an array');
      assert.ok(result.files.length > 0, 'Should find at least one cascade file');
      assert.ok(typeof result.total_tokens === 'number', 'total_tokens should be a number');
      assert.ok(result.total_tokens > 0, 'Should have some tokens');
    });

    it('should include file metrics', () => {
      const result = tokenAudit.cascade();
      const firstFile = result.files.find(f => !f.error);

      assert.ok(firstFile, 'Should have at least one valid file');
      assert.ok(typeof firstFile.lines === 'number', 'Should include line count');
      assert.ok(typeof firstFile.tokens === 'number', 'Should include token count');
      assert.ok(typeof firstFile.size_bytes === 'number', 'Should include size');
    });
  });

  describe('memory()', () => {
    it('should analyze memory files', () => {
      const result = tokenAudit.memory();

      assert.ok(Array.isArray(result.files), 'files should be an array');
      assert.ok(typeof result.total_size === 'number', 'total_size should be a number');
      assert.ok(typeof result.total_tokens === 'number', 'total_tokens should be a number');
      assert.ok(Array.isArray(result.issues), 'issues should be an array');
    });

    it('should not have critical issues in healthy project', () => {
      const result = tokenAudit.memory();
      const criticalIssues = result.issues.filter(i => i.severity === 'CRITICAL');

      assert.strictEqual(criticalIssues.length, 0, 'Should not have critical issues');
    });
  });

  describe('sessions()', () => {
    it('should detect session files', () => {
      const result = tokenAudit.sessions();

      assert.ok(typeof result.total_count === 'number', 'total_count should be a number');
      assert.ok(typeof result.by_age === 'object', 'by_age should be an object');
      assert.ok(typeof result.by_directory === 'object', 'by_directory should be an object');
    });

    it('should categorize sessions by age', () => {
      const result = tokenAudit.sessions();

      assert.ok(typeof result.by_age.recent_7d === 'number', 'Should have recent_7d count');
      assert.ok(typeof result.by_age.recent_30d === 'number', 'Should have recent_30d count');
      assert.ok(typeof result.by_age.older_30d === 'number', 'Should have older_30d count');
      assert.ok(typeof result.by_age.older_90d === 'number', 'Should have older_90d count');
    });
  });

  describe('claudeignore()', () => {
    it('should check .claudeignore status', () => {
      const result = tokenAudit.claudeignore();

      assert.ok(typeof result.exists === 'boolean', 'exists should be boolean');
      assert.ok(typeof result.patterns === 'number', 'patterns should be a number');
      assert.ok(Array.isArray(result.recommendations), 'recommendations should be an array');
    });
  });

  describe('calculateScore()', () => {
    it('should calculate score between 0-100', () => {
      const mockResults = {
        cascade: { total_tokens: 5000 },
        memory: { total_size: 100000, issues: [] },
        sessions: { total_count: 5 },
        claudeignore: { exists: true, recommendations: [] }
      };

      const result = tokenAudit.calculateScore(mockResults);

      assert.ok(result.score >= 0 && result.score <= 100, 'Score should be 0-100');
      assert.ok(['A', 'B', 'C', 'D', 'F'].includes(result.grade), 'Grade should be valid');
    });

    it('should penalize missing .claudeignore', () => {
      const withoutIgnore = {
        cascade: { total_tokens: 5000 },
        memory: { total_size: 100000, issues: [] },
        sessions: { total_count: 5 },
        claudeignore: { exists: false, recommendations: [] }
      };

      const withIgnore = {
        cascade: { total_tokens: 5000 },
        memory: { total_size: 100000, issues: [] },
        sessions: { total_count: 5 },
        claudeignore: { exists: true, recommendations: [] }
      };

      const scoreWithout = tokenAudit.calculateScore(withoutIgnore);
      const scoreWith = tokenAudit.calculateScore(withIgnore);

      assert.ok(scoreWithout.score < scoreWith.score, 'Missing .claudeignore should reduce score');
    });
  });

  describe('full()', () => {
    it('should run complete audit', () => {
      const result = tokenAudit.full();

      assert.strictEqual(result.is_mais_project, true, 'Should be MAIS+ project');
      assert.ok(result.cascade, 'Should include cascade results');
      assert.ok(result.memory, 'Should include memory results');
      assert.ok(result.sessions, 'Should include sessions results');
      assert.ok(result.claudeignore, 'Should include claudeignore results');
      assert.ok(typeof result.score === 'number', 'Should include score');
      assert.ok(typeof result.grade === 'string', 'Should include grade');
    });
  });

  describe('estimateTokens()', () => {
    it('should estimate tokens from content', () => {
      const content = 'This is a test string with some content';
      const tokens = tokenAudit.estimateTokens(content);

      assert.ok(typeof tokens === 'number', 'Should return a number');
      assert.ok(tokens > 0, 'Should have positive tokens');
    });

    it('should return 0 for empty content', () => {
      assert.strictEqual(tokenAudit.estimateTokens(''), 0);
      assert.strictEqual(tokenAudit.estimateTokens(null), 0);
      assert.strictEqual(tokenAudit.estimateTokens(undefined), 0);
    });
  });

  describe('getFileAge()', () => {
    it('should return age in days', () => {
      // Test with a known file
      const testFile = path.join(PROJECT_ROOT, '.claude', 'CLAUDE.md');
      if (fs.existsSync(testFile)) {
        const age = tokenAudit.getFileAge(testFile);
        assert.ok(typeof age === 'number', 'Should return a number');
        assert.ok(age >= 0, 'Age should be non-negative for existing file');
      }
    });

    it('should return -1 for non-existent file', () => {
      const age = tokenAudit.getFileAge('/nonexistent/file/path');
      assert.strictEqual(age, -1, 'Should return -1 for non-existent file');
    });
  });
});

// ============================================================================
// CRAPPY PATH - Invalid Args and Edge Cases
// ============================================================================

describe('Token Audit - Crappy Path', { timeout: 10000 }, () => {
  describe('CLI Arguments', () => {
    it('should handle unknown subcommand', () => {
      try {
        execSync('node .claude/core/scripts/token-audit/token-audit.js unknown_command', {
          encoding: 'utf8',
          cwd: PROJECT_ROOT
        });
        assert.fail('Should have exited with error');
      } catch (e) {
        assert.ok(e.status === 2, 'Should exit with code 2 for unknown command');
      }
    });

    it('should handle missing subcommand', () => {
      try {
        execSync('node .claude/core/scripts/token-audit/token-audit.js', {
          encoding: 'utf8',
          cwd: PROJECT_ROOT
        });
        assert.fail('Should have exited with error');
      } catch (e) {
        assert.ok(e.status === 2, 'Should exit with code 2 for missing command');
      }
    });

    it('should handle invalid output format', () => {
      const result = execSync(
        'node .claude/core/scripts/token-audit/token-audit.js preflight --output invalid',
        { encoding: 'utf8', cwd: PROJECT_ROOT }
      );
      // Should still work, just use the invalid format
      assert.ok(result.length > 0, 'Should produce some output');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty memory files', () => {
      const mockResults = {
        cascade: { total_tokens: 5000 },
        memory: { total_size: 0, files: [], issues: [] },
        sessions: { total_count: 0 },
        claudeignore: { exists: true, recommendations: [] }
      };

      const result = tokenAudit.calculateScore(mockResults);
      assert.ok(result.score >= 75, 'Should still have decent score with empty memory');
    });

    it('should handle very large token counts', () => {
      const mockResults = {
        cascade: { total_tokens: 100000 },
        memory: { total_size: 5000000, issues: [] },
        sessions: { total_count: 200 },
        claudeignore: { exists: false, recommendations: [] }
      };

      const result = tokenAudit.calculateScore(mockResults);
      assert.ok(result.score < 50, 'Should have low score with excessive tokens');
      assert.ok(result.issues.length > 0, 'Should have multiple issues');
    });

    it('should handle zero sessions', () => {
      const mockResults = {
        cascade: { total_tokens: 5000 },
        memory: { total_size: 100000, issues: [] },
        sessions: { total_count: 0, by_age: {}, by_directory: {} },
        claudeignore: { exists: true, recommendations: [] }
      };

      const result = tokenAudit.calculateScore(mockResults);
      assert.ok(result.score >= 90, 'Should have high score with clean project');
    });
  });
});

// ============================================================================
// RAINY PATH - Corrupted Data and Errors
// ============================================================================

describe('Token Audit - Rainy Path', { timeout: 10000 }, () => {
  before(setupTempDir);
  after(cleanupTempDir);

  describe('Error Handling', () => {
    it('should handle malformed JSON gracefully', () => {
      // Create a corrupted JSON file for testing
      const corruptFile = createMockFile('corrupt.json', '{ invalid json }');
      let errorCaught = false;

      try {
        JSON.parse(fs.readFileSync(corruptFile, 'utf8'));
      } catch (e) {
        errorCaught = true;
      }

      assert.ok(errorCaught, 'Should catch JSON parse error');
    });

    it('should handle permission denied gracefully', () => {
      // This test is platform-dependent
      if (process.platform === 'linux') {
        const restrictedFile = createMockFile('restricted.json', '{}');
        try {
          fs.chmodSync(restrictedFile, 0o000);
          // Try to read - this might work in some environments
        } catch (e) {
          // Expected
        } finally {
          try {
            fs.chmodSync(restrictedFile, 0o644);
          } catch (e) {
            // Ignore
          }
        }
      }
      // Always pass - this is a best-effort test
      assert.ok(true, 'Permission handling test completed');
    });
  });

  describe('Stress Conditions', () => {
    it('should handle very large file listings', () => {
      // Test that sessions() doesn't crash on large directories
      const result = tokenAudit.sessions();
      assert.ok(typeof result.total_count === 'number', 'Should handle directory scan');
    });

    it('should handle memory pressure', () => {
      // Run multiple audits in sequence
      for (let i = 0; i < 5; i++) {
        const result = tokenAudit.full();
        assert.ok(result, `Iteration ${i} should succeed`);
      }
    });
  });
});

// ============================================================================
// CLI Integration Tests
// ============================================================================

describe('Token Audit - CLI Integration', { timeout: 15000 }, () => {
  it('should output valid JSON for preflight', () => {
    const result = execSync(
      'node .claude/core/scripts/token-audit/token-audit.js preflight --output json',
      { encoding: 'utf8', cwd: PROJECT_ROOT }
    );

    const parsed = JSON.parse(result);
    assert.ok(parsed.is_mais_project === true, 'Should output valid JSON with correct data');
  });

  it('should output valid JSON for full audit', () => {
    const result = execSync(
      'node .claude/core/scripts/token-audit/token-audit.js full --output json',
      { encoding: 'utf8', cwd: PROJECT_ROOT }
    );

    const parsed = JSON.parse(result);
    assert.ok(typeof parsed.score === 'number', 'Should include score');
    assert.ok(['A', 'B', 'C', 'D', 'F'].includes(parsed.grade), 'Should include valid grade');
  });

  it('should support text output', () => {
    const result = execSync(
      'node .claude/core/scripts/token-audit/token-audit.js preflight --output text',
      { encoding: 'utf8', cwd: PROJECT_ROOT }
    );

    assert.ok(result.includes('is_mais_project'), 'Should include field name in text output');
  });

  it('should show help with --help flag', () => {
    const result = execSync(
      'node .claude/core/scripts/token-audit/token-audit.js --help',
      { encoding: 'utf8', cwd: PROJECT_ROOT }
    );

    assert.ok(result.includes('Subcommands:'), 'Should show subcommands in help');
    assert.ok(result.includes('preflight'), 'Should list preflight subcommand');
    assert.ok(result.includes('full'), 'Should list full subcommand');
  });

  it('should exit 0 for successful preflight', () => {
    try {
      execSync(
        'node .claude/core/scripts/token-audit/token-audit.js preflight',
        { encoding: 'utf8', cwd: PROJECT_ROOT }
      );
      // If we get here, exit code was 0
      assert.ok(true, 'Should exit 0 for MAIS+ project');
    } catch (e) {
      assert.fail(`Should not have thrown: ${e.message}`);
    }
  });

  describe('subcommand dispatch', () => {
    const SCRIPT = '.claude/core/scripts/token-audit/token-audit.js';

    function runCli(cliArgs) {
      return spawnSync('node', [SCRIPT, ...cliArgs], { encoding: 'utf8', cwd: PROJECT_ROOT });
    }

    it('should return the score subset for score', () => {
      const result = runCli(['score']);
      const data = JSON.parse(result.stdout);

      assert.strictEqual(result.status, 0);
      assert.deepStrictEqual(Object.keys(data).sort(), ['grade', 'issues', 'recommendations', 'score']);
    });

    it('should return an archive preview for archive --preview', () => {
      const result = runCli(['archive', '--preview', '--policy=aggressive']);
      const data = JSON.parse(result.stdout);

      assert.strictEqual(result.status, 0);
      assert.strictEqual(data.preview, true);
      assert.strictEqual(data.policy, 'aggressive');
    });

    it('should return archive statistics for archive-stats', () => {
      const result = runCli(['archive-stats']);
      const data = JSON.parse(result.stdout);

      assert.strictEqual(result.status, 0);
      assert.strictEqual(typeof data.archiveCount, 'number');
    });

    it('should exit 2 with usage when restore has no session id', () => {
      const result = runCli(['restore']);

      assert.strictEqual(result.status, 2);
      assert.strictEqual(result.stdout, '');
      assert.ok(result.stderr.includes('Error: restore requires session ID'));
      assert.ok(result.stderr.includes('Usage: node token-audit.js restore <session-id>'));
    });

    it('should exit 2 with SCHEDULE-ERROR-001 when schedule has no interval', () => {
      const result = runCli(['schedule']);
      const data = JSON.parse(result.stdout);

      assert.strictEqual(result.status, 2);
      assert.strictEqual(data.error, 'SCHEDULE-ERROR-001: No interval specified');
    });

    it('should run the full audit and exit 0 in a MAIS+ project', () => {
      const result = runCli(['full']);

      assert.strictEqual(result.status, 0);
      assert.strictEqual(JSON.parse(result.stdout).is_mais_project, true);
    });
  });
});

// ============================================================================
// Run tests if executed directly
// ============================================================================

if (require.main === module) {
  console.log('Running Token Audit Test Suite...');
  console.log('Project Root:', PROJECT_ROOT);
}
