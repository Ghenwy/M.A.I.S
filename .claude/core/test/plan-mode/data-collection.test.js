/**
 * @owner mais_qa_one
 * MAIS+ Data Collection Test Suite - MR-4 + MR-1
 *
 * Tests for:
 * - Effort tracking (MR-4)
 * - Effort calibration (MR-4)
 * - Agent scorecard (MR-1)
 * - Agent ranking (MR-1)
 *
 * @version 1.0.0
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');

// Import modules under test
const {
    recordEstimation,
    recordActual,
    getVariance,
    getEffortRecords,
    getVarianceStats
} = require('../../scripts/plan-mode/effort-tracker');

const {
    calculateCalibration,
    applyCalibration,
    getCalibrationFactors,
    resetCalibration
} = require('../../scripts/plan-mode/effort-calibration');

const {
    updatePerformance,
    getAgentStats,
    getBestAgentFor,
    getAllPerformances,
    initializeAllAgents
} = require('../../scripts/plan-mode/agent-scorecard');

const {
    rankAgentsFor,
    getTopAgents,
    getRecommendation,
    compareAgents,
    getDomainAgents
} = require('../../scripts/plan-mode/agent-ranker');

// ========================================
// EFFORT TRACKER TESTS (MR-4)
// ========================================

function testRecordEstimation() {
    const result = recordEstimation(
        'test-plan-001',
        'create',
        'backend',
        'mais_back_one',
        5.0
    );

    assert(result.success, 'Should return success');
    assert(result.record_id, 'Should have record_id');

    return { name: 'testRecordEstimation', status: 'PASS' };
}

function testRecordActual() {
    // First create estimation
    recordEstimation('test-plan-002', 'fix', 'frontend', 'mais_front_one', 3.0);

    // Then record actual
    const result = recordActual('test-plan-002', 3.6);

    assert(result.success, 'Should return success');
    assert.strictEqual(typeof result.variance, 'number', 'Should have variance');

    return { name: 'testRecordActual', status: 'PASS', variance: result.variance };
}

function testGetVariance() {
    recordEstimation('test-plan-003', 'refactor', 'qa', 'mais_qa_one', 2.0);
    recordActual('test-plan-003', 2.5);

    const result = getVariance('test-plan-003');

    assert(result !== null, 'Should return variance data');
    assert.strictEqual(typeof result.variance, 'number', 'Variance should be number');

    return { name: 'testGetVariance', status: 'PASS', result };
}

function testGetVarianceStats() {
    const result = getVarianceStats();

    assert('sample_size' in result, 'Should have sample_size');
    assert('avg_variance' in result, 'Should have avg_variance');

    return { name: 'testGetVarianceStats', status: 'PASS', sample_size: result.sample_size };
}

// ========================================
// EFFORT CALIBRATION TESTS (MR-4)
// ========================================

function testApplyCalibration() {
    const result = applyCalibration(5.0, 'create', 'backend', 'mais_back_one');

    assert('base_hours' in result, 'Should have base_hours');
    assert('calibrated_hours' in result, 'Should have calibrated_hours');
    assert('multipliers' in result, 'Should have multipliers');
    assert('confidence' in result, 'Should have confidence');

    return { name: 'testApplyCalibration', status: 'PASS', result };
}

function testGetCalibrationFactors() {
    const result = getCalibrationFactors();

    assert('intent_multipliers' in result, 'Should have intent_multipliers');
    assert('domain_multipliers' in result, 'Should have domain_multipliers');
    assert('last_calibrated' in result, 'Should have last_calibrated');

    return { name: 'testGetCalibrationFactors', status: 'PASS' };
}

function testCalibrationConfidenceLevels() {
    // With no/low samples, should return 'low'
    const result = applyCalibration(10.0, 'test_intent', 'test_domain');

    assert(['low', 'medium', 'high'].includes(result.confidence), 'Should have valid confidence');

    return { name: 'testCalibrationConfidenceLevels', status: 'PASS', confidence: result.confidence };
}

// ========================================
// AGENT SCORECARD TESTS (MR-1)
// ========================================

function testUpdatePerformance() {
    const result = updatePerformance('mais_back_one', {
        intent: 'create',
        domain: 'backend',
        duration: 300,
        success: true
    });

    assert(result.agent_id === 'mais_back_one', 'Should have correct agent_id');
    assert(result.subphases_completed >= 1, 'Should have completed count');

    return { name: 'testUpdatePerformance', status: 'PASS', completed: result.subphases_completed };
}

function testGetAgentStats() {
    const result = getAgentStats('mais_back_one');

    assert(result !== null, 'Should return stats');
    assert('success_rate' in result, 'Should have success_rate');
    assert('intent_stats' in result, 'Should have intent_stats');

    return { name: 'testGetAgentStats', status: 'PASS' };
}

function testGetBestAgentFor() {
    // Add some performance data
    updatePerformance('mais_front_one', {
        intent: 'create',
        domain: 'frontend',
        duration: 200,
        success: true
    });

    const result = getBestAgentFor('create', 'frontend');

    // May be null if insufficient data
    if (result) {
        assert('agent_id' in result, 'Should have agent_id');
        assert('score' in result, 'Should have score');
        assert('confidence' in result, 'Should have confidence');
    }

    return { name: 'testGetBestAgentFor', status: 'PASS', result };
}

function testInitializeAllAgents() {
    const result = initializeAllAgents();

    assert(result.success, 'Should succeed');
    assert('total_agents' in result, 'Should have total_agents');

    return { name: 'testInitializeAllAgents', status: 'PASS', total: result.total_agents };
}

// ========================================
// AGENT RANKER TESTS (MR-1)
// ========================================

function testRankAgentsFor() {
    const result = rankAgentsFor('create', 'backend');

    assert('ranked_agents' in result, 'Should have ranked_agents');
    assert('intent_type' in result, 'Should have intent_type');
    assert('domain' in result, 'Should have domain');
    assert(Array.isArray(result.ranked_agents), 'ranked_agents should be array');

    return { name: 'testRankAgentsFor', status: 'PASS', candidates: result.total_candidates };
}

function testGetTopAgents() {
    const result = getTopAgents('fix', 'frontend', 3);

    assert('top_agents' in result, 'Should have top_agents');
    assert('recommendation' in result, 'Should have recommendation');
    assert(result.top_agents.length <= 3, 'Should return at most 3 agents');

    return { name: 'testGetTopAgents', status: 'PASS', top_count: result.top_agents.length };
}

function testGetRecommendation() {
    const result = getRecommendation('refactor', 'qa');

    assert('recommended_agent' in result, 'Should have recommended_agent');
    assert('confidence' in result, 'Should have confidence');
    assert('reasoning' in result, 'Should have reasoning');

    return { name: 'testGetRecommendation', status: 'PASS', agent: result.recommended_agent };
}

function testCompareAgents() {
    const result = compareAgents('mais_back_one', 'mais_back_two', 'create', 'backend');

    assert('agent1' in result, 'Should have agent1');
    assert('agent2' in result, 'Should have agent2');
    assert('winner' in result || 'error' in result, 'Should have winner or error');

    return { name: 'testCompareAgents', status: 'PASS' };
}

function testGetDomainAgents() {
    const result = getDomainAgents('frontend');

    assert(Array.isArray(result), 'Should return array');
    assert(result.length > 0, 'Should have agents for frontend');
    assert(result.includes('mais_front_one'), 'Should include mais_front_one');

    return { name: 'testGetDomainAgents', status: 'PASS', agents: result.length };
}

function testFallbackBehavior() {
    // Test with unknown domain - should fallback
    const result = getTopAgents('unknown_intent', 'unknown_domain');

    // Should still return something (fallback)
    assert(result.top_agents.length > 0, 'Should return fallback agents');

    return { name: 'testFallbackBehavior', status: 'PASS', fallback: result.fallback_used };
}

// ========================================
// RUNNER
// ========================================

function runTests() {
    const tests = [
        // MR-4: Effort Tracker
        testRecordEstimation,
        testRecordActual,
        testGetVariance,
        testGetVarianceStats,
        // MR-4: Effort Calibration
        testApplyCalibration,
        testGetCalibrationFactors,
        testCalibrationConfidenceLevels,
        // MR-1: Agent Scorecard
        testUpdatePerformance,
        testGetAgentStats,
        testGetBestAgentFor,
        testInitializeAllAgents,
        // MR-1: Agent Ranker
        testRankAgentsFor,
        testGetTopAgents,
        testGetRecommendation,
        testCompareAgents,
        testGetDomainAgents,
        testFallbackBehavior
    ];

    console.log('Running data-collection tests (MR-4 + MR-1)...\n');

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
        suite: 'data-collection',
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
