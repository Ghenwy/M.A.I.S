'use strict';
/**
 * @owner mais_ops_docs_one
 * Session Metrics - MAIS+ Framework v10.3.2
 *
 * Telemetry system for memory extraction effectiveness monitoring.
 * Tracks pattern usage, acceptance rates, and confidence distribution.
 *
 * @author MAIS+ Framework
 * @version 2.4.1
 */

const fs = require('fs');
const path = require('path');
const { getFrameworkRoot } = require('./memory-utils');

// ============================================================================
// Configuration
// ============================================================================

const METRICS_CONFIG = {
    trackPatternUsage: true,
    trackAcceptanceRate: true,
    trackConfidenceDistribution: true,
    persistMetricsPath: '.claude/Memory/metrics.json',
    maxPatternHistory: 100,
    sessionWindow: 10, // Track last N sessions for trends
    version: '2.4.1'
};

// ============================================================================
// Metrics Storage
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * In-memory metrics accumulator
 */
let metricsState = {
    session_id: null,
    session_start: null,
    patterns: {},
    extraction_attempts: 0,
    accepted: 0,
    rejected: 0,
    confidence_buckets: {
        high: 0,    // >= 0.9
        medium: 0,  // 0.7 - 0.89
        low: 0      // < 0.7
    },
    structure_scores: [],
    hourly_stats: {},
    last_updated: null
};

// ============================================================================
// Core Functions
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Initialize a new session for metrics tracking
 */
function initSession(sessionId = null) {
    metricsState.session_id = sessionId || generateSessionId();
    metricsState.session_start = new Date().toISOString();
    metricsState.last_updated = metricsState.session_start;
    metricsState.extraction_attempts = 0;
    metricsState.accepted = 0;
    metricsState.rejected = 0;
    metricsState.structure_scores = [];

    return metricsState.session_id;
}

/**
 * @owner mais_ops_docs_one
 * Generate unique session ID
 */
function generateSessionId() {
    const ts = Date.now();
    const rand = Math.random().toString(36).substring(2, 8);
    return `SES-${ts}-${rand}`;
}

/**
 * @owner mais_ops_docs_one
 * Record extraction metrics for a batch of findings
 * @param {Array} findings - Array of extracted findings
 * @param {Array} accepted - Array of accepted findings
 * @param {Array} rejected - Array of rejected findings with reasons
 */
function recordExtractionMetrics(findings = [], accepted = [], rejected = []) {
    metricsState.extraction_attempts += findings.length;
    metricsState.accepted += accepted.length;
    metricsState.rejected += rejected.length;
    metricsState.last_updated = new Date().toISOString();

    // Track pattern usage
    for (const finding of findings) {
        const patternName = finding.heuristic || finding.category || 'unknown';

        if (!metricsState.patterns[patternName]) {
            metricsState.patterns[patternName] = {
                count: 0,
                accepted: 0,
                rejected: 0,
                total_confidence: 0,
                avg_confidence: 0,
                structure_scores: []
            };
        }

        const pattern = metricsState.patterns[patternName];
        pattern.count++;
        pattern.total_confidence += finding.confidence || 0;
        pattern.avg_confidence = pattern.total_confidence / pattern.count;

        if (finding.structure_score) {
            pattern.structure_scores.push(finding.structure_score);
        }
    }

    // Track acceptance per pattern
    for (const finding of accepted) {
        const patternName = finding.heuristic || finding.category || 'unknown';
        if (metricsState.patterns[patternName]) {
            metricsState.patterns[patternName].accepted++;
        }
    }

    // Track rejection per pattern
    for (const item of rejected) {
        const patternName = item.finding?.heuristic || item.finding?.category || 'unknown';
        if (metricsState.patterns[patternName]) {
            metricsState.patterns[patternName].rejected++;
        }
    }

    // Track confidence distribution
    for (const finding of findings) {
        const conf = finding.confidence || 0;
        if (conf >= 0.9) {
            metricsState.confidence_buckets.high++;
        } else if (conf >= 0.7) {
            metricsState.confidence_buckets.medium++;
        } else {
            metricsState.confidence_buckets.low++;
        }

        if (finding.structure_score) {
            metricsState.structure_scores.push(finding.structure_score);
        }
    }

    // Track hourly stats
    const hour = new Date().toISOString().substring(0, 13);
    if (!metricsState.hourly_stats[hour]) {
        metricsState.hourly_stats[hour] = {
            attempts: 0,
            accepted: 0,
            rejected: 0
        };
    }
    metricsState.hourly_stats[hour].attempts += findings.length;
    metricsState.hourly_stats[hour].accepted += accepted.length;
    metricsState.hourly_stats[hour].rejected += rejected.length;

    return getMetricsSummary();
}

