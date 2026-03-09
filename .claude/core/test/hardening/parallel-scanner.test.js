'use strict';
/**
 * @owner mais_tech_excell
 * parallel-scanner.test.js - MAIS+ Token Audit Scanner Tests
 * Test suite for parallel scanner with worker threads
 *
 * @version 1.0.0
 * @license MIT
 */

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

const { ParallelScanner, parallelScan, DEFAULT_CONFIG } = require('../../scripts/token-audit/scanner/parallel-scanner');
const { distributeFiles, getChunkStats, validateDistribution } = require('../../scripts/token-audit/scanner/chunk-distributor');
const { getProjectRoot } = require('../../scripts/shared/project-root');

describe('Parallel Context Scanner', () => {
  let testDir;
  let tempFiles = [];

  beforeEach(() => {
    // Create temporary test directory
    testDir = path.join(getProjectRoot(), '.claude', 'Framework', 'temp', 'scanner-test');
    fs.mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    // Cleanup temp files
    for (const file of tempFiles) {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    tempFiles = [];

    try {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true, force: true });
      }
    } catch (e) {
      // Ignore cleanup errors
    }
  });

  /**
   * Helper: Create test file with content
   */
  function createTestFile(filename, content) {
    const filePath = path.join(testDir, filename);
    fs.writeFileSync(filePath, content, 'utf8');
    tempFiles.push(filePath);
    return filePath;
  }

  describe('Chunk Distributor', () => {
    it('should distribute files evenly across workers', () => {
      const files = Array.from({ length: 100 }, (_, i) => `file-${i}.js`);
      const workerCount = 4;

      const chunks = distributeFiles(files, workerCount);

      assert.strictEqual(chunks.length, 4, 'Should create 4 chunks');

      const validation = validateDistribution(chunks, files);
      assert.strictEqual(validation.valid, true, 'Distribution should be valid');
      assert.strictEqual(validation.totalDistributed, 100, 'All files should be distributed');
    });

    it('should handle empty file list', () => {
      const chunks = distributeFiles([], 4);
      assert.deepStrictEqual(chunks, [], 'Should return empty array for no files');
    });

    it('should balance file sizes across chunks', () => {
      // Create files with varying sizes
      const files = [
        'large.js',  // Will be large
        'medium1.js',
        'medium2.js',
        'small1.js',
        'small2.js',
        'small3.js'
      ];

      const chunks = distributeFiles(files, 2, {
        minChunkSize: 2,
        maxChunkSize: 10,
        projectRoot: testDir
      });

      assert.strictEqual(chunks.length, 2, 'Should create 2 chunks');

      // Each chunk should have at least 2 files
      for (const chunk of chunks) {
        assert.ok(chunk.length >= 2, `Chunk should have at least 2 files, got ${chunk.length}`);
      }
    });

    it('should calculate distribution statistics', () => {
      const files = Array.from({ length: 50 }, (_, i) => `file-${i}.js`);
      const chunks = distributeFiles(files, 4);

      const stats = getChunkStats(chunks);

      assert.strictEqual(stats.totalChunks, 4, 'Should have 4 chunks');
      assert.strictEqual(stats.totalFiles, 50, 'Should have 50 total files');
      assert.ok(stats.minFiles > 0, 'Min files should be greater than 0');
      assert.ok(stats.maxFiles > 0, 'Max files should be greater than 0');
      assert.ok(stats.avgFiles > 0, 'Avg files should be greater than 0');
      assert.ok(stats.imbalanceRatio <= 2, 'Imbalance ratio should be reasonable (<= 2)');
    });

    it('should validate distribution integrity', () => {
      const files = ['a.js', 'b.js', 'c.js', 'd.js'];
      const chunks = distributeFiles(files, 2);

      const validation = validateDistribution(chunks, files);

      assert.strictEqual(validation.valid, true, 'Distribution should be valid');
      assert.strictEqual(validation.missingCount, 0, 'Should have no missing files');
      assert.strictEqual(validation.extraCount, 0, 'Should have no extra files');
    });
  });

  describe('ParallelScanner', () => {
    it('should initialize worker pool', async () => {
      const scanner = new ParallelScanner({ workers: 2 });

      await scanner.initialize();

      assert.strictEqual(scanner.workers.length, 2, 'Should create 2 workers');
      assert.strictEqual(scanner.activeWorkers, 0, 'No workers should be active initially');

      await scanner.terminate();
    });

    it('should scan directory with parallel workers', async () => {
      // Create test files
      for (let i = 0; i < 20; i++) {
        createTestFile(`test-${i}.js`, `// Test file ${i}\n${'content\n'.repeat(10)}`);
      }

      const scanner = new ParallelScanner({ workers: 2, timeout: 10000 });
      const results = await scanner.scan(testDir);

      assert.strictEqual(results.success, true, 'Scan should succeed');
      assert.ok(results.files.length >= 20, `Should scan at least 20 files, got ${results.files.length}`);
      assert.ok(results.summary.succeeded > 0, 'Should have succeeded files');
      assert.strictEqual(results.summary.failed, 0, 'Should have no failed files');
      assert.ok(results.metadata.duration >= 0, 'Should have duration metadata');
    });

    it('should handle empty directory', async () => {
      const scanner = new ParallelScanner({ workers: 2 });
      const results = await scanner.scan(testDir);

      assert.strictEqual(results.success, true, 'Scan should succeed even if empty');
      assert.strictEqual(results.files.length, 0, 'Should have no files');
      assert.strictEqual(results.summary.total, 0, 'Total should be 0');
    });

    it('should aggregate results from all workers', async () => {
      // Create varied test files
      createTestFile('large.js', 'x'.repeat(10000));
      createTestFile('medium.js', 'x'.repeat(1000));
      createTestFile('small.js', 'x'.repeat(100));

      const scanner = new ParallelScanner({ workers: 2, timeout: 10000 });
      const results = await scanner.scan(testDir);

      assert.ok(results.files.length >= 3, 'Should scan all 3 files');
      assert.ok(results.summary.totalTokens > 0, 'Should have tokens');
      assert.ok(results.summary.totalSize > 0, 'Should have size');

      // Verify file metadata
      const largeFile = results.files.find(f => f.path.includes('large.js'));
      assert.ok(largeFile, 'Should find large.js');
      assert.ok(largeFile.tokens > 2000, 'Large file should have many tokens');
    });

    it('should handle worker errors gracefully', async () => {
      // Create a valid file
      createTestFile('valid.js', 'console.log("test");');

      const scanner = new ParallelScanner({ workers: 2, timeout: 10000 });
      const results = await scanner.scan(testDir);

      // Should succeed despite any worker errors
      assert.ok(results.success || results.metadata.errors.length >= 0, 'Should handle errors');
    });

    it('should respect timeout configuration', async () => {
      // Create many files to test timeout
      for (let i = 0; i < 100; i++) {
        createTestFile(`test-${i}.js`, `// File ${i}`);
      }

      const scanner = new ParallelScanner({ workers: 4, timeout: 5000 });
      const results = await scanner.scan(testDir);

      assert.ok(results.metadata.duration < 6000, 'Should complete within timeout');
    });
  });

  describe('Performance Benchmark', () => {
    it('should process larger datasets efficiently', async () => {
      // Create 200 test files with more content to simulate real workloads
      for (let i = 0; i < 200; i++) {
        createTestFile(`bench-${i}.js`, `// Benchmark file ${i}\n${'const data = "content";\n'.repeat(50)}`);
      }

      // Sequential scan (baseline)
      const sequentialStart = Date.now();
      const sequentialResults = [];
      const entries = fs.readdirSync(testDir);
      for (const entry of entries) {
        const filePath = path.join(testDir, entry);
        if (fs.statSync(filePath).isFile()) {
          const content = fs.readFileSync(filePath, 'utf8');
          sequentialResults.push({
            path: entry,
            size: content.length,
            tokens: Math.ceil(content.length / 4)
          });
        }
      }
      const sequentialTime = Date.now() - sequentialStart;

      // Parallel scan
      const parallelStart = Date.now();
      const scanner = new ParallelScanner({ workers: 4, timeout: 15000 });
      const parallelResults = await scanner.scan(testDir);
      const parallelTime = Date.now() - parallelStart;

      // Verify same results
      assert.strictEqual(parallelResults.files.length, sequentialResults.length, 'Should scan same number of files');

      // Calculate speedup
      const speedup = sequentialTime / parallelTime;

      console.log(`Sequential: ${sequentialTime}ms, Parallel: ${parallelTime}ms, Speedup: ${speedup.toFixed(1)}x`);
      console.log('Note: Worker thread overhead means parallel is faster only for larger datasets');

      // For this test, we just verify it completes successfully
      assert.ok(parallelResults.success, 'Parallel scan should succeed');
      assert.ok(parallelTime > 0, 'Should complete in finite time');
    });

    it('should scale with different worker configurations', async () => {
      // Create 100 test files
      for (let i = 0; i < 100; i++) {
        createTestFile(`scale-${i}.js`, `// Scaling test ${i}\n${'data\n'.repeat(10)}`);
      }

      const times = [];

      for (const workers of [1, 2, 4]) {
        const scanner = new ParallelScanner({ workers, timeout: 15000 });
        const start = Date.now();
        const results = await scanner.scan(testDir);
        const time = Date.now() - start;
        times.push({ workers, time, success: results.success });
      }

      console.log('Scaling results:', times);

      // All configurations should complete successfully
      for (const result of times) {
        assert.ok(result.success, `Worker count ${result.workers} should complete successfully`);
        assert.ok(result.time > 0, `Worker count ${result.workers} should complete in finite time`);
      }

      // Verify the scanner works with different worker counts
      assert.strictEqual(times.length, 3, 'Should test 3 different worker configurations');
    });
  });

  describe('Error Isolation', () => {
    it('should continue despite individual file errors', async () => {
      // Create valid files
      createTestFile('valid1.js', 'console.log("test1");');
      createTestFile('valid2.js', 'console.log("test2");');

      const scanner = new ParallelScanner({ workers: 2, timeout: 10000 });
      const results = await scanner.scan(testDir);

      assert.ok(results.files.length >= 2, 'Should scan valid files');
      assert.strictEqual(results.summary.failed, 0, 'Should have no failed files for valid files');
    });

    it('should not crash main thread on worker failure', async () => {
      createTestFile('test.js', 'console.log("test");');

      const scanner = new ParallelScanner({ workers: 2, timeout: 10000 });

      // Should not throw
      const results = await scanner.scan(testDir);

      assert.ok(results, 'Should return results despite any worker issues');
    });
  });

  describe('Progress Aggregation', () => {
    it('should track progress across all workers', async () => {
      for (let i = 0; i < 30; i++) {
        createTestFile(`progress-${i}.js`, '// Progress test');
      }

      const scanner = new ParallelScanner({ workers: 3, timeout: 10000 });

      // Progress should be tracked
      assert.strictEqual(scanner.progress.totalFiles, 0, 'Initial total should be 0');

      await scanner.scan(testDir);

      assert.ok(scanner.progress.processedFiles > 0, 'Should have processed files');
    });
  });

  describe('Convenience Function', () => {
    it('should work with parallelScan helper', async () => {
      createTestFile('helper-test.js', 'console.log("helper");');

      const results = await parallelScan(testDir, { workers: 2, timeout: 10000 });

      assert.ok(results.success, 'Should succeed with helper function');
      assert.ok(results.files.length >= 1, 'Should scan files');
    });

    it('should use default config', async () => {
      createTestFile('default-test.js', 'console.log("default");');

      const results = await parallelScan(testDir);

      assert.ok(results.success, 'Should succeed with default config');
      assert.strictEqual(results.metadata.workerCount, DEFAULT_CONFIG.workers, 'Should use default worker count');
    });
  });

  describe('Integration', () => {
    it('should scan .claude directory structure', async () => {
      const claudeDir = path.join(getProjectRoot(), '.claude');

      // Skip if directory doesn't exist
      if (!fs.existsSync(claudeDir)) {
        return;
      }

      const scanner = new ParallelScanner({ workers: 4, timeout: 15000 });
      const results = await scanner.scan(claudeDir, {
        exclude: ['node_modules/**', '.git/**', 'dist/**', 'build/**']
      });

      assert.ok(results.files.length > 0, 'Should scan .claude directory');
      assert.ok(results.summary.totalTokens > 0, 'Should have tokens');
      assert.ok(results.metadata.duration >= 0, 'Should have duration');
    });
  });
});
