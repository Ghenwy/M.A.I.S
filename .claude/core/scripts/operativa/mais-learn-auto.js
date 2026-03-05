#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS-Learn-Auto - Automatic Session Learning Extractor
 *
 * Runs automatically on PreCompact hook to extract learnings from session
 * and write high-confidence findings to memory.
 *
 * Threshold: confidence >= 0.8 for auto-write
 *
 * @created 2026-02-18
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readJson } = require('../shared/file-utils');

// Configuration
const CONFIG = {
    minConfidence: 0.8,      // Only auto-write high confidence findings
    maxPerCategory: 3,       // Max entries to write per category
    maxContentLength: 200,   // Truncate content for memory
    version: '1.0.0'
};

// Get framework root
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

// Find current session JSONL
function findCurrentSession() {
    const envSession = process.env.CLAUDE_SESSION_FILE;
    if (envSession && fs.existsSync(envSession)) {
        return envSession;
    }

    const homeDir = process.env.HOME || process.env.USERPROFILE || process.env.HOMEPATH;
    if (!homeDir) return null;

    const projectsDir = path.join(homeDir, '.claude', 'projects');
    if (!fs.existsSync(projectsDir)) return null;

    // Find project directory
    const cwd = process.cwd();
    const projectName = path.basename(cwd);
    const projectSlug = projectName.replace(/[^a-zA-Z0-9-]/g, '-');
    const projectDir = path.join(projectsDir, projectSlug);

    if (!fs.existsSync(projectDir)) {
        // Try to find matching directory
        const dirs = fs.readdirSync(projectsDir).filter(d => {
            return fs.statSync(path.join(projectsDir, d)).isDirectory() &&
                   d.toLowerCase().includes(projectSlug.toLowerCase().substring(0, 10));
        });
        if (dirs.length === 0) return null;
        return findMostRecentJsonl(path.join(projectsDir, dirs[0]));
    }

    return findMostRecentJsonl(projectDir);
}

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

    return files.length > 0 ? files[0].path : null;
}

