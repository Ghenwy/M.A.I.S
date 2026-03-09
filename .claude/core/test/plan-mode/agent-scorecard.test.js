/**
 * @owner mais_back_worker_one
 * MAIS+ Agent Scorecard Test Suite
 * MR-1: Agent Performance Scorecard
 *
 * Tests for agent performance tracking and ranking.
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const { getProjectRoot } = require('../../scripts/shared/project-root');

const TEST_MEMORY_PATH = path.join(getProjectRoot(), '.claude', 'Framework', 'temp', 'test-scorecard-memory.json');
const ORIGINAL_MEMORY_PATH = path.join(
    getProjectRoot(),
    '.claude',
    'Framework',
    'commands',
    'mais_executor',
    'executor_memory.json'
);

// Set test environment variable before importing
process.env.EFFORT_TEST_MEMORY_PATH = TEST_MEMORY_PATH;

// Clear require cache to ensure fresh load
delete require.cache[require.resolve('../../scripts/plan-mode/agent-scorecard')];

const {
    updatePerformance,
    getAgentStats,
    getBestAgentFor,
    getAllPerformances,
    initializeAllAgents,
    initAgentPerformance,
    KNOWN_AGENTS
} = require('../../scripts/plan-mode/agent-scorecard');

let originalContent = null;

function setup() {
    if (fs.existsSync(ORIGINAL_MEMORY_PATH)) {
        originalContent = fs.readFileSync(ORIGINAL_MEMORY_PATH, 'utf8');
    }

    // Ensure temp directory exists
    const tempDir = path.dirname(TEST_MEMORY_PATH);
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }

    // Initialize with all agents
    const agentPerformance = {};
    KNOWN_AGENTS.forEach(agentId => {
        agentPerformance[agentId] = initAgentPerformance(agentId);
    });

    const testMemory = {
        version: '1.0',
        agent_performance: agentPerformance
    };

    fs.writeFileSync(TEST_MEMORY_PATH, JSON.stringify(testMemory, null, 2));
}

function teardown() {
    if (fs.existsSync(TEST_MEMORY_PATH)) {
        fs.unlinkSync(TEST_MEMORY_PATH);
    }

    if (originalContent !== null && fs.existsSync(ORIGINAL_MEMORY_PATH)) {
        fs.writeFileSync(ORIGINAL_MEMORY_PATH, originalContent);
    }
}

function testUpdatePerformance() {
    const result = updatePerformance('mais_back_one', {
        intent: 'create',
        domain: 'backend',
        duration: 3600,
        success: true
    });

    assert(result.agent_id === 'mais_back_one', 'Agent ID should match');
    assert(result.subphases_completed === 1, 'Should have 1 completed');
    assert(result.success_rate === 100, 'Success rate should be 100');
    assert(result.avg_duration_seconds === 3600, 'Duration should be 3600');

    return { name: 'testUpdatePerformance', status: 'PASS' };
}

function testUpdatePerformanceWithFailure() {
    updatePerformance('mais_front_one', {
        intent: 'fix',
        domain: 'frontend',
        duration: 1800,
        success: true
    });

    const result = updatePerformance('mais_front_one', {
        intent: 'fix',
        domain: 'frontend',
        duration: 2400,
        success: false
    });

    assert(result.subphases_completed === 1, 'Should have 1 completed');
    assert(result.subphases_failed === 1, 'Should have 1 failed');
    assert(result.success_rate === 50, 'Success rate should be 50');

    return { name: 'testUpdatePerformanceWithFailure', status: 'PASS' };
}

function testUpdatePerformanceStatsTracking() {
    updatePerformance('mais_qa_one', {
        intent: 'test',
        domain: 'qa',
        duration: 1200,
        success: true
    });

    updatePerformance('mais_qa_one', {
        intent: 'test',
        domain: 'qa',
        duration: 1500,
        success: true
    });

    updatePerformance('mais_qa_one', {
        intent: 'test',
        domain: 'qa',
        duration: 1800,
        success: false
    });

    const stats = getAgentStats('mais_qa_one');

    assert(stats.intent_stats.test.completed === 2, 'Should have 2 completed test tasks');
    assert(stats.intent_stats.test.failed === 1, 'Should have 1 failed test');
    assert(stats.intent_stats.test.success_rate > 66, 'Success rate should be >66%');

    assert(stats.domain_stats.qa.completed === 2, 'Should have 2 completed QA tasks');
    assert(stats.domain_stats.qa.failed === 1, 'Should have 1 failed QA task');
    assert(stats.domain_stats.qa.success_rate > 66, 'QA success rate should be >66%');

    return { name: 'testUpdatePerformanceStatsTracking', status: 'PASS' };
}

function testGetAgentStats() {
    updatePerformance('mais_sec_one', {
        intent: 'fix',
        domain: 'security',
        duration: 3000,
        success: true
    });

    const stats = getAgentStats('mais_sec_one');

    assert(stats !== null, 'Should find agent stats');
    assert(stats.agent_id === 'mais_sec_one', 'Agent ID should match');
    assert(stats.subphases_completed > 0, 'Should have completed tasks');

    return { name: 'testGetAgentStats', status: 'PASS' };
}

function testGetAgentStatsNotFound() {
    const stats = getAgentStats('nonexistent_agent');
    assert(stats === null, 'Should return null for unknown agent');

    return { name: 'testGetAgentStatsNotFound', status: 'PASS' };
}

function testGetBestAgentFor() {
    // Add enough data for one agent
    updatePerformance('mais_back_one', {
        intent: 'create',
        domain: 'backend',
        duration: 2000,
        success: true
    });

    updatePerformance('mais_back_one', {
        intent: 'create',
        domain: 'backend',
        duration: 2500,
        success: true
    });

    const best = getBestAgentFor('create', 'backend');

    assert(best !== null, 'Should find best agent');
    assert(best.agent_id === 'mais_back_one', 'Should be mais_back_one');
    assert(best.confidence === 'low', 'Confidence should be low with minimal samples');

    return { name: 'testGetBestAgentFor', status: 'PASS' };
}

function testGetBestAgentForInsufficientData() {
    // Only one task - insufficient for ranking
    updatePerformance('mais_front_worker_one', {
        intent: 'fix',
        domain: 'frontend',
        duration: 1000,
        success: true
    });

    const best = getBestAgentFor('fix', 'frontend');

    // Should return null because we need at least 2 domain tasks
    assert(best === null, 'Should return null with <2 domain samples');

    return { name: 'testGetBestAgentForInsufficientData', status: 'PASS' };
}

function testGetAllPerformances() {
    updatePerformance('mais_researcher', {
        intent: 'research',
        domain: 'docs',
        duration: 5000,
        success: true
    });

    const all = getAllPerformances();

    assert(typeof all === 'object', 'Should return object');
    assert(all.mais_researcher !== undefined, 'Should include researcher');
    assert(all.mais_researcher.subphases_completed > 0, 'Researcher should have tasks');

    return { name: 'testGetAllPerformances', status: 'PASS' };
}

function testBestForTypesTracking() {
    // Add successful test tasks
    for (let i = 0; i < 3; i++) {
        updatePerformance('mais_qa_two', {
            intent: 'test',
            domain: 'qa',
            duration: 1000 + i * 100,
            success: true
        });
    }

    // Add failed create tasks
    for (let i = 0; i < 3; i++) {
        updatePerformance('mais_qa_two', {
            intent: 'create',
            domain: 'qa',
            duration: 3000 + i * 100,
            success: false
        });
    }

    const stats = getAgentStats('mais_qa_two');

    assert(stats.intent_stats.test.completed === 3, 'Should have 3 completed test tasks');
    assert(stats.intent_stats.create.failed === 3, 'Should have 3 failed create tasks');

    return { name: 'testBestForTypesTracking', status: 'PASS' };
}

function testMinimumSampleSizeForHighConfidence() {
    // Add 10+ successful tasks for high confidence
    for (let i = 0; i < 10; i++) {
        updatePerformance('mais_back_two', {
            intent: 'fix',
            domain: 'backend',
            duration: 2000 + i * 100,
            success: true
        });
    }

    const stats = getAgentStats('mais_back_two');
    const totalTasks = stats.subphases_completed + stats.subphases_failed;

    assert(totalTasks >= 10, 'Should have >=10 total tasks');

    return { name: 'testMinimumSampleSizeForHighConfidence', status: 'PASS' };
}

function runTests() {
    const tests = [
        testUpdatePerformance,
        testUpdatePerformanceWithFailure,
        testUpdatePerformanceStatsTracking,
        testGetAgentStats,
        testGetAgentStatsNotFound,
        testGetBestAgentFor,
        testGetBestAgentForInsufficientData,
        testGetAllPerformances,
        testBestForTypesTracking,
        testMinimumSampleSizeForHighConfidence
    ];

    const results = [];
    let passed = 0;
    let failed = 0;

    console.log('Running agent-scorecard tests...\n');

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
        suite: 'agent-scorecard',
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
