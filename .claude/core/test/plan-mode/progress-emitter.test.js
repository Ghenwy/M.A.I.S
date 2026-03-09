/**
 * @owner mais_tech_worker_one
 * MAIS+ Progress Emitter Test Suite
 * Plan Mode Foundation Feature G-2
 *
 * Tests EventEmitter-based progress tracking:
 * - Event emission
 * - State persistence
 * - Event filtering
 * - Phase transitions
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const { ProgressEmitter, createProgressEmitter } = require('../../scripts/plan-mode/progress-emitter');
const { getProjectRoot } = require('../../scripts/shared/project-root');

const PLAN_MODE_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'commands', 'mais_plan_mode');
const TEST_PLAN_ID = 'test-plan-' + Date.now();

/**
 * Setup: Create test plan directory
 */
function setupTestPlan() {
    const testDir = path.join(PLAN_MODE_DIR, TEST_PLAN_ID);
    if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
    }
    return TEST_PLAN_ID;
}

/**
 * Teardown: Remove test plan directory
 */
function teardownTestPlan() {
    const testDir = path.join(PLAN_MODE_DIR, TEST_PLAN_ID);
    if (fs.existsSync(testDir)) {
        const files = fs.readdirSync(testDir);
        files.forEach(file => {
            fs.unlinkSync(path.join(testDir, file));
        });
        fs.rmdirSync(testDir);
    }
}

/**
 * Test: Create progress emitter instance
 * Expected: Emitter created with initial state
 */
function testCreateEmitter() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    assert(emitter instanceof ProgressEmitter, 'Should be ProgressEmitter instance');
    assert(emitter.planModeId === planId, `PlanId should match, got ${emitter.planModeId}`);
    assert(emitter.state.current_phase === 'init', `Initial phase should be 'init', got ${emitter.state.current_phase}`);
    assert(emitter.state.files_scanned === 0, 'Initial files scanned should be 0');

    teardownTestPlan();

    return { name: 'testCreateEmitter', status: 'PASS' };
}

/**
 * Test: Emit file scan event
 * Expected: State updated, event recorded
 */
function testEmitFileScanned() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitFileScanned(15, 'Scanning src directory');

    assert(emitter.state.files_scanned === 15, `Expected 15 files, got ${emitter.state.files_scanned}`);

    const events = emitter.getEventsByType('files_scanned');
    assert(events.length === 1, `Expected 1 event, got ${events.length}`);
    assert(events[0].count === 15, `Event count should be 15, got ${events[0].count}`);
    assert(events[0].details === 'Scanning src directory', `Details mismatch`);

    teardownTestPlan();

    return { name: 'testEmitFileScanned', status: 'PASS' };
}

/**
 * Test: Emit pattern found event
 * Expected: State updated, event recorded
 */
function testEmitPatternFound() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitPatternFound(3, 'Found MVC patterns');

    assert(emitter.state.patterns_found === 3, `Expected 3 patterns, got ${emitter.state.patterns_found}`);

    const events = emitter.getEventsByType('patterns_found');
    assert(events.length === 1, `Expected 1 event, got ${events.length}`);

    teardownTestPlan();

    return { name: 'testEmitPatternFound', status: 'PASS' };
}

/**
 * Test: Emit agent considered event
 * Expected: Agent count incremented, event recorded
 */
function testEmitAgentConsidered() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitAgentConsidered('mais_front_one', 'Frontend specialist');
    emitter.emitAgentConsidered('mais_qa_one', 'QA validation');

    assert(emitter.state.agents_considered === 2, `Expected 2 agents, got ${emitter.state.agents_considered}`);

    const events = emitter.getEventsByType('agents_considered');
    assert(events.length === 2, `Expected 2 events, got ${events.length}`);
    assert(events[0].agentId === 'mais_front_one', `First agent mismatch`);
    assert(events[1].agentId === 'mais_qa_one', `Second agent mismatch`);

    teardownTestPlan();

    return { name: 'testEmitAgentConsidered', status: 'PASS' };
}

/**
 * Test: Emit phase complete event
 * Expected: Phase updated, event recorded
 */
function testEmitPhaseComplete() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitPhaseComplete('understanding', 'Codebase explored');

    assert(emitter.state.current_phase === 'understanding', `Phase should be 'understanding', got ${emitter.state.current_phase}`);

    const events = emitter.getEventsByType('phase_complete');
    assert(events.length === 1, `Expected 1 event, got ${events.length}`);

    teardownTestPlan();

    return { name: 'testEmitPhaseComplete', status: 'PASS' };
}

/**
 * Test: Emit error event
 * Expected: Error count incremented, event recorded
 */
function testEmitError() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitError('File not found: missing.js', 'understanding');

    assert(emitter.state.errors === 1, `Expected 1 error, got ${emitter.state.errors}`);

    const events = emitter.getEventsByType('error_event');
    assert(events.length === 1, `Expected 1 event, got ${events.length}`);
    assert(events[0].error === 'File not found: missing.js', `Error message mismatch`);

    teardownTestPlan();

    return { name: 'testEmitError', status: 'PASS' };
}