// Main execution
function main() {
    console.log(`MAIS-Learn-Auto v${CONFIG.version}`);
    console.log('='.repeat(40));

    const root = getFrameworkRoot();
    console.log(`Framework root: ${root}`);

    // Find session file
    const sessionFile = findCurrentSession();
    if (!sessionFile) {
        console.log('No session file found. Skipping.');
        return;
    }
    console.log(`Session: ${path.basename(sessionFile)}`);

    // Run session analyzer
    let analysisPath;
    try {
        const analyzerPath = path.join(root, '.claude', 'core', 'scripts', 'operativa', 'session-analyzer.js');
        const output = execSync(`node "${analyzerPath}" "${sessionFile}"`, {
            encoding: 'utf8',
            timeout: 60000,
            cwd: root
        });

        // Find output path from output
        const match = output.match(/Output written: (.+)/);
        if (match) {
            analysisPath = match[1].trim();
        }
    } catch (e) {
        console.log('Session analyzer failed. Skipping.');
        return;
    }

    if (!analysisPath || !fs.existsSync(analysisPath)) {
        console.log('No analysis output found. Skipping.');
        return;
    }

    // Load analysis
    let analysis;
    try {
        analysis = readJson(analysisPath);
    } catch (e) {
        console.log('Failed to parse analysis. Skipping.');
        return;
    }

    const stats = analysis.stats || {};
    console.log(`\nFindings: ${stats.total || 0} total`);
    console.log(`  Knowledge: ${stats.by_type?.knowledge || 0}`);
    console.log(`  Positive: ${stats.by_type?.positive || 0}`);
    console.log(`  Negative: ${stats.by_type?.negative || 0}`);

    // Filter high confidence findings
    const findings = analysis.findings || {};
    const highConfidence = {
        knowledge: (findings.knowledge || []).filter(f => f.confidence >= CONFIG.minConfidence).slice(0, CONFIG.maxPerCategory),
        positive: (findings.positive || []).filter(f => f.confidence >= CONFIG.minConfidence).slice(0, CONFIG.maxPerCategory),
        negative: (findings.negative || []).filter(f => f.confidence >= CONFIG.minConfidence).slice(0, CONFIG.maxPerCategory)
    };

    console.log(`\nHigh confidence (>=${CONFIG.minConfidence}):`);
    console.log(`  Knowledge: ${highConfidence.knowledge.length}`);
    console.log(`  Positive: ${highConfidence.positive.length}`);
    console.log(`  Negative: ${highConfidence.negative.length}`);

    // Load memory bank writer with graceful fallback (F-013 fix)
    let MemoryWriter;
    try {
        MemoryWriter = require('./memory-bank-writer.js');
    } catch (e) {
        console.log('\n[WARN] memory-bank-writer.js not available - skipping auto-write');
        console.log(`  Reason: ${e.message}`);
        console.log('  Hint: Run /mais_start to install npm dependencies');
        return;
    }

    const results = {
        frameworkMemory: 0,
        maisMemoryPositive: 0,
        maisMemoryNegative: 0,
        errors: []
    };

    // Write knowledge to frameworkMemory
    for (const finding of highConfidence.knowledge) {
        try {
            const details = truncate(finding.content_preview || finding.matched_text, CONFIG.maxContentLength);
            const result = MemoryWriter.writeFrameworkMemory(
                root,
                details,
                finding.heuristic || 'session_analysis',
                `When ${finding.category || 'pattern'} detected, consider this approach`,
                {
                    session_id: analysis.meta?.source_file ? path.basename(analysis.meta.source_file) : 'unknown',
                    line: finding.line,
                    column: finding.column_start,
                    confidence: finding.confidence
                }
            );
            if (result.success && !result.duplicate) {
                results.frameworkMemory++;
            }
        } catch (e) {
            results.errors.push(`K: ${e.message}`);
        }
    }

    // Write positive to maisMemory
    for (const finding of highConfidence.positive) {
        try {
            const details = truncate(finding.content_preview || finding.matched_text, CONFIG.maxContentLength);
            const result = MemoryWriter.writeMaisMemory(
                root,
                'positive',
                details,
                finding.heuristic || 'session_analysis',
                `${finding.category || 'success'} pattern indicates successful approach`,
                {
                    session_id: analysis.meta?.source_file ? path.basename(analysis.meta.source_file) : 'unknown',
                    line: finding.line,
                    column: finding.column_start,
                    confidence: finding.confidence,
                    heuristic: finding.heuristic
                }
            );
            if (result.success && !result.duplicate) {
                results.maisMemoryPositive++;
            }
        } catch (e) {
            results.errors.push(`P: ${e.message}`);
        }
    }

    // Write negative to maisMemory
    for (const finding of highConfidence.negative) {
        try {
            const details = truncate(finding.content_preview || finding.matched_text, CONFIG.maxContentLength);
            const result = MemoryWriter.writeMaisMemory(
                root,
                'negative',
                details,
                finding.heuristic || 'session_analysis',
                `Avoid ${finding.category || 'error'} pattern - indicates problematic approach`,
                {
                    session_id: analysis.meta?.source_file ? path.basename(analysis.meta.source_file) : 'unknown',
                    line: finding.line,
                    column: finding.column_start,
                    confidence: finding.confidence,
                    heuristic: finding.heuristic
                }
            );
            if (result.success && !result.duplicate) {
                results.maisMemoryNegative++;
            }
        } catch (e) {
            results.errors.push(`N: ${e.message}`);
        }
    }

    // Summary
    console.log('\n' + '='.repeat(40));
    console.log('AUTO-WRITE RESULTS:');
    console.log(`  frameworkMemory: ${results.frameworkMemory} entries`);
    console.log(`  maisMemory (+): ${results.maisMemoryPositive} entries`);
    console.log(`  maisMemory (-): ${results.maisMemoryNegative} entries`);

    if (results.errors.length > 0) {
        console.log(`  Errors: ${results.errors.length}`);
    }

    const total = results.frameworkMemory + results.maisMemoryPositive + results.maisMemoryNegative;
    if (total > 0) {
        console.log(`\nTotal: ${total} learnings saved to memory.`);
    } else {
        console.log('\nNo new learnings to save (all duplicates or below threshold).');
    }
}

function truncate(text, maxLength) {
    if (!text) return '';
    text = text.replace(/\s+/g, ' ').trim();
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}

// Run
main();
