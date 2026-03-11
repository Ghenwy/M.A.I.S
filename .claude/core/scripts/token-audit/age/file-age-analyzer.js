'use strict';
/**
 * @owner mais_tech_excell
 * file-age-analyzer.js - File Age Analysis System
 * v1.0.0
 *
 * Analyzes file ages across directories with risk categorization.
 * Part of the Token Audit Age Analysis System.
 *
 * Usage:
 *   const analyzer = require('./file-age-analyzer');
 *   const result = analyzer.analyze('/path/to/dir', { recursive: true });
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../../shared/project-root');

/**
 * Calculate file age in days from last modified time
 *
 * @param {string} filePath - Absolute path to file
 * @returns {number} Age in days
 */
function getFileAge(filePath) {
  try {
    const stats = fs.statSync(filePath);
    const mtime = stats.mtimeMs;
    const now = Date.now();
    const ageMs = now - mtime;
    return Math.max(0, Math.floor(ageMs / (1000 * 60 * 60 * 24)));
  } catch (e) {
    return -1;
  }
}

/**
 * Get file size in human-readable format
 *
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted size (e.g., "1.5 MB")
 */
function formatSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Scan directory recursively and collect file metadata
 *
 * @param {string} dir - Directory to scan
 * @param {boolean} recursive - Scan subdirectories
 * @returns {Array} Array of file objects with metadata
 */
function scanDirectory(dir, recursive = true) {
  const files = [];

  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory() && recursive) {
        files.push(...scanDirectory(fullPath, recursive));
      } else if (entry.isFile()) {
        const stats = fs.statSync(fullPath);
        files.push({
          path: fullPath,
          size: stats.size,
          size_formatted: formatSize(stats.size),
          age_days: getFileAge(fullPath),
          modified: stats.mtime.toISOString(),
          created: stats.birthtime.toISOString()
        });
      }
    }
  } catch (e) {
    console.error(`Error scanning ${dir}: ${e.message}`);
  }

  return files;
}

/**
 * Categorize files by age ranges
 *
 * @param {Array} files - Array of file objects
 * @returns {object} Files grouped by age category
 */
function categorizeByAge(files) {
  const categories = {
    fresh: [],      // < 7 days
    recent: [],     // 7-30 days
    aged: [],       // 30-90 days
    stale: []       // > 90 days
  };

  for (const file of files) {
    if (file.age_days < 7) {
      categories.fresh.push(file);
    } else if (file.age_days < 30) {
      categories.recent.push(file);
    } else if (file.age_days < 90) {
      categories.aged.push(file);
    } else {
      categories.stale.push(file);
    }
  }

  return categories;
}

/**
 * Analyze directory for file ages
 *
 * @param {string} directory - Directory to analyze
 * @param {object} options - Analysis options
 * @param {boolean} options.recursive - Scan subdirectories (default: true)
 * @param {Array<string>} options.extensions - Filter by extensions (default: all)
 * @param {number} options.maxFiles - Maximum files to analyze (default: unlimited)
 * @returns {object} Analysis results
 */
function analyze(directory, options = {}) {
  const {
    recursive = true,
    extensions = null,
    maxFiles = Infinity
  } = options;

  let files = scanDirectory(directory, recursive);

  // Filter by extension if specified
  if (extensions && extensions.length > 0) {
    files = files.filter(file => {
      const ext = path.extname(file.path).toLowerCase();
      return extensions.includes(ext);
    });
  }

  // Limit files if specified
  if (files.length > maxFiles) {
    files = files.slice(0, maxFiles);
  }

  const categories = categorizeByAge(files);
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  return {
    directory,
    total_files: files.length,
    total_size: totalSize,
    total_size_formatted: formatSize(totalSize),
    by_category: {
      fresh: categories.fresh.length,
      recent: categories.recent.length,
      aged: categories.aged.length,
      stale: categories.stale.length
    },
    oldest_file: files.length > 0 ? identifyOldest(files, 1)[0] : null,
    newest_file: files.length > 0 ? files.reduce((a, b) => a.age_days < b.age_days ? a : b) : null,
    average_age: files.length > 0
      ? files.reduce((sum, f) => sum + f.age_days, 0) / files.length
      : 0,
    files_by_category: categories
  };
}

/**
 * Identify N oldest files
 *
 * @param {Array} files - Array of file objects
 * @param {number} count - Number of oldest files to return
 * @returns {Array} N oldest files sorted by age
 */
function identifyOldest(files, count = 10) {
  return [...files]
    .sort((a, b) => b.age_days - a.age_days)
    .slice(0, count)
    .map(file => ({
      path: file.path,
      age_days: file.age_days,
      size_formatted: file.size_formatted,
      modified: file.modified
    }));
}

/**
 * Identify stale files beyond threshold
 *
 * @param {Array} files - Array of file objects
 * @param {number} threshold - Age threshold in days
 * @returns {Array} Files older than threshold
 */
function identifyStale(files, threshold) {
  return files
    .filter(file => file.age_days > threshold)
    .sort((a, b) => b.age_days - a.age_days)
    .map(file => ({
      path: file.path,
      age_days: file.age_days,
      size_formatted: file.size_formatted,
      modified: file.modified
    }));
}

/**
 * Get statistics by file extension
 *
 * @param {Array} files - Array of file objects
 * @returns {object} Statistics grouped by extension
 */
function getStatsByExtension(files) {
  const stats = {};

  for (const file of files) {
    const ext = path.extname(file.path).toLowerCase() || '(no extension)';
    if (!stats[ext]) {
      stats[ext] = {
        count: 0,
        total_size: 0,
        avg_age: 0,
        files: []
      };
    }
    stats[ext].count++;
    stats[ext].total_size += file.size;
    stats[ext].avg_age += file.age_days;
    stats[ext].files.push(file);
  }

  // Calculate averages
  for (const ext in stats) {
    stats[ext].avg_age = stats[ext].avg_age / stats[ext].count;
    stats[ext].total_size_formatted = formatSize(stats[ext].total_size);
  }

  return stats;
}

module.exports = {
  getFileAge,
  formatSize,
  scanDirectory,
  categorizeByAge,
  analyze,
  identifyOldest,
  identifyStale,
  getStatsByExtension
};
