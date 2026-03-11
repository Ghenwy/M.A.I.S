'use strict';
/**
 * @owner mais_tech_excell
 * chunk-distributor.js - MAIS+ Token Audit Scanner
 * Distributes files across workers for parallel processing
 *
 * @version 1.0.0
 * @license MIT
 */

/**
 * Distribute files into balanced chunks for workers
 *
 * @param {Array<string>} files - Array of file paths to distribute
 * @param {number} workerCount - Number of workers
 * @param {Object} options - Distribution options
 * @param {number} options.minChunkSize - Minimum files per chunk (default: 50)
 * @param {number} options.maxChunkSize - Maximum files per chunk (default: 100)
 * @param {string} options.projectRoot - Project root for file size calculation
 * @returns {Array<Array<string>>} Array of file chunks
 */
function distributeFiles(files, workerCount, options = {}) {
  const {
    minChunkSize = 50,
    maxChunkSize = 100,
    projectRoot = process.cwd()
  } = options;

  if (files.length === 0) {
    return [];
  }

  if (workerCount <= 0) {
    throw new Error('Worker count must be greater than 0');
  }

  // Calculate optimal chunk size based on file count and workers
  const optimalChunkSize = Math.min(
    maxChunkSize,
    Math.max(minChunkSize, Math.ceil(files.length / workerCount))
  );

  // Sort files by size (descending) for better load balancing
  const filesWithSize = files.map(file => ({
    path: file,
    size: getFileSizeInBytes(file, projectRoot)
  }));

  filesWithSize.sort((a, b) => b.size - a.size);

  // Distribute using round-robin to balance large files
  const chunks = Array.from({ length: workerCount }, () => []);

  for (let i = 0; i < filesWithSize.length; i++) {
    const workerIndex = i % workerCount;
    chunks[workerIndex].push(filesWithSize[i].path);
  }

  // Filter out empty chunks
  return chunks.filter(chunk => chunk.length > 0);
}

/**
 * Get file size in bytes
 *
 * @param {string} filePath - Path to file
 * @param {string} projectRoot - Project root directory
 * @returns {number} File size in bytes
 */
function getFileSizeInBytes(filePath, projectRoot) {
  try {
    const fs = require('fs');
    const path = require('path');
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(projectRoot, filePath);
    const stats = fs.statSync(fullPath);
    return stats.size;
  } catch (e) {
    // Default to 0 if file doesn't exist or can't be read
    return 0;
  }
}

/**
 * Get distribution statistics
 *
 * @param {Array<Array<string>>} chunks - File chunks
 * @param {string} projectRoot - Project root directory
 * @returns {Object} Distribution statistics
 */
function getChunkStats(chunks, projectRoot = process.cwd()) {
  const stats = {
    totalChunks: chunks.length,
    totalFiles: 0,
    filesPerChunk: [],
    sizePerChunk: [],
    minFiles: Infinity,
    maxFiles: 0,
    avgFiles: 0,
    totalSize: 0,
    imbalanceRatio: 0
  };

  for (const chunk of chunks) {
    const fileCount = chunk.length;
    const chunkSize = chunk.reduce((sum, file) => sum + getFileSizeInBytes(file, projectRoot), 0);

    stats.totalFiles += fileCount;
    stats.filesPerChunk.push(fileCount);
    stats.sizePerChunk.push(chunkSize);
    stats.totalSize += chunkSize;

    if (fileCount < stats.minFiles) {
      stats.minFiles = fileCount;
    }
    if (fileCount > stats.maxFiles) {
      stats.maxFiles = fileCount;
    }
  }

  if (stats.totalChunks > 0) {
    stats.avgFiles = stats.totalFiles / stats.totalChunks;
  }

  // Calculate imbalance ratio (max/min, lower is better)
  if (stats.minFiles > 0) {
    stats.imbalanceRatio = stats.maxFiles / stats.minFiles;
  }

  return stats;
}

/**
 * Validate chunk distribution
 *
 * @param {Array<Array<string>>} chunks - File chunks
 * @param {Array<string>} originalFiles - Original file list
 * @returns {Object} Validation result
 */
function validateDistribution(chunks, originalFiles) {
  const distributedFiles = chunks.flat();
  const missingFiles = originalFiles.filter(f => !distributedFiles.includes(f));
  const extraFiles = distributedFiles.filter(f => !originalFiles.includes(f));

  return {
    valid: missingFiles.length === 0 && extraFiles.length === 0,
    missingCount: missingFiles.length,
    extraCount: extraFiles.length,
    missingFiles: missingFiles.slice(0, 10),
    extraFiles: extraFiles.slice(0, 10),
    totalDistributed: distributedFiles.length,
    totalOriginal: originalFiles.length
  };
}

module.exports = {
  distributeFiles,
  getChunkStats,
  validateDistribution
};