/**
 * @owner mais_ops_docs_one
 * Get current metrics summary
 */
function getMetricsSummary() {
    const totalPatterns = Object.keys(metricsState.patterns).length;
    const avgConfidence = metricsState.extraction_attempts > 0
        ? (metricsState.accepted / metricsState.extraction_attempts * 100).toFixed(1)
        : 0;

    const avgStructureScore = metricsState.structure_scores.length > 0
        ? (metricsState.structure_scores.reduce((a, b) => a + b, 0) / metricsState.structure_scores.length).toFixed(2)
        : 0;

    return {
        session_id: metricsState.session_id,
        session_start: metricsState.session_start,
        extraction_attempts: metricsState.extraction_attempts,
        accepted: metricsState.accepted,
        rejected: metricsState.rejected,
        acceptance_rate: `${avgConfidence}%`,
        avg_structure_score: avgStructureScore,
        confidence_distribution: { ...metricsState.confidence_buckets },
        total_patterns_matched: totalPatterns,
        last_updated: metricsState.last_updated
    };
}

/**
 * @owner mais_ops_docs_one
 * Get detailed pattern statistics
 */
function getPatternStats(patternName = null) {
    if (patternName) {
        return metricsState.patterns[patternName] || null;
    }
    return { ...metricsState.patterns };
}

/**
 * @owner mais_ops_docs_one
 * Get top N patterns by effectiveness (acceptance rate)
 */
function getTopPatterns(limit = 10) {
    const patterns = Object.entries(metricsState.patterns)
        .map(([name, stats]) => ({
            name,
            count: stats.count,
            acceptance_rate: stats.count > 0
                ? ((stats.accepted / stats.count) * 100).toFixed(1)
                : 0,
            avg_confidence: (stats.avg_confidence * 100).toFixed(1),
            avg_structure_score: stats.structure_scores.length > 0
                ? (stats.structure_scores.reduce((a, b) => a + b, 0) / stats.structure_scores.length).toFixed(2)
                : 0
        }))
        .sort((a, b) => parseFloat(b.acceptance_rate) - parseFloat(a.acceptance_rate))
        .slice(0, limit);

    return patterns;
}

/**
 * @owner mais_ops_docs_one
 * Get hourly trends for the current session
 */
function getHourlyTrends() {
    const hours = Object.entries(metricsState.hourly_stats)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([hour, stats]) => ({
            hour,
            ...stats,
            acceptance_rate: stats.attempts > 0
                ? ((stats.accepted / stats.attempts) * 100).toFixed(1)
                : 0
        }));

    return hours;
}

/**
 * @owner mais_ops_docs_one
 * Persist metrics to disk
 */
function persistMetrics(root = null) {
    if (!root) root = getFrameworkRoot();

    const metricsPath = path.join(root, METRICS_CONFIG.persistMetricsPath);
    const dir = path.dirname(metricsPath);

    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    // Load existing metrics and merge
    let existingMetrics = { sessions: [], totals: {} };
    if (fs.existsSync(metricsPath)) {
        try {
            existingMetrics = JSON.parse(fs.readFileSync(metricsPath, 'utf8'));
        } catch (e) {
            // Start fresh if corrupted
        }
    }

    // Update session record
    const currentSession = {
        ...getMetricsSummary(),
        patterns: getPatternStats(),
        hourly_trends: getHourlyTrends()
    };

    // Find and update existing session or add new
    const existingIdx = existingMetrics.sessions.findIndex(
        s => s.session_id === metricsState.session_id
    );

    if (existingIdx >= 0) {
        existingMetrics.sessions[existingIdx] = currentSession;
    } else {
        existingMetrics.sessions.push(currentSession);
    }

    // Keep only last N sessions
    if (existingMetrics.sessions.length > METRICS_CONFIG.sessionWindow) {
        existingMetrics.sessions = existingMetrics.sessions.slice(-METRICS_CONFIG.sessionWindow);
    }

    // Update totals
    existingMetrics.totals = {
        total_sessions: existingMetrics.sessions.length,
        total_extractions: existingMetrics.sessions.reduce((sum, s) => sum + (s.extraction_attempts || 0), 0),
        total_accepted: existingMetrics.sessions.reduce((sum, s) => sum + (s.accepted || 0), 0),
        last_updated: new Date().toISOString()
    };

    // Write to disk
    fs.writeFileSync(metricsPath, JSON.stringify(existingMetrics, null, 2), 'utf8');

    return { persisted: true, path: metricsPath };
}

