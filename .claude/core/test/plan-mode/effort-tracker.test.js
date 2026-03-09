/**
 * @owner mais_back_worker_one
 * MAIS+ Effort Tracker Test Suite
 * MR-4: Effort Estimation Refinement
 *
 * Tests for effort tracking and variance calculation.
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const {
    recordEstimation,
    recordActual,
    getVariance,
    getEffortRecords,
    getVarianceStats
} = require('../../scripts/plan-mode/effort-tracker');

const { getProjectRoot } = require('../../scripts/shared/project-root');

const TEST_MEMORY_PATH = path.join(getProjectRoot(), '.claude', 'Framework', 'temp', 'test-effort-memory.json');
const ORIGINAL_MEMORY_PATH = path.join(
    getProjectRoot(),
    '.claude',
    'Framework',
    'commands',
    'mais_executor',
    'executor_memory.json'
);

let originalContent = null;

function setup() {
    if (fs.existsSync(ORIGINAL_MEMORY_PATH)) {
        originalContent = fs.readFileSync(ORIGINAL_MEMORY_PATH, 'utf8');
    }

    const testMemory = {
        version: '1.0',
        effort_tracking: [],
        calibration_factors: {}
    };

    fs.writeFileSync(TEST_MEMORY_PATH, JSON.stringify(testMemory, null, 2));

    require.cache[require.resolve('../../scripts/plan-mode/effort-tracker')].exports.__MEMORY_PATH = TEST_MEMORY_PATH;
}

function teardown() {
    if (fs.existsSync(TEST_MEMORY_PATH)) {
        fs.unlinkSync(TEST_MEMORY_PATH);
    }

    if (originalContent !== null && fs.existsSync(ORIGINAL_MEMORY_PATH)) {
        fs.writeFileSync(ORIGINAL_MEMORY_PATH, originalContent);
    }
}

function overrideMemoryPath() {
    const trackerPath = require.resolve('../../scripts/plan-mode/effort-tracker');
    const trackerCode = fs.readFileSync(trackerPath, 'utf8');
    const patchedCode = trackerCode.replace(
        /const EXECUTOR_MEMORY_PATH = path\.join\([^)]+\);/,
        `const EXECUTOR_MEMORY_PATH = '${TEST_MEMORY_PATH}';`
    );
    fs.writeFileSync(trackerPath + '.test', patchedCode);
}

function restoreMemoryPath() {
    const testPath = require.resolve('../../scripts/plan-mode/effort-tracker') + '.test';
    if (fs.existsSync(testPath)) {
        fs.unlinkSync(testPath);
    }
}

function testRecordEstimation() {
    const result = recordEstimation('PLAN-001', 'create', 'backend', 'mais_back_one', 2.5);

    assert(result.success === true, 'Should succeed');
    assert(result.record_id, 'Should return record_id');

    const records = getEffortRecords();
    assert(records.length === 1, 'Should have 1 record');
    assert(records[0].plan_id === 'PLAN-001', 'Plan ID should match');
    assert(records[0].estimated_hours === 2.5, 'Estimate should be 2.5');
    assert(records[0].actual_hours === null, 'Actual should be null initially');

    return { name: 'testRecordEstimation', status: 'PASS' };
}

function testRecordEstimationMissingFields() {
    let errored = false;
    try {
        recordEstimation('', 'create', 'backend', 'mais_back_one', 2.5);
    } catch (e) {
        errored = true;
        assert(e.message.includes('EFFORT-001'), 'Should throw EFFORT-001');
    }

    assert(errored, 'Should throw error for missing planId');

    return { name: 'testRecordEstimationMissingFields', status: 'PASS' };
}

function testRecordEstimationInvalidHours() {
    let errored = false;
    try {
        recordEstimation('PLAN-002', 'create', 'backend', 'mais_back_one', -1);
    } catch (e) {
        errored = true;
        assert(e.message.includes('EFFORT-002'), 'Should throw EFFORT-002');
    }

    assert(errored, 'Should throw error for negative hours');

    return { name: 'testRecordEstimationInvalidHours', status: 'PASS' };
}

function testRecordActual() {
    recordEstimation('PLAN-003', 'fix', 'frontend', 'mais_front_one', 1.0);

    const result = recordActual('PLAN-003', 1.5);

    assert(result.success === true, 'Should succeed');
    assert(Math.abs(result.variance - 0.5) < 0.01, 'Variance should be 0.5');

    const records = getEffortRecords();
    const plan = records.find(r => r.plan_id === 'PLAN-003');
    assert(plan.actual_hours === 1.5, 'Actual should be 1.5');
    assert(plan.variance === 0.5, 'Variance should be set');

    return { name: 'testRecordActual', status: 'PASS' };
}

function testRecordActualWithPhaseTimings() {
    recordEstimation('PLAN-004', 'refactor', 'backend', 'mais_back_one', 4.0);

    const phaseTimings = {
        understanding: 0.5,
        design: 0.5,
        execution: 2.0,
        review: 0.5
    };

    const result = recordActual('PLAN-004', 3.5, phaseTimings);

    assert(result.success === true, 'Should succeed');

    const records = getEffortRecords();
    const plan = records.find(r => r.plan_id === 'PLAN-004');
    assert(plan.phase_timings.understanding === 0.5, 'Understanding timing should be set');
    assert(plan.phase_timings.execution === 2.0, 'Execution timing should be set');

    return { name: 'testRecordActualWithPhaseTimings', status: 'PASS' };
}

function testGetVariance() {
    recordEstimation('PLAN-005', 'create', 'qa', 'mais_qa_one', 2.0);
    recordActual('PLAN-005', 2.5);

    const variance = getVariance('PLAN-005');

    assert(variance !== null, 'Should find variance');
    assert(variance.plan_id === 'PLAN-005', 'Plan ID should match');
    assert(variance.variance === 0.25, 'Variance should be 0.25');
    assert(variance.intent_type === 'create', 'Intent type should match');

    return { name: 'testGetVariance', status: 'PASS' };
}

function testGetVarianceNotFound() {
    const variance = getVariance('NONEXISTENT');
    assert(variance === null, 'Should return null for non-existent plan');

    return { name: 'testGetVarianceNotFound', status: 'PASS' };
}

function testGetEffortRecordsFiltered() {
    recordEstimation('PLAN-006', 'create', 'backend', 'mais_back_one', 1.0);
    recordEstimation('PLAN-007', 'fix', 'backend', 'mais_back_one', 1.0);
    recordEstimation('PLAN-008', 'create', 'frontend', 'mais_front_one', 1.0);

    const backendRecords = getEffortRecords({ domain: 'backend' });
    assert(backendRecords.length === 2, 'Should find 2 backend records');

    const createRecords = getEffortRecords({ intent_type: 'create' });
    assert(createRecords.length === 2, 'Should find 2 create records');

    const agentRecords = getEffortRecords({ agent: 'mais_back_one' });
    assert(agentRecords.length === 2, 'Should find 2 records for mais_back_one');

    return { name: 'testGetEffortRecordsFiltered', status: 'PASS' };
}

function testGetVarianceStats() {
    recordEstimation('PLAN-009', 'create', 'backend', 'mais_back_one', 2.0);
    recordActual('PLAN-009', 2.0);

    recordEstimation('PLAN-010', 'fix', 'backend', 'mais_back_one', 1.0);
    recordActual('PLAN-010', 1.5);

    recordEstimation('PLAN-011', 'refactor', 'backend', 'mais_back_one', 3.0);
    recordActual('PLAN-011', 2.0);

    const stats = getVarianceStats();

    assert(stats.sample_size === 3, 'Should have 3 samples');
    assert(stats.avg_variance > 0, 'Should have average variance');
    assert(stats.under_estimate_count === 1, 'Should have 1 under-estimate');
    assert(stats.over_estimate_count === 1, 'Should have 1 over-estimate');

    return { name: 'testGetVarianceStats', status: 'PASS' };
}

function testGetVarianceStatsEmpty() {
    const stats = getVarianceStats();

    assert(stats.sample_size === 0, 'Should have 0 samples when empty');
    assert(stats.avg_variance === 0, 'Average should be 0 when empty');

    return { name: 'testGetVarianceStatsEmpty', status: 'PASS' };
}

function runTests() {
    const tests = [
        testRecordEstimation,
        testRecordEstimationMissingFields,
        testRecordEstimationInvalidHours,
        testRecordActual,
        testRecordActualWithPhaseTimings,
        testGetVariance,
        testGetVarianceNotFound,
        testGetEffortRecordsFiltered,
        testGetVarianceStats,
        testGetVarianceStatsEmpty
    ];

    const results = [];
    let passed = 0;
    let failed = 0;

    console.log('Running effort-tracker tests...\n');

    tests.forEach(test => {
        try {
            setup();
            const result = test();
            results.push(result);
            if (result.status === 'PASS') passed++;
            console.log(`  [PASS] ${result.name}`);
        } catch (error) {
            failed++;
            results.push({ name: test.name, status: 'FAIL', error: error.message });
            console.log(`  [FAIL] ${test.name}: ${error.message}`);
        } finally {
            teardown();
        }
    });

    console.log(`\nResults: ${passed} passed, ${failed} failed`);

    return {
        suite: 'effort-tracker',
        total: tests.length,
        passed,
        failed,
        results
    };
}

if (require.main === module) {
    const summary = runTests();
    process.exit(summary.failed > 0 ? 1 : 0);
}

module.exports = { runTests };