/**
 * Test: Progress state persists to file
 * Expected: JSON file written with correct content
 */
function testStatePersistsToFile() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitFileScanned(10);
    emitter.emitPatternFound(2);
    emitter.setPhase('design');

    const progressPath = path.join(PLAN_MODE_DIR, planId, 'progress.json');
    assert(fs.existsSync(progressPath), `Progress file should exist at ${progressPath}`);

    const content = fs.readFileSync(progressPath, 'utf8');
    const data = JSON.parse(content);

    assert(data.files_scanned === 10, `Persisted files scanned should be 10, got ${data.files_scanned}`);
    assert(data.patterns_found === 2, `Persisted patterns should be 2, got ${data.patterns_found}`);
    assert(data.current_phase === 'design', `Persisted phase should be 'design', got ${data.current_phase}`);

    teardownTestPlan();

    return { name: 'testStatePersistsToFile', status: 'PASS' };
}

/**
 * Test: Get summary returns snapshot
 * Expected: Summary includes plan_mode_id
 */
function testGetSummary() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    const summary = emitter.getSummary();

    assert(summary.plan_mode_id === planId, `Summary plan_id should match`);
    assert(summary.current_phase === 'init', `Summary phase should match state`);
    assert(typeof summary.files_scanned === 'number', `files_scanned should be number`);

    teardownTestPlan();

    return { name: 'testGetSummary', status: 'PASS' };
}

/**
 * Test: Reset state
 * Expected: All counters reset to zero
 */
function testResetState() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.emitFileScanned(25);
    emitter.emitPatternFound(5);
    emitter.emitError('Test error');

    assert(emitter.state.files_scanned === 25, `Pre-reset: should have 25 files`);
    assert(emitter.state.errors === 1, `Pre-reset: should have 1 error`);

    emitter.reset();

    assert(emitter.state.files_scanned === 0, `Post-reset: files should be 0`);
    assert(emitter.state.patterns_found === 0, `Post-reset: patterns should be 0`);
    assert(emitter.state.agents_considered === 0, `Post-reset: agents should be 0`);
    assert(emitter.state.errors === 0, `Post-reset: errors should be 0`);
    assert(emitter.state.events.length === 0, `Post-reset: events should be empty`);

    teardownTestPlan();

    return { name: 'testResetState', status: 'PASS' };
}

/**
 * Test: Event listener receives events
 * Expected: EventEmitter emits 'progress' and type-specific events
 */
function testEventListener() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    let progressEventCount = 0;
    let fileEventCount = 0;

    emitter.on('progress', () => progressEventCount++);
    emitter.on('files_scanned', () => fileEventCount++);

    emitter.emitFileScanned(5);

    assert(progressEventCount === 1, `Expected 1 progress event, got ${progressEventCount}`);
    assert(fileEventCount === 1, `Expected 1 files_scanned event, got ${fileEventCount}`);

    teardownTestPlan();

    return { name: 'testEventListener', status: 'PASS' };
}

/**
 * Test: Factory function
 * Expected: createProgressEmitter returns ProgressEmitter instance
 */
function testFactoryFunction() {
    const planId = setupTestPlan();
    const emitter = createProgressEmitter(planId);

    assert(emitter instanceof ProgressEmitter, `Factory should return ProgressEmitter`);
    assert(emitter.planModeId === planId, `PlanId should match`);

    teardownTestPlan();

    return { name: 'testFactoryFunction', status: 'PASS' };
}

/**
 * Test: Multiple phase transitions
 * Expected: Phase updates correctly
 */
function testMultiplePhaseTransitions() {
    const planId = setupTestPlan();
    const emitter = new ProgressEmitter(planId);

    emitter.setPhase('understanding');
    assert(emitter.state.current_phase === 'understanding', `Phase should be 'understanding'`);

    emitter.setPhase('design');
    assert(emitter.state.current_phase === 'design', `Phase should be 'design'`);

    emitter.setPhase('planning');
    assert(emitter.state.current_phase === 'planning', `Phase should be 'planning'`);

    teardownTestPlan();

    return { name: 'testMultiplePhaseTransitions', status: 'PASS' };
}

// Run all tests
function runTests() {
    const tests = [
        testCreateEmitter,
        testEmitFileScanned,
        testEmitPatternFound,
        testEmitAgentConsidered,
        testEmitPhaseComplete,
        testEmitError,
        testStatePersistsToFile,
        testGetSummary,
        testResetState,
        testEventListener,
        testFactoryFunction,
        testMultiplePhaseTransitions
    ];

    const results = [];
    let passed = 0;
    let failed = 0;

    console.log('Running progress-emitter tests...\n');

    tests.forEach(test => {
        try {
            const result = test();
            results.push(result);
            if (result.status === 'PASS') passed++;
            console.log(`  [PASS] ${result.name}`);
        } catch (error) {
            failed++;
            results.push({ name: test.name, status: 'FAIL', error: error.message });
            console.log(`  [FAIL] ${test.name}: ${error.message}`);
        }
    });

    console.log(`\nResults: ${passed} passed, ${failed} failed`);

    return {
        suite: 'progress-emitter',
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
