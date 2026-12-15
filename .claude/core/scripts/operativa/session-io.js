'use strict';
/**
 * @owner mais_ops_docs_one
 * Session IO - MAIS+ Framework
 *
 * File system operations and main analysis orchestration for session analysis.
 * Extracted from session-analyzer.js for modular architecture.
 *
 * Exports: getClaudeProjectsDir, getProjectSlug, findCurrentSessionFile,
 *          findMostRecentJsonl, getFrameworkRoot, analyzeSession
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const { CONFIG } = require('./session-heuristics');
const {
    analyzeLine,
    processFindings,
    generateStats,
    generateModelPrompt,
} = require('./session-core');

// ============================================================================
// Main Entry Point
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Get Claude projects directory (cross-platform)
 * Returns: ~/.claude/projects/ or equivalent
 */
function getClaudeProjectsDir() {
    const homeDir = process.env.HOME || process.env.USERPROFILE || process.env.HOMEPATH;
    if (!homeDir) return null;
    return path.join(homeDir, '.claude', 'projects');
}

/**
 * @owner mais_ops_docs_one
 * Claude Code stores a project's sessions under ~/.claude/projects/<slug>, where
 * <slug> is the full working directory with every non-alphanumeric character
 * replaced by '-': /home/user/app -> -home-user-app, C:\Work\app -> C--Work-app.
 */
function getProjectSlug(cwd = process.cwd()) {
    const absolutePath = path.resolve(cwd);
    return absolutePath.replace(/[^a-zA-Z0-9]/g, '-');
}

/**
 * @owner mais_ops_docs_one
 * The project directory for a slug: exact name first, then a case-insensitive
 * match (Windows drive letters can differ in case). Null when there is none.
 */
function findProjectDir(projectsDir, projectSlug) {
    const exactDir = path.join(projectsDir, projectSlug);
    if (fs.existsSync(exactDir)) return exactDir;

    const wanted = projectSlug.toLowerCase();
    const entries = fs.readdirSync(projectsDir, { withFileTypes: true });
    const match = entries.find((entry) => entry.isDirectory() && entry.name.toLowerCase() === wanted);
    if (!match) return null;
    return path.join(projectsDir, match.name);
}

/**
 * @owner mais_ops_docs_one
 * Find the most recent JSONL session file
 * Searches in Claude projects directory for the current project
 */
function findCurrentSessionFile() {
    // First, check environment variable
    const envSession = process.env.CLAUDE_SESSION_FILE;
    if (envSession && fs.existsSync(envSession)) {

        return envSession;
    }

    // Get projects directory
    const projectsDir = getClaudeProjectsDir();
    if (!projectsDir || !fs.existsSync(projectsDir)) {
        console.error('ERROR: Could not find Claude projects directory');
        console.error('       Set CLAUDE_SESSION_FILE environment variable');
        return null;
    }

    const projectSlug = getProjectSlug();
    const projectDir = findProjectDir(projectsDir, projectSlug);
    if (!projectDir) {
        console.error(`ERROR: No session directory ${projectSlug} in ${projectsDir}`);
        console.error('       Pass the session file path or set CLAUDE_SESSION_FILE');
        return null;
    }

    return findMostRecentJsonl(projectDir);
}

/**
 * @owner mais_ops_docs_one
 * Find the most recent JSONL file in a directory
 * Excludes subagent files (prefers main session file)
 */
function findMostRecentJsonl(directory) {
    if (!fs.existsSync(directory)) return null;

    const files = fs.readdirSync(directory)
        .filter(f => f.endsWith('.jsonl') && !f.includes('subagent'))
        .map(f => ({
            name: f,
            path: path.join(directory, f),
            mtime: fs.statSync(path.join(directory, f)).mtime.getTime()
        }))
        .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) {
        // Check subdirectories
        const subdirs = fs.readdirSync(directory)
            .filter(d => fs.statSync(path.join(directory, d)).isDirectory());

        for (const subdir of subdirs) {
            const subFiles = fs.readdirSync(path.join(directory, subdir))
                .filter(f => f.endsWith('.jsonl'))
                .map(f => ({
                    name: f,
                    path: path.join(directory, subdir, f),
                    mtime: fs.statSync(path.join(directory, subdir, f)).mtime.getTime()
                }))
                .sort((a, b) => b.mtime - a.mtime);

            if (subFiles.length > 0) {

                return subFiles[0].path;
            }
        }

        console.error(`ERROR: No JSONL files found in ${directory}`);
        return null;
    }


    return files[0].path;
}

/**
 * @owner mais_ops_docs_one
 * Get framework root directory
 */
function getFrameworkRoot() {
    const envRoot = process.env.FRAMEWORK_ROOT || process.env.CLAUDE_PROJECT_DIR;
    if (envRoot) return path.resolve(envRoot);

    let current = process.cwd();
    if (fs.existsSync(path.join(current, '.claude'))) return current;

    let probe = current;
    while (path.dirname(probe) !== probe) {
        probe = path.dirname(probe);
        if (fs.existsSync(path.join(probe, '.claude'))) return probe;
    }

    return current;
}

/**
 * @owner mais_ops_docs_one
 * Main analysis function
 */
async function analyzeSession(jsonlPath, outputPath = null) {
    if (!fs.existsSync(jsonlPath)) {
        throw new Error(`JSONL file not found: ${jsonlPath}`);
    }

    const findings = [];
    let lineCount = 0;
    let errorCount = 0;

    // Stream read the JSONL file
    const fileStream = fs.createReadStream(jsonlPath, { encoding: 'utf8' });
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    for await (const line of rl) {
        lineCount++;
        try {
            const lineFindings = analyzeLine(line, lineCount);
            findings.push(...lineFindings);
        } catch (e) {
            errorCount++;
        }
    }

    const processedFindings = processFindings(findings);
    const stats = generateStats(processedFindings);

    // Build output object
    const output = {
        meta: {
            version: CONFIG.version,
            analyzed_at: new Date().toISOString(),
            source_file: jsonlPath,
            lines_processed: lineCount,
            errors: errorCount,
        },
        stats,
        findings: processedFindings,
        model_prompt: generateModelPrompt(processedFindings, stats),
    };

    const finalPath = resolveOutputPath(jsonlPath, outputPath);
    fs.writeFileSync(finalPath, JSON.stringify(output, null, 2), 'utf8');

    return { outputPath: finalPath, stats };
}

/**
 * @owner mais_ops_docs_one
 * Where the analysis goes: the given file, a default-named file inside the given
 * directory, or the default directory when nothing is given.
 */
function resolveOutputPath(jsonlPath, outputPath) {
    const sessionName = path.basename(jsonlPath, '.jsonl');
    const fileName = `session-analysis-${sessionName}.json`;
    const isDirectory = isExistingDirectory(outputPath);
    if (outputPath && !isDirectory) return outputPath;

    const root = getFrameworkRoot();
    const outputDir = outputPath || path.join(root, CONFIG.defaultOutputDir);
    fs.mkdirSync(outputDir, { recursive: true });
    return path.join(outputDir, fileName);
}

function isExistingDirectory(candidate) {
    if (!candidate || !fs.existsSync(candidate)) return false;
    const stats = fs.statSync(candidate);
    return stats.isDirectory();
}

module.exports = {
    getClaudeProjectsDir,
    getProjectSlug,
    findProjectDir,
    findCurrentSessionFile,
    findMostRecentJsonl,
    getFrameworkRoot,
    analyzeSession,
    resolveOutputPath,
};
