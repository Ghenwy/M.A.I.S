/**
 * @owner mais_tech_excell
 * MAIS+ State Bridge - Forked Execution File Persistence
 *
 * Solves F-012: Forked execution via Skill tool doesn't persist Write/Edit calls.
 *
 * This script reads pending file operations from a JSON manifest and executes them
 * in the main session context where Write/Edit tools ARE available.
 *
 * Usage:
 *   node state-bridge.js <manifest.json>
 *   node state-bridge.js --check <manifest.json>
 *   node state-bridge.js --dry-run <manifest.json>
 *   node state-bridge.js --auto [--manifest-dir <dir>]
 *
 * Manifest format:
 * {
 *   "operations": [
 *     { "type": "write", "path": "relative/path/to/file.js", "content": "..." },
 *     { "type": "edit", "path": "relative/path/to/file.js", "old": "...", "new": "..." },
 *     { "type": "mkdir", "path": "relative/path/to/dir" }
 *   ],
 *   "metadata": { "source": "mais_executor", "phase": "D3", "timestamp": "..." }
 * }
 *
 * @version 1.0.0
 * @created 2026-02-23
 * @fix F-012
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

const PROJECT_ROOT = getProjectRoot();
const DEFAULT_MANIFEST_DIR = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'state-bridge');

/**
 * @owner mais_tech_excell
 * Validate manifest structure
 */
function validateManifest(manifest) {
    const errors = [];

    if (!manifest || typeof manifest !== 'object') {
        errors.push('Manifest must be an object');
        return { valid: false, errors };
    }

    if (!Array.isArray(manifest.operations)) {
        errors.push('Manifest must have "operations" array');
        return { valid: false, errors };
    }

    for (let i = 0; i < manifest.operations.length; i++) {
        const op = manifest.operations[i];

        if (!op.type) {
            errors.push(`Operation ${i}: missing "type"`);
            continue;
        }

        if (!op.path) {
            errors.push(`Operation ${i}: missing "path"`);
            continue;
        }

        // Security: prevent path traversal
        if (op.path.includes('..') || path.isAbsolute(op.path)) {
            errors.push(`Operation ${i}: path must be relative and not contain ".."`);
            continue;
        }

        switch (op.type) {
            case 'write':
                if (op.content === undefined) {
                    errors.push(`Operation ${i}: write operation needs "content"`);
                }
                break;
            case 'edit':
                if (!op.old || !op.new) {
                    errors.push(`Operation ${i}: edit operation needs "old" and "new"`);
                }
                break;
            case 'mkdir':
                // No additional validation needed
                break;
            default:
                errors.push(`Operation ${i}: unknown type "${op.type}"`);
        }
    }

    return { valid: errors.length === 0, errors };
}

/**
 * @owner mais_tech_excell
 * Execute write operation (extracted to reduce nesting)
 */
function executeWrite(op, fullPath, dryRun) {
    if (dryRun) {
        return {
            message: `[DRY-RUN] Would write ${op.content.length} chars to ${op.path}`,
            success: true
        };
    }
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, op.content, 'utf8');
    return {
        message: `Wrote ${op.content.length} chars to ${op.path}`,
        success: true
    };
}

/**
 * @owner mais_tech_excell
 * Execute edit operation (extracted to reduce nesting)
 */
