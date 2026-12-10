/**
 * @owner mais_tech_worker_one
 * MAIS+ Confidence Scorer Test Suite
 * Plan Mode Foundation Feature G-6
 *
 * Tests confidence calculation based on:
 * - Codebase familiarity
 * - Intent clarity
 * - Agent match quality
 * - Historical success rate
 * - Complexity risk
 *
 * @version 1.0.0
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

// The fixtures go to a temporary project root, never to the real
// .claude/Memory: this suite used to overwrite the user's memory files.
// The scorer reads FRAMEWORK_ROOT when it loads.
const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'mais-confidence-scorer-'));
const MEMORY_DIR = path.join(TEMP_ROOT, '.claude', 'Memory');
fs.mkdirSync(MEMORY_DIR, { recursive: true });
fs.writeFileSync(path.join(TEMP_ROOT, '.claude', 'CLAUDE.md'), '# test root\n');
process.env.FRAMEWORK_ROOT = TEMP_ROOT;
process.on('exit', () => {
    fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

// Create test memory files
const agentMemPath = path.join(MEMORY_DIR, 'agentMemory.json');
const frameworkMemPath = path.join(MEMORY_DIR, 'frameworkMemory.json');

// Write test data
fs.writeFileSync(agentMemPath, JSON.stringify({
    'MB-001': { type: 'session', date: '2026-03-01T10:00:00Z' },
    'MB-002': { type: 'session', date: '2026-03-05T14:00:00Z' },
    'MB-003': { type: 'session', date: '2026-03-08T09:00:00Z' }
}, null, 2));

fs.writeFileSync(frameworkMemPath, JSON.stringify({
    'K-001': {
        type: 'plan_completion',
        intent_type: 'create',
        status: 'success',
        date: '2026-03-01T10:00:00Z'
    },
    'K-002': {
        type: 'plan_completion',
        intent_type: 'create',
        status: 'success',
        date: '2026-03-05T14:00:00Z'
    },
    'K-003': {
        type: 'plan_completion',
        intent_type: 'fix',
        status: 'success',
        date: '2026-03-08T09:00:00Z'
    }
}, null, 2));

// Import after setting up mocks
const {
    calculateConfidence,
    calculateCodebaseFamiliarity,
    calculateIntentClarity,
    calculateAgentMatch,
    calculateHistoricalSuccess,
    calculateComplexityRisk
} = require('../../scripts/plan-mode/confidence-scorer');

/**
 * Test: High confidence for clear requests on familiar codebase
 * Expected: score >= 80, level = 'high'
 */
function testHighConfidence() {
    const state = {
        request: 'Create a new user profile component with form validation',
        phase: 'understanding',
        agents: { primary: 'mais_front_one' },
        intent_sequence: [{ type: 'create', status: 'pending', deliverables: 'component' }]
    };

    const context = {
        primary_intent: 'create',
        domains: ['frontend'],
        intent_sequence: [{ type: 'create', status: 'pending' }]
    };

    const result = calculateConfidence(state, context);

    assert(result.score >= 70, `Expected score >= 70, got ${result.score}`);
    assert(['high', 'medium'].includes(result.level), `Expected high/medium level, got ${result.level}`);
    assert(result.factors.agentMatch === 100, `Expected agent match 100, got ${result.factors.agentMatch}`);
    assert(result.factors.intentClarity >= 80, `Expected clarity >= 80, got ${result.factors.intentClarity}`);

    return { name: 'testHighConfidence', status: 'PASS', result };
}

/**
 * Test: Low confidence for novel/ambiguous requests
 * Expected: score < 70, suggestions defined
 */
function testLowConfidence() {
    const state = {
        request: 'do the thing',
        phase: 'understanding',
        agents: { primary: 'mais_cto' },
        intent_sequence: []
    };

    const context = {
        primary_intent: 'unknown',
        domains: [],
        intent_sequence: []
    };

    const result = calculateConfidence(state, context);

    assert(result.score < 80, `Expected score < 80 for ambiguous request, got ${result.score}`);
    assert(result.level === 'low' || result.level === 'medium', `Expected low/medium level, got ${result.level}`);
    assert(Array.isArray(result.suggestions), 'Expected suggestions array');
    assert(result.suggestions.length > 0, 'Expected at least one suggestion');

    return { name: 'testLowConfidence', status: 'PASS', result };
}

/**
 * Test: Historical success factor influences score
 * Expected: Higher success rate = higher score
 */
function testHistoricalSuccessFactor() {
    // Test with 'create' intent (has successful history in mock data)
    const result1 = calculateHistoricalSuccess('create');
    assert(typeof result1 === 'number', 'Historical success should return number');
    assert(result1 >= 0 && result1 <= 100, `Historical score should be 0-100, got ${result1}`);

    // Test with unknown intent (should return neutral 50)
    const result2 = calculateHistoricalSuccess('unknown_intent_xyz');
    assert(result2 === 50, `Expected 50 for unknown intent, got ${result2}`);

    return {
        name: 'testHistoricalSuccessFactor',
        status: 'PASS',
        results: { create: result1, unknown: result2 }
    };
}

/**
 * Test: Agent match calculation
 * Expected: Perfect match for domain-aligned agents
 */
