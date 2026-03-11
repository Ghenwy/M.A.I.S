#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ Pipeline Stack Detector v1.0
 * V0: Stack detection from project files
 *
 * Provides stack detection capabilities for multiple tech stacks.
 * Used by pipeline-verify.js for V0 protocol step.
 *
 * @module pipeline-stack-detector
 */

const fs = require('fs');
const path = require('path');

/**
 * Stack detection patterns
 * Maps stack identifiers to their characteristic project files
 */
const STACK_PATTERNS = {
  'nodejs': ['package.json'],
  'rust': ['Cargo.toml'],
  'python': ['requirements.txt', 'pyproject.toml', 'setup.py'],
  'go': ['go.mod'],
  'java-maven': ['pom.xml'],
  'java-gradle': ['build.gradle', 'build.gradle.kts'],
  'dotnet': ['.csproj', '.fsproj', '.vbproj'],
  'php': ['composer.json']
};

/**
 * Check if any of the specified file patterns exist
 *
 * @param {string[]} patterns - File patterns to check
 * @param {string} basePath - Base directory for search
 * @returns {boolean} True if any pattern matches
 */
function hasFile(patterns, basePath = '.') {
  for (const pattern of patterns) {
    const files = fs.existsSync(path.join(basePath, pattern.replace('*', '')));
    if (files) return true;

    // Also try glob-like patterns
    const dir = path.dirname(pattern);
    const file = path.basename(pattern);
    if (file.includes('*')) {
      const prefix = file.replace('*', '');
      if (fs.existsSync(path.join(basePath, dir))) {
        const files = fs.readdirSync(path.join(basePath, dir));
        if (files.some(f => f.startsWith(prefix))) return true;
      }
    }
  }
  return false;
}

/**
 * V0: Detect stack from project files
 *
 * Scans target directory for characteristic project files
 * and returns the detected stack identifier.
 *
 * @param {string} targetPath - Directory to scan
 * @returns {string} Detected stack ('nodejs', 'rust', 'python', 'go', 'java', 'dotnet', 'php', 'unknown')
 */
function detectStack(targetPath) {
  for (const [stack, patterns] of Object.entries(STACK_PATTERNS)) {
    for (const pattern of patterns) {
      const fullPath = path.join(targetPath, pattern);
      if (fs.existsSync(fullPath)) {
        // Normalize java variants
        if (stack.startsWith('java-')) {
          return 'java';
        }
        return stack;
      }
    }
  }
  return 'unknown';
}

/**
 * Get all supported stack patterns
 *
 * @returns {Object} Stack patterns mapping
 */
function getStackPatterns() {
  return { ...STACK_PATTERNS };
}

module.exports = {
  detectStack,
  hasFile,
  getStackPatterns,
  STACK_PATTERNS
};
