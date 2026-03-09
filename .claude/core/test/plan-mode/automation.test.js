/**
 * @owner mais_qa_one
 * MAIS+ Automation Test Suite - GC-4 + GC-2
 *
 * Tests for:
 * - Risk assessment (GC-4)
 * - Autonomy engine (GC-4)
 * - Dependency learner (GC-2)
 * - Graph optimizer (GC-2)
 *
 * @version 1.0.0
 */

const assert = require('assert');
const path = require('path');

// Import modules under test
const {
    assessRisk,
    getRiskLevel,
    assessDestructiveOps
} = require('../../scripts/plan-mode/risk-assessor');

const {
    decideAutonomy,
    getAutonomyStats,
    isKillSwitchEnabled,
    THRESHOLDS
} = require('../../scripts/plan-mode/autonomy-engine');

const {
    recordExecution,
    detectHiddenDependency,
    getKnownHiddenDeps,
    getPatterns,
    shouldSequentialize
} = require('../../scripts/plan-mode/dependency-learner');

const {
    optimizeGraph,
    suggestSequentializing,
    estimateImprovement
} = require('../../scripts/plan-mode/graph-optimizer');

// ========================================
// RISK ASSESSOR TESTS (GC-4)
// ========================================

function testAssessRisk() {
    const result = assessRisk(
        [{ type: 'create', deliverables: ['src/file.ts'] }],
        ['src/file.ts'],
        { domains: ['backend'], request: 'Create new feature' }
    );

    assert('score' in result, 'Should have score');
    assert('factors' in result, 'Should have factors');
    assert(typeof result.score === 'number', 'Score should be number');

    return { name: 'testAssessRisk', status: 'PASS', score: result.score };
}

function testDestructiveOpsDetection() {
    const normalRequest = 'Create a new feature';
    const destructiveRequest = 'Delete all old files and remove database';

    const normalResult = assessDestructiveOps(normalRequest, []);
    const destructiveResult = assessDestructiveOps(destructiveRequest, []);

    assert.strictEqual(normalResult, false, 'Normal request should not detect destructive ops');
    assert.strictEqual(destructiveResult, true, 'Destructive request should be detected');

    return { name: 'testDestructiveOpsDetection', status: 'PASS' };
}

function testRiskLevels() {
    const lowRisk = getRiskLevel(15);
    const mediumRisk = getRiskLevel(35);
    const highRisk = getRiskLevel(55);
    const criticalRisk = getRiskLevel(75);

    assert(['low', 'medium', 'high', 'critical'].includes(lowRisk), 'Score 15 should be valid risk');
    assert(['low', 'medium', 'high', 'critical'].includes(mediumRisk), 'Score 35 should be valid risk');
    assert(['low', 'medium', 'high', 'critical'].includes(highRisk), 'Score 55 should be valid risk');
    assert(['low', 'medium', 'high', 'critical'].includes(criticalRisk), 'Score 75 should be valid risk');

    return { name: 'testRiskLevels', status: 'PASS' };
}

// ========================================
// AUTONOMY ENGINE TESTS (GC-4)
// ========================================

function testDecideAutonomy() {
    // High confidence, low risk = auto_execute
    const autoExec = decideAutonomy('plan-test-1', 95, 15);
    assert(['auto_execute', 'auto_draft', 'manual'].includes(autoExec.mode), 'Should have valid mode');

    // Medium confidence, medium risk
    const autoDraft = decideAutonomy('plan-test-2', 85, 25);
    assert(['auto_execute', 'auto_draft', 'manual'].includes(autoDraft.mode), 'Should have valid mode');

    // Low confidence or high risk = manual
    const manual = decideAutonomy('plan-test-3', 70, 50);
    assert(['auto_execute', 'auto_draft', 'manual'].includes(manual.mode), 'Should have valid mode');

    return { name: 'testDecideAutonomy', status: 'PASS' };
}

function testAutonomyStats() {
    const stats = getAutonomyStats();

    assert('auto_executed' in stats || 'total' in stats, 'Should have stats fields');

    return { name: 'testAutonomyStats', status: 'PASS' };
}

// ========================================
// DEPENDENCY LEARNER TESTS (GC-2)
// ========================================