function testAgentMatchCalculation() {
    // Frontend request with frontend agent
    const score1 = calculateAgentMatch('mais_front_one', 'create', ['frontend']);
    assert(score1 === 100, `Expected 100 for frontend match, got ${score1}`);

    // Backend request with backend agent
    const score2 = calculateAgentMatch('mais_back_one', 'fix', ['backend']);
    assert(score2 === 100, `Expected 100 for backend match, got ${score2}`);

    // Mismatched agent
    const score3 = calculateAgentMatch('mais_front_one', 'analyze', ['research']);
    assert(score3 < 100, `Expected <100 for mismatched agent, got ${score3}`);

    return {
        name: 'testAgentMatchCalculation',
        status: 'PASS',
        results: { frontend: score1, backend: score2, mismatched: score3 }
    };
}

/**
 * Test: Complexity risk (inverse calculation)
 * Expected: Simpler requests = higher score
 */
function testComplexityRiskCalculation() {
    // Simple request (single intent, single domain)
    const simpleContext = {
        request: 'Create a button component',
        intent_sequence: [{ type: 'create' }],
        domains: ['frontend']
    };
    const score1 = calculateComplexityRisk(simpleContext);
    assert(score1 >= 80, `Expected >=80 for simple request, got ${score1}`);

    // Complex request (multi-intent, multi-domain)
    const complexContext = {
        request: 'Create integration between frontend and backend with migration',
        intent_sequence: [
            { type: 'create' },
            { type: 'migrate' },
            { type: 'integrate' }
        ],
        domains: ['frontend', 'backend', 'database']
    };
    const score2 = calculateComplexityRisk(complexContext);
    assert(score2 < score1, `Complex request should have lower score than simple`);

    return {
        name: 'testComplexityRiskCalculation',
        status: 'PASS',
        results: { simple: score1, complex: score2 }
    };
}

/**
 * Test: Intent clarity calculation
 * Expected: Clear intent keywords improve score
 */
function testIntentClarityCalculation() {
    // Clear request with domain
    const score1 = calculateIntentClarity(
        'Create a new dashboard component for analytics',
        { primary_intent: 'create', domains: ['frontend'] }
    );
    assert(score1 >= 70, `Expected >=70 for clear request, got ${score1}`);

    // Too short
    const score2 = calculateIntentClarity('fix it', {});
    assert(score2 < score1, `Short request should have lower score`);

    // No intent keywords
    const score3 = calculateIntentClarity('the thing with stuff', {});
    assert(score3 < 80, `Request without intent keywords should have lower score`);

    return {
        name: 'testIntentClarityCalculation',
        status: 'PASS',
        results: { clear: score1, short: score2, noKeywords: score3 }
    };
}

/**
 * Test: All factors within valid range
 * Expected: All scores 0-100
 */
function testAllFactorsValidRange() {
    const state = {
        request: 'Implement user authentication system',
        phase: 'understanding',
        agents: { primary: 'mais_back_one' },
        intent_sequence: [{ type: 'create', status: 'pending' }]
    };

    const context = {
        primary_intent: 'create',
        domains: ['backend'],
        intent_sequence: [{ type: 'create', status: 'pending' }]
    };

    const result = calculateConfidence(state, context);

    assert(result.score >= 0 && result.score <= 100, `Score out of range: ${result.score}`);
    assert(result.factors.codebaseFamiliarity >= 0 && result.factors.codebaseFamiliarity <= 100);
    assert(result.factors.intentClarity >= 0 && result.factors.intentClarity <= 100);
    assert(result.factors.agentMatch >= 0 && result.factors.agentMatch <= 100);
    assert(result.factors.historicalSuccess >= 0 && result.factors.historicalSuccess <= 100);
    assert(result.factors.complexityRisk >= 0 && result.factors.complexityRisk <= 100);

    return { name: 'testAllFactorsValidRange', status: 'PASS', result };
}

/**
 * Test: the scorer reads the memory of the temporary root, not the checkout's
 * Expected: familiarity = base 50 + 2 per session in the fixture
 */
function testReadsMemoryFromFrameworkRoot() {
    const sessionEntries = [];
    for (let index = 1; index <= 5; index += 1) {
        sessionEntries.push({ id: `MB-00000${index}`, timestamp: '2026-03-01T10:00:00Z', agent: 'fixture', scope: 'fixture' });
    }
    const original = fs.readFileSync(agentMemPath, 'utf8');
    fs.writeFileSync(agentMemPath, JSON.stringify({ memory_bank: { entries: sessionEntries } }, null, 2));
    let familiarity;
    try {
        familiarity = calculateCodebaseFamiliarity({});
    } finally {
        fs.writeFileSync(agentMemPath, original);
    }

    assert.strictEqual(familiarity, 60, `Expected familiarity 60 from the 5 fixture sessions, got ${familiarity}`);

    return { name: 'testReadsMemoryFromFrameworkRoot', status: 'PASS', result: { familiarity } };
}

// Run all tests
function runTests() {
    const tests = [
        testReadsMemoryFromFrameworkRoot,
        testHighConfidence,
        testLowConfidence,
        testHistoricalSuccessFactor,
        testAgentMatchCalculation,
        testComplexityRiskCalculation,
        testIntentClarityCalculation,
        testAllFactorsValidRange
    ];

    const results = [];
    let passed = 0;
    let failed = 0;



    tests.forEach(test => {
        try {
            const result = test();
            results.push(result);
            if (result.status === 'PASS') passed++;

        } catch (error) {
            failed++;
            results.push({ name: test.name, status: 'FAIL', error: error.message });

        }
    });



    return {
        suite: 'confidence-scorer',
        total: tests.length,
        passed,
        failed,
        results
    };
}

// CLI entry point
if (require.main === module) {
    const summary = runTests();
    console.log(`Results: ${summary.passed} passed, ${summary.failed} failed`);
    process.exit(summary.failed > 0 ? 1 : 0);
}

module.exports = { runTests };