function executeEdit(op, fullPath, dryRun) {
    if (dryRun) {
        return {
            message: `[DRY-RUN] Would edit ${op.path}`,
            success: true
        };
    }
    if (!fs.existsSync(fullPath)) {
        return { message: `File not found: ${op.path}`, success: false };
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    if (!content.includes(op.old)) {
        return { message: `Old string not found in ${op.path}`, success: false };
    }
    const newContent = content.replace(op.old, op.new);
    fs.writeFileSync(fullPath, newContent, 'utf8');
    return { message: `Edited ${op.path}`, success: true };
}

/**
 * @owner mais_tech_excell
 * Execute mkdir operation (extracted to reduce nesting)
 */
function executeMkdir(op, fullPath, dryRun) {
    if (dryRun) {
        return {
            message: `[DRY-RUN] Would create directory ${op.path}`,
            success: true
        };
    }
    if (fs.existsSync(fullPath)) {
        return {
            message: `Directory already exists: ${op.path}`,
            success: true
        };
    }
    fs.mkdirSync(fullPath, { recursive: true });
    return {
        message: `Created directory ${op.path}`,
        success: true
    };
}

/**
 * @owner mais_tech_excell
 * Execute a single operation
 */
function executeOperation(op, dryRun = false) {
    const fullPath = path.join(PROJECT_ROOT, op.path);
    const result = {
        type: op.type,
        path: op.path,
        fullPath,
        success: false,
        message: ''
    };

    try {
        switch (op.type) {
            case 'write': {
                const res = executeWrite(op, fullPath, dryRun);
                result.success = res.success;
                result.message = res.message;
                break;
            }
            case 'edit': {
                const res = executeEdit(op, fullPath, dryRun);
                result.success = res.success;
                result.message = res.message;
                break;
            }
            case 'mkdir': {
                const res = executeMkdir(op, fullPath, dryRun);
                result.success = res.success;
                result.message = res.message;
                break;
            }
            default:
                result.message = `Unknown operation type: ${op.type}`;
        }
    } catch (e) {
        result.message = `Error: ${e.message}`;
    }

    return result;
}

/**
 * @owner mais_tech_excell
 * Execute all operations from manifest
 */
function executeManifest(manifestPath, options = {}) {
    const { dryRun = false, checkOnly = false } = options;
    const results = {
        manifest: manifestPath,
        timestamp: new Date().toISOString(),
        totalOperations: 0,
        successful: 0,
        failed: 0,
        operations: [],
        metadata: null
    };

    // Read manifest
    let manifest;
    try {
        const fullPath = path.resolve(manifestPath);
        if (!fs.existsSync(fullPath)) {
            results.error = `Manifest not found: ${manifestPath}`;
            return results;
        }
        manifest = readJson(fullPath);
        results.metadata = manifest.metadata || null;
    } catch (e) {
        results.error = `Failed to read manifest: ${e.message}`;
        return results;
    }

    // Validate
    const validation = validateManifest(manifest);
    if (!validation.valid) {
        results.error = 'Validation failed';
        results.validationErrors = validation.errors;
        return results;
    }

    if (checkOnly) {
        results.checkOnly = true;
        results.valid = true;
        results.totalOperations = manifest.operations.length;
        return results;
    }

    // Execute
    results.totalOperations = manifest.operations.length;

    for (const op of manifest.operations) {
        const result = executeOperation(op, dryRun);
        results.operations.push(result);

        if (result.success) {
            results.successful++;
        } else {
            results.failed++;
        }
    }

    return results;
}

/**
 * @owner mais_tech_excell
 * Recursively collect manifest files from directory.
 */
function collectManifestFiles(dir, results = []) {
    if (!fs.existsSync(dir)) {
        return results;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectManifestFiles(entryPath, results);
            continue;
        }
        if (entry.isFile() && entry.name.endsWith('.json')) {
            results.push(entryPath);
        }
    }

    return results;
}

/**
 * @owner mais_tech_excell
 * Find latest manifest from known directory.
 */
function findLatestManifest(manifestDir = DEFAULT_MANIFEST_DIR) {
    const resolvedDir = path.isAbsolute(manifestDir)
        ? manifestDir
        : path.join(PROJECT_ROOT, manifestDir);

    if (!fs.existsSync(resolvedDir)) {
        return {
            found: false,
            message: `Manifest directory not found: ${manifestDir}`,
            manifest_dir: resolvedDir
        };
    }

    const files = collectManifestFiles(resolvedDir);
    if (files.length === 0) {
        return {
            found: false,
            message: 'No manifest files found',
            manifest_dir: resolvedDir
        };
    }

    const latest = files
        .map(file => ({ file, mtime: fs.statSync(file).mtimeMs }))
        .sort((a, b) => b.mtime - a.mtime)[0];

    return {
        found: true,
        manifest_path: latest.file,
        manifest_dir: resolvedDir,
        mtime: new Date(latest.mtime).toISOString()
    };
}

