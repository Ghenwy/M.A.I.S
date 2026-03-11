'use strict';
/**
 * @owner mais_tech_excell
 * parallel-scanner.js - MAIS+ Token Audit Scanner
 * Worker pool manager for parallel file scanning (10x speedup)
 *
 * @version 1.0.0
 * @license MIT
 */

const { Worker } = require('worker_threads');
const path = require('path');
const { distributeFiles, getChunkStats, validateDistribution } = require('./chunk-distributor');

/**
 * Default configuration
 */
const DEFAULT_CONFIG = {
  workers: 4,
  chunkSize: 75,
  timeout: 30000,
  maxRetries: 2
};

/**
 * Parallel scanner class
 */
class ParallelScanner {
  constructor(config = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config
    };

    this.workers = [];
    this.activeWorkers = 0;
    this.results = [];
    this.errors = [];
    this.progress = {
      totalFiles: 0,
      processedFiles: 0,
      workersCompleted: 0
    };
  }

  /**
   * Initialize worker pool
   *
   * @returns {Promise<void>}
   */
  async initialize() {
    const workerPath = path.join(__dirname, 'scanner-worker.js');

    for (let i = 0; i < this.config.workers; i++) {
      const worker = new Worker(workerPath, {
        workerData: { workerId: i }
      });

      worker.on('error', (error) => {
        this.errors.push({
          workerId: i,
          error: error.message,
          stack: error.stack
        });
      });

      worker.on('exit', (code) => {
        if (code !== 0 && !worker.hasError) {
          this.errors.push({
            workerId: i,
            error: `Worker stopped with exit code ${code}`
          });
        }
        this.activeWorkers--;
      });

      // Wait for worker to be ready
      await new Promise((resolve) => {
        const handler = (message) => {
          if (message.type === 'ready') {
            worker.off('message', handler);
            resolve();
          }
        };
        worker.on('message', handler);
      });

      this.workers.push(worker);
    }
  }

  /**
   * Terminate all workers
   *
   * @returns {Promise<void>}
   */
  async terminate() {
    await Promise.all(
      this.workers.map(worker => worker.terminate())
    );
    this.workers = [];
    this.activeWorkers = 0;
  }

  /**
   * Scan directory with parallel workers
   *
   * @param {string} directory - Directory to scan
   * @param {Object} options - Scan options
   * @returns {Promise<Object>} Scan results
   */
  async scan(directory, options = {}) {
    const scanOptions = {
      pattern: '**/*.{js,ts,md,json}',
      exclude: ['node_modules/**', 'dist/**', 'build/**', '.git/**'],
      projectRoot: directory,
      ...options
    };

    // Discover files
    const files = await this.discoverFiles(directory, scanOptions);
    this.progress.totalFiles = files.length;

    if (files.length === 0) {
      return {
        success: true,
        files: [],
        summary: {
          total: 0,
          succeeded: 0,
          failed: 0,
          totalTokens: 0,
          totalSize: 0
        },
        metadata: {
          workerCount: this.config.workers,
          duration: 0
        }
      };
    }

    // Distribute files across workers
    const chunks = distributeFiles(
      files,
      this.config.workers,
      {
        minChunkSize: Math.floor(this.config.chunkSize * 0.7),
        maxChunkSize: Math.ceil(this.config.chunkSize * 1.3),
        projectRoot: scanOptions.projectRoot
      }
    );

    const distributionStats = getChunkStats(chunks, scanOptions.projectRoot);
    const validation = validateDistribution(chunks, files);

    if (!validation.valid) {
      throw new Error(`Distribution validation failed: ${validation.missingCount} missing, ${validation.extraCount} extra`);
    }

    // Initialize workers
    await this.initialize();

    // Scan with timeout
    const startTime = Date.now();
    try {
      const scanResults = await this.scanWithTimeout(chunks, scanOptions.projectRoot);
      const duration = Date.now() - startTime;

      return {
        success: this.errors.length === 0,
        files: scanResults.files,
        summary: scanResults.summary,
        metadata: {
          workerCount: this.config.workers,
          duration,
          distribution: distributionStats,
          errors: this.errors
        }
      };

    } finally {
      await this.terminate();
    }
  }

  /**
   * Discover files in directory
   *
   * @param {string} directory - Directory to scan
   * @param {Object} options - Discovery options
   * @returns {Promise<Array<string>>} Array of file paths
   */
  async discoverFiles(directory, options) {
    const fs = require('fs');
    const path = require('path');

    const files = [];
    const excludePatterns = (options.exclude || []).map(
      pattern => new RegExp(pattern.replace(/\*/g, '.*'))
    );

    const walkDir = (dir) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relativePath = path.relative(directory, fullPath);

        // Check exclusions
        if (excludePatterns.some(pattern => pattern.test(relativePath))) {
          continue;
        }

        if (entry.isDirectory()) {
          walkDir(fullPath);
        } else if (entry.isFile()) {
          files.push(fullPath);
        }
      }
    };

    try {
      walkDir(directory);
    } catch (e) {
      throw new Error(`Failed to discover files: ${e.message}`);
    }

    return files;
  }

  /**
   * Scan chunks with timeout
   *
   * @param {Array<Array<string>>} chunks - File chunks
   * @param {string} projectRoot - Project root directory
   * @returns {Promise<Object>} Scan results
   */
  async scanWithTimeout(chunks, projectRoot) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Scan timeout after ${this.config.timeout}ms`));
      }, this.config.timeout);

      this.scanChunks(chunks, projectRoot)
        .then(results => {
          clearTimeout(timeout);
          resolve(results);
        })
        .catch(error => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }

  /**
   * Scan chunks with workers
   *
   * @param {Array<Array<string>>} chunks - File chunks
   * @param {string} projectRoot - Project root directory
   * @returns {Promise<Object>} Scan results
   */
  async scanChunks(chunks, projectRoot) {
    const workerPromises = chunks.map((chunk, index) =>
      this.scanChunk(chunk, index, projectRoot)
    );

    const chunkResults = await Promise.allSettled(workerPromises);

    // Aggregate results
    const aggregated = {
      files: [],
      summary: {
        total: 0,
        succeeded: 0,
        failed: 0,
        totalTokens: 0,
        totalSize: 0
      }
    };

    for (const result of chunkResults) {
      if (result.status === 'fulfilled') {
        const chunkResult = result.value;
        aggregated.files.push(...chunkResult.files);
        aggregated.summary.total += chunkResult.summary.total;
        aggregated.summary.succeeded += chunkResult.summary.succeeded;
        aggregated.summary.failed += chunkResult.summary.failed;
        aggregated.summary.totalTokens += chunkResult.summary.totalTokens;
        aggregated.summary.totalSize += chunkResult.summary.totalSize;
      } else {
        // Chunk failed
        this.errors.push({
          message: result.reason.message,
          stack: result.reason.stack
        });
      }
    }

    return aggregated;
  }

  /**
   * Scan a single chunk
   *
   * @param {Array<string>} chunk - File chunk
   * @param {number} workerIndex - Worker index
   * @param {string} projectRoot - Project root directory
   * @returns {Promise<Object>} Chunk scan result
   */
  async scanChunk(chunk, workerIndex, projectRoot) {
    const worker = this.workers[workerIndex];

    if (!worker) {
      throw new Error(`Worker ${workerIndex} not available`);
    }

    this.activeWorkers++;

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Worker ${workerIndex} timeout`));
      }, this.config.timeout);

      const messageHandler = (message) => {
        if (message.workerId !== workerIndex) return;

        if (message.type === 'complete') {
          clearTimeout(timeout);
          worker.off('message', messageHandler);
          resolve(message.payload);
        } else if (message.type === 'error') {
          clearTimeout(timeout);
          worker.off('message', messageHandler);
          reject(new Error(message.payload.message));
        } else if (message.type === 'progress') {
          // Update progress
          this.progress.processedFiles += 1;
        }
      };

      worker.on('message', messageHandler);

      // Send scan request
      worker.postMessage({
        type: 'scan',
        payload: {
          files: chunk,
          projectRoot,
          workerId: workerIndex
        }
      });
    }).finally(() => {
      this.activeWorkers--;
      this.progress.workersCompleted++;
    });
  }
}

/**
 * Create parallel scan (convenience function)
 *
 * @param {string} directory - Directory to scan
 * @param {Object} options - Scan options
 * @returns {Promise<Object>} Scan results
 */
async function parallelScan(directory, options = {}) {
  const scanner = new ParallelScanner(options);
  return await scanner.scan(directory, options);
}

module.exports = {
  ParallelScanner,
  parallelScan,
  DEFAULT_CONFIG
};
