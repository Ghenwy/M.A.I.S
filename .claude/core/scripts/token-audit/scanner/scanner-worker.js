'use strict';
/**
 * @owner mais_tech_excell
 * scanner-worker.js - MAIS+ Token Audit Scanner
 * Worker thread logic for parallel file scanning
 *
 * @version 1.0.0
 * @license MIT
 */

const { parentPort } = require('worker_threads');
const fs = require('fs');
const path = require('path');

/**
 * Estimate token count from string content
 * Rule of thumb: ~4 chars per token
 *
 * @param {string} content - File content
 * @returns {number} Estimated token count
 */
function estimateTokens(content) {
  if (!content) return 0;
  return Math.ceil(content.length / 4);
}

/**
 * Get file age in days
 *
 * @param {string} filePath - Absolute path to file
 * @returns {number} Age in days (-1 if error)
 */
function getFileAge(filePath) {
  try {
    const stats = fs.statSync(filePath);
    const now = Date.now();
    const mtime = stats.mtimeMs;
    return Math.floor((now - mtime) / (1000 * 60 * 60 * 24));
  } catch (e) {
    return -1;
  }
}

/**
 * Analyze a single file
 *
 * @param {string} filePath - Absolute path to file
 * @param {string} projectRoot - Project root directory
 * @returns {Object} File analysis result
 */
function analyzeFile(filePath, projectRoot) {
  const result = {
    path: path.relative(projectRoot, filePath),
    size_bytes: 0,
    tokens: 0,
    age_days: -1,
    error: null
  };

  try {
    // Get file stats
    const stats = fs.statSync(filePath);
    result.size_bytes = stats.size;
    result.age_days = getFileAge(filePath);

    // Read and analyze content
    const content = fs.readFileSync(filePath, 'utf8');
    result.tokens = estimateTokens(content);

  } catch (e) {
    result.error = e.message;
  }

  return result;
}

/**
 * Process a chunk of files
 *
 * @param {Array<string>} files - Array of absolute file paths
 * @param {string} projectRoot - Project root directory
 * @returns {Object} Chunk processing result
 */
function processChunk(files, projectRoot) {
  const results = {
    files: [],
    summary: {
      total: 0,
      succeeded: 0,
      failed: 0,
      totalTokens: 0,
      totalSize: 0
    }
  };

  for (const filePath of files) {
    const result = analyzeFile(filePath, projectRoot);
    results.files.push(result);

    results.summary.total++;

    if (result.error) {
      results.summary.failed++;
    } else {
      results.summary.succeeded++;
      results.summary.totalTokens += result.tokens;
      results.summary.totalSize += result.size_bytes;
    }
  }

  return results;
}

/**
 * Send progress update
 *
 * @param {number} processed - Number of files processed
 * @param {number} total - Total number of files
 * @param {string} workerId - Worker identifier
 */
function sendProgress(processed, total, workerId) {
  if (parentPort) {
    parentPort.postMessage({
      type: 'progress',
      workerId,
      processed,
      total,
      progress: total > 0 ? (processed / total) * 100 : 0
    });
  }
}

/**
 * Worker message handler
 */
if (parentPort) {
  parentPort.on('message', (message) => {
    const { type, payload } = message;

    if (type === 'scan') {
      const { files, projectRoot, workerId } = payload;

      try {
        const results = processChunk(files, projectRoot);

        // Send progress updates during processing
        sendProgress(files.length, files.length, workerId);

        // Send final results
        parentPort.postMessage({
          type: 'complete',
          workerId,
          payload: results
        });

      } catch (e) {
        // Send error
        parentPort.postMessage({
          type: 'error',
          workerId,
          payload: {
            message: e.message,
            stack: e.stack
          }
        });
      }
    }
  });

  // Signal worker is ready
  parentPort.postMessage({
    type: 'ready'
  });
}

// Export for testing
module.exports = {
  estimateTokens,
  getFileAge,
  analyzeFile,
  processChunk
};