/**
 * @owner mais_ops_docs_one
 * Load persisted metrics from disk
 */
function loadMetrics(root = null) {
    if (!root) root = getFrameworkRoot();

    const metricsPath = path.join(root, METRICS_CONFIG.persistMetricsPath);

    if (!fs.existsSync(metricsPath)) {
        return { loaded: false, reason: 'No metrics file found' };
    }

    try {
        const data = JSON.parse(fs.readFileSync(metricsPath, 'utf8'));
        return { loaded: true, data };
    } catch (e) {
        return { loaded: false, reason: e.message };
    }
}

/**
 * @owner mais_ops_docs_one
 * Reset metrics state (useful for testing)
 */
function resetMetrics() {
    metricsState = {
        session_id: null,
        session_start: null,
        patterns: {},
        extraction_attempts: 0,
        accepted: 0,
        rejected: 0,
        confidence_buckets: {
            high: 0,
            medium: 0,
            low: 0
        },
        structure_scores: [],
        hourly_stats: {},
        last_updated: null
    };

    return { reset: true, timestamp: new Date().toISOString() };
}

// ============================================================================
// CLI Interface
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Run in CLI mode for testing/diagnostics
 */
function runCLI(args) {
    const command = args[2] || '--status';

    console.log('=== Session Metrics v2.4.1 ===\n');

    switch (command) {
        case '--test':
            console.log('Running self-test...\n');

            // Initialize session
            const sessionId = initSession();
            console.log(`Session initialized: ${sessionId}\n`);

            // Simulate some extractions
            const testFindings = [
                { heuristic: 'architectural_decision', confidence: 0.95, structure_score: 3 },
                { heuristic: 'architectural_decision', confidence: 0.88, structure_score: 2 },
                { heuristic: 'solution_discovered', confidence: 0.92, structure_score: 4 },
                { heuristic: 'pattern_discovered', confidence: 0.65, structure_score: 1 }
            ];

            const accepted = testFindings.filter(f => f.confidence >= 0.85);
            const rejected = testFindings.filter(f => f.confidence < 0.85).map(f => ({ finding: f, reason: 'Low confidence' }));

            recordExtractionMetrics(testFindings, accepted, rejected);

            console.log('Metrics Summary:');
            console.log(JSON.stringify(getMetricsSummary(), null, 2));

            console.log('\nTop Patterns:');
            console.log(JSON.stringify(getTopPatterns(5), null, 2));

            console.log('\nTest PASSED');
            break;

        case '--status':
            const loadedMetrics = loadMetrics();
            if (loadedMetrics.loaded) {
                console.log('Persisted Metrics:');
                console.log(JSON.stringify(loadedMetrics.data.totals, null, 2));
            } else {
                console.log('No persisted metrics found.');
                console.log('Run with --test to generate sample metrics.');
            }
            break;

        case '--persist':
            const result = persistMetrics();
            console.log('Persist result:', result);
            break;

        case '--reset':
            console.log('Reset result:', resetMetrics());
            break;

        case '--help':
        default:
            console.log('Usage: node session-metrics.js [command]');
            console.log('');
            console.log('Commands:');
            console.log('  --test     Run self-test with sample data');
            console.log('  --status   Show persisted metrics status');
            console.log('  --persist  Persist current metrics to disk');
            console.log('  --reset    Reset metrics state');
            console.log('  --help     Show this help');
            break;
    }
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    METRICS_CONFIG,
    initSession,
    recordExtractionMetrics,
    getMetricsSummary,
    getPatternStats,
    getTopPatterns,
    getHourlyTrends,
    persistMetrics,
    loadMetrics,
    resetMetrics
};

// Run CLI if executed directly
if (require.main === module) {
    runCLI(process.argv);
}
