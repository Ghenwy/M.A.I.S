#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Memory Health Check - Run periodically to ensure system health
 *
 * v2.4.1 - Added integration with session-metrics, memory-prioritizer, mais-learn-auto
 *
 * Usage: node memory-health-check.js [--fix] [--extended]
 */

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = process.cwd() || process.env.FRAMEWORK_ROOT;
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');

// Optional imports for extended checks
let sessionMetrics = null;
let memoryPrioritizer = null;
let autoLearn = null;

try {
    sessionMetrics = require('./session-metrics');
} catch (e) { /* Module not available */ }

try {
    memoryPrioritizer = require('./memory-prioritizer');
} catch (e) { /* Module not available */ }

try {
    autoLearn = require('../learning/mais-learn-auto');
} catch (e) { /* Module not available */ }

function checkMemoryHealth(options = {}) {
    const { extended = false } = options;
    const report = {
        timestamp: new Date().toISOString(),
        version: '2.4.1',
        checks: {},
        issues: [],
        recommendations: [],
        modules: {}
    };

    // 1. Check file sizes
    const files = ['agentMemory.json', 'frameworkMemory.json', 'maisMemory.json'];
    for (const file of files) {
        const filePath = path.join(MEMORY_DIR, file);
        if (fs.existsSync(filePath)) {
            const stat = fs.statSync(filePath);
            const sizeKB = Math.round(stat.size / 1024);
            report.checks[file] = { sizeKB, exists: true };

            if (file === 'frameworkMemory.json' && sizeKB > 200) {
                report.issues.push(`${file} > 200KB - consider compaction`);
            }
            if (file === 'maisMemory.json' && sizeKB > 500) {
                report.issues.push(`${file} > 500KB - review patterns`);
            }
        } else {
            report.checks[file] = { exists: false };
            report.issues.push(`${file} MISSING`);
        }
    }

    // 2. Check entry counts
    try {
        const fwPath = path.join(MEMORY_DIR, 'frameworkMemory.json');
        if (fs.existsSync(fwPath)) {
            const fw = JSON.parse(fs.readFileSync(fwPath));
            const entries = fw?.knowledge_base?.entries || fw?.entries || [];
            report.checks.frameworkEntries = entries.length;
            if (entries.length > 45) {
                report.issues.push(`frameworkMemory at ${entries.length}/50 entries - FIFO pending`);
            }

            // v2.4.1 - Check structure_score distribution
            const withStructure = entries.filter(e => e.structure_score !== undefined).length;
            report.checks.structureCoverage = `${withStructure}/${entries.length}`;
            if (entries.length > 5 && withStructure < entries.length * 0.5) {
                report.recommendations.push('Low structure_score coverage - consider re-extraction');
            }
        }

        const maisPath = path.join(MEMORY_DIR, 'maisMemory.json');
        if (fs.existsSync(maisPath)) {
            const mais = JSON.parse(fs.readFileSync(maisPath));
            const posCount = mais?.behaviors?.positive?.length || 0;
            const negCount = mais?.behaviors?.negative?.length || 0;
            report.checks.patterns = { positive: posCount, negative: negCount };

            if (posCount + negCount < 5) {
                report.recommendations.push('Low pattern count - run /mais-learn more often');
            }
        }
    } catch (e) {
        report.issues.push(`Parse error: ${e.message}`);
    }

    // 3. Check last maintenance
    const logFile = path.join(PROJECT_ROOT, '.claude/Framework/temp/logs/memory-maintenance.log');
    if (fs.existsSync(logFile)) {
        const stat = fs.statSync(logFile);
        const hoursSince = (Date.now() - stat.mtime) / (1000 * 60 * 60);
        report.checks.lastMaintenance = `${Math.round(hoursSince)}h ago`;
        if (hoursSince > 24) {
            report.recommendations.push('Last maintenance > 24h - hooks may not be running');
        }
    } else {
        report.checks.lastMaintenance = 'never';
    }

    // 4. v2.4.1 - Check metrics file
    const metricsPath = path.join(MEMORY_DIR, 'metrics.json');
    if (fs.existsSync(metricsPath)) {
        try {
            const metrics = JSON.parse(fs.readFileSync(metricsPath));
            report.checks.metrics = {
                sessions: metrics.sessions?.length || 0,
                totalExtractions: metrics.totals?.total_extractions || 0
            };
        } catch (e) {
            report.checks.metrics = { error: e.message };
        }
    } else {
        report.checks.metrics = { exists: false };
    }

    // 5. v2.4.1 - Check auto-learn events
    const autoLearnPath = path.join(MEMORY_DIR, 'auto-learn-events.json');
    if (fs.existsSync(autoLearnPath)) {
        try {
            const events = JSON.parse(fs.readFileSync(autoLearnPath));
            report.checks.autoLearnEvents = events.length;
            const recentEvents = events.filter(e => {
                const eventTime = new Date(e.logged_at).getTime();
                return (Date.now() - eventTime) < 24 * 60 * 60 * 1000;
            }).length;
            report.checks.recentAutoLearns = recentEvents;
        } catch (e) {
            report.checks.autoLearnEvents = { error: e.message };
        }
    } else {
        report.checks.autoLearnEvents = 0;
    }

    // 6. Extended checks using new modules
    if (extended) {
        report.modules.sessionMetrics = sessionMetrics ? 'available' : 'not available';
        report.modules.memoryPrioritizer = memoryPrioritizer ? 'available' : 'not available';
        report.modules.autoLearn = autoLearn ? 'available' : 'not available';

        // Get auto-learn stats if available
        if (autoLearn) {
            try {
                report.checks.autoLearnStats = autoLearn.getStats();
            } catch (e) {
                report.checks.autoLearnStats = { error: e.message };
            }
        }

        // Get prioritizer report if available
        if (memoryPrioritizer) {
            try {
                const priorityReport = memoryPrioritizer.generatePriorityReport(PROJECT_ROOT);
                report.checks.prioritySummary = priorityReport.summary;
            } catch (e) {
                report.checks.prioritySummary = { error: e.message };
            }
        }

        // Get metrics summary if available
        if (sessionMetrics) {
            try {
                const loadedMetrics = sessionMetrics.loadMetrics(PROJECT_ROOT);
                if (loadedMetrics.loaded) {
                    report.checks.persistedMetrics = loadedMetrics.data.totals;
                }
            } catch (e) {
                report.checks.persistedMetrics = { error: e.message };
            }
        }
    }

    return report;
}

// CLI handling
const args = process.argv.slice(2);
const extended = args.includes('--extended');
const fix = args.includes('--fix');

// Run
const report = checkMemoryHealth({ extended });
console.log(JSON.stringify(report, null, 2));

// Exit with error if issues
if (report.issues.length > 0) {
    process.exit(1);
}
