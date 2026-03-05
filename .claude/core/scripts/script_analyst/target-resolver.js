#!/usr/bin/env node
/**
 * @owner mais_tech_one
 * MAIS+ Target Resolver v1.0
 * P0: Resolve and validate analysis target path
 *
 * Usage:
 *   node target-resolver.js --detect                    # Auto-detect project root
 *   node target-resolver.js --resolve --path <path>     # Resolve specific path
 *   node target-resolver.js --validate --path <path>    # Validate path exists/readable
 *
 * Output: JSON { success, target_path, target_type, project_root, ... }
 */

const fs = require('fs');
const path = require('path');

// Import shared utilities
const { fileExists } = require('../shared/file-utils');

// Project root indicators (in priority order)
const ROOT_INDICATORS = [
  'package.json',
  'pom.xml',
  'go.mod',
  'Cargo.toml',
  'requirements.txt',
  'pyproject.toml',
  'build.gradle',
  'composer.json',
  '.git'
];

// Analyzable file extensions
const ANALYZABLE_EXTENSIONS = [
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.pyw',
  '.java', '.kt', '.kts',
  '.go', '.rs',
  '.php',
  '.cs', '.csx',
  '.rb', '.rbw',
  '.swift'
];

// Config file extensions
const CONFIG_EXTENSIONS = [
  '.json', '.yaml', '.yml', '.toml', '.xml', '.props', '.ini', '.env'
];

// Excluded directories
const EXCLUDED_DIRS = [
  'node_modules', 'vendor', '.git', 'dist', 'build', 'out',
  'target', '__pycache__', '.venv', 'venv', 'env',
  '.idea', '.vscode', 'coverage', '.next', '.nuxt'
];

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

  // Default mode
  if (!result.mode) {
    result.mode = result.targetPath ? 'resolve' : 'detect';
  }

  return result;
}

/**
 * @owner mais_tech_one
 * Find project root by looking for root indicators using shared utilities
 */
function findProjectRoot(startPath) {
  let currentPath = path.resolve(startPath);

  while (currentPath !== path.dirname(currentPath)) {
    for (const indicator of ROOT_INDICATORS) {
      const indicatorPath = path.join(currentPath, indicator);
      if (fileExists(indicatorPath)) {
        return currentPath;
      }
    }
    currentPath = path.dirname(currentPath);
  }

  // Check root itself
  for (const indicator of ROOT_INDICATORS) {
    const indicatorPath = path.join(currentPath, indicator);
    if (fileExists(indicatorPath)) {
      return currentPath;
    }
  }

  return null;
}

/**
 * @owner mais_tech_one
 * Detect target type using shared utilities
 */
function detectTargetType(targetPath) {
  if (!fileExists(targetPath)) {
    return 'not_found';
  }

  const stats = fs.statSync(targetPath);

  if (stats.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (ANALYZABLE_EXTENSIONS.includes(ext)) {
      return 'source_file';
    }
    if (CONFIG_EXTENSIONS.includes(ext)) {
      return 'config_file';
    }
    return 'file';
  }

  if (stats.isDirectory()) {
    // Check if it's a project root
    for (const indicator of ROOT_INDICATORS) {
      if (fileExists(path.join(targetPath, indicator))) {
        return 'project_root';
      }
    }
    return 'directory';
  }

  return 'unknown';
}

/**
 * @owner mais_tech_one
 * Count analyzable files in directory
 */
function countAnalyzableFiles(dirPath, maxDepth = 10, currentDepth = 0) {
  if (currentDepth > maxDepth) return { files: 0, dirs: 0 };

  let files = 0;
  let dirs = 0;

  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.') || EXCLUDED_DIRS.includes(entry.name)) {
        continue;
      }

      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        dirs++;
        const subCount = countAnalyzableFiles(fullPath, maxDepth, currentDepth + 1);
        files += subCount.files;
        dirs += subCount.dirs;
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ANALYZABLE_EXTENSIONS.includes(ext)) {
          files++;
        }
      }
    }
  } catch (e) {
    // Skip unreadable directories
  }

  return { files, dirs };
}

/**
 * @owner mais_tech_one
 * Validate target path using shared utilities
 */
function validateTarget(targetPath) {
  const result = {
    exists: false,
    readable: false,
    empty: true,
    hasAnalyzable: false,
    error: null
  };

  if (!fileExists(targetPath)) {
    result.error = 'TARGET-NOT-FOUND';
    return result;
  }

  result.exists = true;

  try {
    const stats = fs.statSync(targetPath);

    if (stats.isFile()) {
      result.empty = stats.size === 0;
      const ext = path.extname(targetPath).toLowerCase();
      result.hasAnalyzable = ANALYZABLE_EXTENSIONS.includes(ext);
      result.readable = true;
    } else if (stats.isDirectory()) {
      const count = countAnalyzableFiles(targetPath, 3); // Quick scan
      result.empty = count.files === 0;
      result.hasAnalyzable = count.files > 0;
      result.readable = true;
      result.fileCount = count.files;
      result.dirCount = count.dirs;
    } else {
      result.readable = true;
    }
  } catch (e) {
    result.error = 'TARGET-NO-ACCESS';
    result.readable = false;
  }

  return result;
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
      case 'detect': {
        const cwd = process.cwd();
        const projectRoot = findProjectRoot(cwd);

        if (!projectRoot) {
          output = {
            success: false,
            error: 'PROJECT-NOT-FOUND',
            message: 'Could not detect project root (no package.json, pom.xml, go.mod, etc.)',
            searched_from: cwd
          };
          break;
        }

        output = {
          success: true,
          target_path: projectRoot,
          target_type: 'project_root',
          project_root: projectRoot,
          detected_at: new Date().toISOString()
        };
        break;
      }

      case 'resolve': {
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path argument required for resolve mode'
          };
          break;
        }

        const resolvedPath = path.resolve(args.targetPath);
        const projectRoot = findProjectRoot(resolvedPath);
        const targetType = detectTargetType(resolvedPath);

        output = {
          success: true,
          input_path: args.targetPath,
          target_path: resolvedPath,
          target_type: targetType,
          project_root: projectRoot,
          relative_to_project: projectRoot
            ? path.relative(projectRoot, resolvedPath) || '.'
            : null
        };
        break;
      }

      case 'validate': {
        if (!args.targetPath) {
          output = {
            success: false,
            error: 'MISSING-PATH',
            message: '--path argument required for validate mode'
          };
          break;
        }

        const resolvedPath = path.resolve(args.targetPath);
        const validation = validateTarget(resolvedPath);

        output = {
          success: validation.exists && validation.readable && !validation.empty,
          target_path: resolvedPath,
          validation,
          valid: validation.exists && validation.readable && validation.hasAnalyzable
        };

        if (!output.success) {
          output.error = validation.error || (validation.empty ? 'TARGET-EMPTY' : 'TARGET-NO-ANALYZABLE');
        }
        break;
      }

      default:
        output = {
          success: false,
          error: 'INVALID-MODE',
          message: 'Mode must be: detect, resolve, or validate'
        };
    }

    if (args.output === 'json') {
      console.log(JSON.stringify(output, null, 2));
    } else {
      console.log(output);
    }

    process.exit(output.success ? 0 : 1);

  } catch (error) {
    const output = {
      success: false,
      error: 'EXECUTION-ERROR',
      message: error.message
    };
    console.log(JSON.stringify(output, null, 2));
    process.exit(1);
  }
}

main();
