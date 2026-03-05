'use strict';
/**
 * @owner mais_ops_docs_one
 * Session IO - MAIS+ Framework v10.3.2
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
 * Get project slug from current directory
 * Converts path like /home/user/projects/my-project to my-project
 */
function getProjectSlug() {
    const cwd = process.cwd();
    const projectName = path.basename(cwd);
    // Claude Code uses slugified names like c--Proyectos-Mais-Framework
    return projectName.replace(/[^a-zA-Z0-9-]/g, '-');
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
        console.log(`INFO: Using CLAUDE_SESSION_FILE: ${envSession}`);
        return envSession;
    }

    // Get projects directory
    const projectsDir = getClaudeProjectsDir();
    if (!projectsDir || !fs.existsSync(projectsDir)) {
        console.error('ERROR: Could not find Claude projects directory');
        console.error('       Set CLAUDE_SESSION_FILE environment variable');
        return null;
    }

    // Get project slug and find matching directory
    const projectSlug = getProjectSlug();
    const projectDir = path.join(projectsDir, projectSlug);

    if (!fs.existsSync(projectDir)) {
        // Try to find any matching directory
        const dirs = fs.readdirSync(projectsDir).filter(d => {
            return fs.statSync(path.join(projectsDir, d)).isDirectory() &&
                   d.toLowerCase().includes(projectSlug.toLowerCase().substring(0, 10));
        });

        if (dirs.length === 0) {
            console.error(`ERROR: No project directory found for: ${projectSlug}`);
            console.error(`       Available projects in ${projectsDir}:`);
            const allDirs = fs.readdirSync(projectsDir).filter(d =>
                fs.statSync(path.join(projectsDir, d)).isDirectory()
            ).slice(0, 5);
            allDirs.forEach(d => console.error(`       - ${d}`));
            return null;
        }

        // Use the first matching directory
        const matchedDir = path.join(projectsDir, dirs[0]);
        return findMostRecentJsonl(matchedDir);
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
                console.log(`INFO: Found session in subdirectory: ${subdir}`);
                return subFiles[0].path;
            }
        }

        console.error(`ERROR: No JSONL files found in ${directory}`);
        return null;
    }

    console.log(`INFO: Found session: ${files[0].name}`);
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
        console.error(`ERROR: JSONL file not found: ${jsonlPath}`);
        process.exit(1);
    }

    console.log(`Session Analyzer v${CONFIG.version}`);
    console.log(`Analyzing: ${jsonlPath}`);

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

    console.log(`Processed ${lineCount} lines`);

    // Process findings
    const processedFindings = processFindings(findings);
    const stats = generateStats(processedFindings);

    console.log(`Findings: ${stats.total} total`);
    console.log(`  Knowledge: ${stats.by_type.knowledge}`);
    console.log(`  Positive: ${stats.by_type.positive}`);
    console.log(`  Negative: ${stats.by_type.negative}`);
    console.log(`  Memory: ${stats.by_type.memory}`);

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

    // Determine output path
    const root = getFrameworkRoot();
    if (!outputPath) {
        const outputDir = path.join(root, CONFIG.defaultOutputDir);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
        const sessionName = path.basename(jsonlPath, '.jsonl');
        outputPath = path.join(outputDir, `session-analysis-${sessionName}.json`);
    }

    // Write output
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');
    console.log(`Output written: ${outputPath}`);

    return { outputPath, stats };
}

module.exports = {
    getClaudeProjectsDir,
    getProjectSlug,
    findCurrentSessionFile,
    findMostRecentJsonl,
    getFrameworkRoot,
    analyzeSession,
};
