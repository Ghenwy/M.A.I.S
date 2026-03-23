#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Target Resolver v1.0
 * P0: Detect, resolve, and validate analysis targets
 *
 * Usage:
 *   node target-resolver.js --detect
 *   node target-resolver.js --resolve --path <path>
 *   node target-resolver.js --validate --path <path>
 *
 * Output: JSON { success, target_path, target_type, validation, ... }
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { getProjectRoot } = require('../shared/project-root');
const logger = require('../../utils/logger');

/**
 * @owner mais_tech_one
 * Parse CLI arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    mode: null,
    targetPath: null,
    output: 'json'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--detect') {
      result.mode = 'detect';
    } else if (arg === '--resolve') {
      result.mode = 'resolve';
    } else if (arg === '--validate') {
      result.mode = 'validate';
    } else if (arg === '--path' && args[i + 1]) {
      result.targetPath = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.output = args[++i];
    }
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Detect project root and return it as the target
 */
function detectTarget() {
  try {
    const projectRoot = getProjectRoot();
    return {
      success: true,
      target_path: projectRoot,
      target_type: 'project_root',
      detected_at: new Date().toISOString()
    };
  } catch (error) {
    return {
      success: false,
      error: 'DETECTION-FAILED',
      message: error.message
    };
  }
}

/**
 * @owner mais_tech_one
 * Resolve a target path
 */
function resolveTarget(targetPath) {
  if (!targetPath) {
    return {
      success: true,
      target_path: getProjectRoot(),
      target_type: 'project_root',
      resolved_at: new Date().toISOString()
    };
  }

  try {
    const projectRoot = getProjectRoot();
    let resolved;

    // If path is absolute, use as-is; otherwise, resolve from project root
    if (path.isAbsolute(targetPath)) {
      resolved = path.normalize(targetPath);
    } else {
      resolved = path.normalize(path.join(projectRoot, targetPath));
    }

    // Determine target type
    let targetType = 'unknown';
    if (fs.existsSync(resolved)) {
      const stat = fs.statSync(resolved);
      if (stat.isDirectory()) {
        targetType = 'directory';
      } else if (stat.isFile()) {
        targetType = 'file';
      }
    } else {
      targetType = 'not_found';
    }

    return {
      success: true,
      target_path: resolved,
      target_type: targetType,
      resolved_at: new Date().toISOString()
    };
  } catch (error) {
    return {
      success: false,
      error: 'RESOLUTION-FAILED',
      message: error.message,
      target_path: targetPath
    };
  }
}

/**
 * @owner mais_tech_one
 * Validate a target path
 */
function validateTarget(targetPath) {
  if (!targetPath || targetPath === '') {
    return {
      success: false,
      error: 'EMPTY-PATH',
      message: 'Target path cannot be empty',
      validation: {
        exists: false,
        is_file: false,
        is_directory: false,
        is_readable: false
      }
    };
  }

  try {
    const projectRoot = getProjectRoot();
    let resolved;

    // If path is absolute, use as-is; otherwise, resolve from project root
    if (path.isAbsolute(targetPath)) {
      resolved = path.normalize(targetPath);
    } else {
      resolved = path.normalize(path.join(projectRoot, targetPath));
    }

    const exists = fs.existsSync(resolved);
    let isFile = false;
    let isDirectory = false;
    let isReadable = false;

    if (exists) {
      const stat = fs.statSync(resolved);
      isFile = stat.isFile();
      isDirectory = stat.isDirectory();
      // Check if readable
      try {
        fs.accessSync(resolved, fs.constants.R_OK);
        isReadable = true;
      } catch {
        isReadable = false;
      }
    }

    return {
      success: exists,
      target_path: resolved,
      validation: {
        exists,
        is_file: isFile,
        is_directory: isDirectory,
        is_readable: isReadable
      },
      validated_at: new Date().toISOString()
    };
  } catch (error) {
    return {
      success: false,
      error: 'VALIDATION-ERROR',
      message: error.message,
      target_path: targetPath,
      validation: {
        exists: false,
        is_file: false,
        is_directory: false,
        is_readable: false
      }
    };
  }
}

/**
 * @owner mais_tech_one
 * Main execution
 */
function main() {
  const args = parseArgs();

  try {
    let output = { success: true };

    switch (args.mode) {
      case 'detect':
        output = detectTarget();
        break;

      case 'resolve':
        output = resolveTarget(args.targetPath);
        break;

      case 'validate':
        output = validateTarget(args.targetPath);
        break;

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: detect, resolve, or validate'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output));
    } else {
      if (output.success === false) {
        logger.error(`[ERROR] ${output.error}: ${output.message || ''}`);
      } else {
        logger.info(`[OK] ${JSON.stringify(output)}`);
      }
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };

    console.log(JSON.stringify(output));
    process.exit(1);
  }
}

main();