/**
 * @owner mais_tech_excell
 * Execute latest available manifest.
 */
function executeLatestManifest(options = {}) {
    const { dryRun = false, checkOnly = false, manifestDir = DEFAULT_MANIFEST_DIR } = options;

    const detection = findLatestManifest(manifestDir);
    if (!detection.found) {
        return {
            success: false,
            error: 'MANIFEST-NOT-FOUND',
            message: detection.message,
            manifest_dir: detection.manifest_dir
        };
    }

    const execution = executeManifest(detection.manifest_path, { dryRun, checkOnly });
    return {
        ...execution,
        success: !execution.error && (execution.failed || 0) === 0,
        auto_mode: true,
        manifest_path: detection.manifest_path,
        manifest_dir: detection.manifest_dir
    };
}

/**
 * @owner mais_tech_excell
 * Generate a manifest template for subagents
 */
function generateTemplate() {
    return {
        operations: [
            {
                type: 'write',
                path: 'src/example.js',
                content: '// Example content\nconsole.log("Hello from state-bridge");\n'
            },
            {
                type: 'edit',
                path: 'src/existing.js',
                old: 'const x = 1;',
                new: 'const x = 2;'
            },
            {
                type: 'mkdir',
                path: 'src/new-directory'
            }
        ],
        metadata: {
            source: 'mais_executor',
            phase: 'D3',
            timestamp: new Date().toISOString(),
            description: 'Example manifest for state-bridge.js'
        }
    };
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
function main() {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help')) {
        console.log(`
MAIS+ State Bridge - Forked Execution File Persistence (F-012 Fix)

Usage:
  node state-bridge.js <manifest.json>       Execute all operations
  node state-bridge.js --check <manifest>    Validate manifest only
  node state-bridge.js --dry-run <manifest>  Show what would be done
  node state-bridge.js --auto                Execute latest manifest in default temp dir
  node state-bridge.js --auto --manifest-dir <dir>
  node state-bridge.js --template            Generate manifest template

This script bridges the gap between forked execution (Skill tool) and
file persistence. Subagents write a manifest JSON, this script executes it.

Exit codes:
  0 - All operations successful
  1 - Some operations failed or validation error
  2 - Manifest not found or invalid JSON
`);
        process.exit(0);
    }

    // Generate template
    if (args.includes('--template')) {
        console.log(JSON.stringify(generateTemplate(), null, 2));
        process.exit(0);
    }

    // Parse options
    const dryRun = args.includes('--dry-run');
    const checkOnly = args.includes('--check');
    const autoMode = args.includes('--auto');

    let manifestDir = DEFAULT_MANIFEST_DIR;
    let manifestPath = null;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--manifest-dir') {
            manifestDir = args[++i] || manifestDir;
            continue;
        }
        if (!arg.startsWith('--') && !manifestPath) {
            manifestPath = arg;
        }
    }

    if (!autoMode && !manifestPath) {
        console.error('Error: No manifest path specified');
        process.exit(2);
    }

    // Execute
    const results = autoMode
        ? executeLatestManifest({ dryRun, checkOnly, manifestDir })
        : executeManifest(manifestPath, { dryRun, checkOnly });

    // Output
    console.log(JSON.stringify(results, null, 2));

    // Exit code
    if (results.error) {
        process.exit(2);
    }
    if (results.failed > 0) {
        process.exit(1);
    }
    process.exit(0);
}

// Run CLI if executed directly
if (require.main === module) {
    main();
}

// Export for programmatic use
module.exports = {
    validateManifest,
    executeOperation,
    executeManifest,
    collectManifestFiles,
    findLatestManifest,
    executeLatestManifest,
    generateTemplate
};