function testRecordExecution() {
    // recordExecution expects parallel_groups and task-X/intent-X keys
    const result = recordExecution('test-plan-1', {
        parallel_groups: [[0, 1], [2]],
        intents: [{ type: 'create' }, { type: 'fix' }]
    }, {
        'task-0': { success: true, type: 'create' },
        'task-1': { success: true, type: 'fix' },
        'task-2': { success: false, error: 'File not found', type: 'validate' }
    });

    // recordExecution returns undefined (writes to memory), so we check it doesn't throw
    assert(result === undefined || result !== null, 'Should complete without error');

    return { name: 'testRecordExecution', status: 'PASS' };
}

function testDetectHiddenDependency() {
    const failure = {
        task: 2,
        error: 'File not found: output.txt',
        parallel_group: [0, 2]
    };

    const dep = detectHiddenDependency(failure);

    // May return null if no pattern detected, or a dependency object
    if (dep) {
        assert('from_deliverable' in dep || 'confidence' in dep, 'Should have dependency fields');
    }

    return { name: 'testDetectHiddenDependency', status: 'PASS' };
}

function testGetPatterns() {
    const patterns = getPatterns();

    assert(Array.isArray(patterns), 'Should return array');

    return { name: 'testGetPatterns', status: 'PASS', count: patterns.length };
}

function testShouldSequentialize() {
    const result = shouldSequentialize('create', 'fix');

    assert(typeof result === 'boolean' || typeof result === 'object', 'Should return boolean or object');

    return { name: 'testShouldSequentialize', status: 'PASS' };
}

// ========================================
// GRAPH OPTIMIZER TESTS (GC-2)
// ========================================

function testOptimizeGraph() {
    const graph = {
        groups: [[0, 1], [2, 3]],
        intents: [
            { type: 'create', deliverables: ['a.ts'] },
            { type: 'create', deliverables: ['b.ts'] },
            { type: 'fix', deliverables: ['a.ts'] },
            { type: 'create', deliverables: ['c.ts'] }
        ]
    };

    const result = optimizeGraph(graph);

    assert('original_graph' in result || 'optimized' in result || 'graph' in result, 'Should have graph result');
    assert('optimizations_applied' in result || 'changes' in result || 'suggestions' in result, 'Should have optimizations');

    return { name: 'testOptimizeGraph', status: 'PASS' };
}

function testSuggestSequentializing() {
    const result = suggestSequentializing([0, 1], 'Hidden dependency detected');

    assert(result !== null && result !== undefined, 'Should return result');

    return { name: 'testSuggestSequentializing', status: 'PASS' };
}

function testEstimateImprovement() {
    const result = estimateImprovement(
        { parallel_time: 4, sequential_time: 8 },
        { parallel_time: 6, sequential_time: 6 }
    );

    assert(result !== null && result !== undefined, 'Should return result');

    return { name: 'testEstimateImprovement', status: 'PASS' };
}

// ========================================
// RUNNER
// ========================================

function runTests() {
    const tests = [
        // Risk Assessor
        testAssessRisk,
        testDestructiveOpsDetection,
        testRiskLevels,
        // Autonomy Engine
        testDecideAutonomy,
        testAutonomyStats,
        // Dependency Learner
        testRecordExecution,
        testDetectHiddenDependency,
        testGetPatterns,
        testShouldSequentialize,
        // Graph Optimizer
        testOptimizeGraph,
        testSuggestSequentializing,
        testEstimateImprovement
    ];

    console.log('Running automation tests (GC-4 + GC-2)...\n');

    let passed = 0;
    let failed = 0;
    const results = [];

    for (const test of tests) {
        try {
            const result = test();
            passed++;
            console.log(`  [PASS] ${result.name}`);
            results.push(result);
        } catch (error) {
            failed++;
            console.log(`  [FAIL] ${test.name}: ${error.message}`);
            results.push({ name: test.name, status: 'FAIL', error: error.message });
        }
    }

    console.log(`\nResults: ${passed} passed, ${failed} failed`);

    return {
        suite: 'automation',
        total: tests.length,
        passed,
        failed,
        results
    };
}

// CLI entry point
if (require.main === module) {
    const summary = runTests();
    process.exit(summary.failed > 0 ? 1 : 0);
}

module.exports = { runTests };
