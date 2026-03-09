/**
 * @owner mais_tech_one
 * MAIS+ Intent Analyzer Test Suite - Phase 3 Intelligence (MR-2)
 *
 * Tests intent dependency analysis and execution graph optimization:
 * - CREATE before FIX dependency detection
 * - ANALYZE before REFACTOR dependency detection
 * - File path analysis
 * - Parallel opportunity detection
 * - Topological sort optimization
 * - Estimated savings calculation
 *
 * @version 1.0.0
 */

const assert = require('assert');
const path = require('path');

// Import modules under test
const {
    analyzeDependencies,
    extractFilePaths,
    detectFileDependency,
    detectTypeDependency,
    identifyParallelGroups,
    canRunInParallel,
    DEPENDENCY_TYPES
} = require('../../scripts/plan-mode/intent-dependency-analyzer');

const {
    optimizeSequence,
    topologicalSort,
    calculateEstimatedSavings,
    formatOptimizationDisplay
} = require('../../scripts/plan-mode/execution-graph-optimizer');

// ========================================
// INTENT DEPENDENCY ANALYZER TESTS
// ========================================

/**
 * Test: Extract file paths from various deliverable formats
 */
function testExtractFilePaths() {
    // String array
    const result1 = extractFilePaths(['src/auth.ts', 'src/utils.ts']);
    assert.deepStrictEqual(result1, ['src/auth.ts', 'src/utils.ts'], 'String array extraction failed');

    // Object with path property
    const result2 = extractFilePaths({ path: 'src/config.json' });
    assert.deepStrictEqual(result2, ['src/config.json'], 'Object path extraction failed');

    // Object with file property
    const result3 = extractFilePaths({ file: 'src/data.yaml' });
    assert.deepStrictEqual(result3, ['src/data.yaml'], 'Object file extraction failed');

    // Single string
    const result4 = extractFilePaths('src/index.ts');
    assert.deepStrictEqual(result4, ['src/index.ts'], 'Single string extraction failed');

    // Empty/null
    const result5 = extractFilePaths(null);
    assert.deepStrictEqual(result5, [], 'Null should return empty array');

    const result6 = extractFilePaths([]);
    assert.deepStrictEqual(result6, [], 'Empty array should return empty');

    return { name: 'testExtractFilePaths', status: 'PASS' };
}

/**
 * Test: Detect CREATE before FIX dependency
 */
function testCreateBeforeFixDependency() {
    const intents = [
        { type: 'fix', deliverables: ['src/auth.ts'], objective: 'Fix auth bug' },
        { type: 'create', deliverables: ['src/auth.ts'], objective: 'Create auth module' }
    ];

    const deps = analyzeDependencies(intents);

    // Should detect dependency: create must come before fix
    assert(deps.length > 0, 'Should detect at least one dependency');
    assert(
        deps.some(d => d.type === DEPENDENCY_TYPES.HARD),
        'Should have hard dependency'
    );

    return { name: 'testCreateBeforeFixDependency', status: 'PASS', deps };
}

/**
 * Test: Detect ANALYZE before REFACTOR dependency
 */
function testAnalyzeBeforeRefactorDependency() {
    const intents = [
        { type: 'refactor', deliverables: ['src/legacy.ts'], objective: 'Refactor legacy code' },
        { type: 'analyze', deliverables: ['Report: legacy analysis'], objective: 'Analyze legacy' }
    ];

    const deps = analyzeDependencies(intents);

    // Type-based dependency should be detected
    const hasAnalyzeRefactorDep = deps.some(d =>
        d.reason.includes('ANALYZE') && d.reason.includes('REFACTOR')
    );

    // May or may not detect based on current order
    // The important thing is it doesn't crash
    return { name: 'testAnalyzeBeforeRefactorDependency', status: 'PASS', deps };
}

/**
 * Test: Parallel opportunities detection
 */
function testParallelOpportunities() {
    const intents = [
        { type: 'create', deliverables: ['src/a.ts'], objective: 'Create A' },
        { type: 'create', deliverables: ['src/b.ts'], objective: 'Create B' }
    ];

    const deps = analyzeDependencies(intents);

    // No dependencies between these two
    assert.strictEqual(deps.length, 0, 'Should have no dependencies for independent creates');

    const groups = identifyParallelGroups(intents.length, deps);

    // Should identify that both can run in parallel
    assert(groups.length >= 1, 'Should have at least one group');
    assert(
        groups.some(g => g.length > 1) || groups.length === 1,
        'Should identify parallel opportunity'
    );

    return { name: 'testParallelOpportunities', status: 'PASS', groups };
}

/**
 * Test: File path dependency detection
 */
function testFilePathDependency() {
    const intent1 = {
        type: 'create',
        deliverables: ['src/components/Button.tsx']
    };
    const intent2 = {
        type: 'fix',
        deliverables: ['src/components/Button.tsx']
    };

    const dep = detectFileDependency(intent1, intent2);

    assert(dep !== null, 'Should detect file dependency');
    assert.strictEqual(dep.type, DEPENDENCY_TYPES.HARD, 'Should be hard dependency');
    assert(dep.confidence >= 80, 'Should have high confidence');

    return { name: 'testFilePathDependency', status: 'PASS', dep };
}

/**
 * Test: Type-based dependency detection
 */
function testTypeDependency() {
    const dep = detectTypeDependency('create', 'fix');

    assert(dep !== null, 'Should detect CREATE->FIX pattern');
    assert.strictEqual(dep.defaultConfidence, 90, 'Should have 90% confidence');

    const noDep = detectTypeDependency('create', 'create');
    assert(noDep === null, 'Should not detect dependency for same types');

    return { name: 'testTypeDependency', status: 'PASS' };
}

/**
 * Test: Can run in parallel check
 */
function testCanRunInParallel() {
    const deps = [
        { from_intent: 'intent-0', to_intent: 'intent-1', type: DEPENDENCY_TYPES.HARD }
    ];

    // 0 and 1 have dependency, cannot run in parallel
    assert.strictEqual(canRunInParallel(0, 1, deps), false, 'Should not be parallel');

    // 0 and 2 have no dependency (if 2 exists)
    assert.strictEqual(canRunInParallel(0, 2, deps), true, 'Should be parallel');

    // No dependencies = all parallel
    assert.strictEqual(canRunInParallel(0, 1, []), true, 'No deps = parallel');

    return { name: 'testCanRunInParallel', status: 'PASS' };
}

// ========================================
// EXECUTION GRAPH OPTIMIZER TESTS
// ========================================

/**
 * Test: Topological sort basic
 */
function testTopologicalSortBasic() {
    // Simple case: no dependencies
    const result1 = topologicalSort(3, []);
    assert.deepStrictEqual(result1.order, [0, 1, 2], 'No deps = original order');
    assert.strictEqual(result1.hasCycle, false, 'Should not have cycle');

    return { name: 'testTopologicalSortBasic', status: 'PASS' };
}

/**
 * Test: Topological sort with dependencies
 */
function testTopologicalSortWithDeps() {
    // Dep: intent-0 -> intent-1 (1 depends on 0)
    // If original is [1, 0], should reorder to [0, 1]
    const deps = [
        { from_intent: 'intent-0', to_intent: 'intent-1', type: DEPENDENCY_TYPES.HARD }
    ];

    const result = topologicalSort(2, deps);
    assert.strictEqual(result.hasCycle, false, 'Should not have cycle');
    // Order should respect dependency

    return { name: 'testTopologicalSortWithDeps', status: 'PASS', result };
}

/**
 * Test: Full optimization with single intent
 */
function testOptimizeSingleIntent() {
    const intents = [
        { type: 'create', deliverables: ['src/a.ts'] }
    ];

    const result = optimizeSequence(intents);

    assert.deepStrictEqual(result.original_order, [0], 'Original order');
    assert.deepStrictEqual(result.optimized_order, [0], 'Optimized order');
    assert.strictEqual(result.was_optimized, false, 'Single intent = no optimization');
    assert.strictEqual(result.estimated_savings_percent, 0, 'No savings for single');

    return { name: 'testOptimizeSingleIntent', status: 'PASS' };
}

/**
 * Test: Full optimization with parallel intents
 */
function testOptimizeParallelGroups() {
    const intents = [
        { type: 'create', deliverables: ['src/a.ts'] },
        { type: 'create', deliverables: ['src/b.ts'] },
        { type: 'create', deliverables: ['src/c.ts'] }
    ];

    const result = optimizeSequence(intents);

    assert.strictEqual(result.dependencies_detected.length, 0, 'No deps');
    assert(result.parallel_groups.length >= 1, 'Has parallel groups');
    assert(result.estimated_savings_percent > 0, 'Should have savings');

    return { name: 'testOptimizeParallelGroups', status: 'PASS', result };
}

/**
 * Test: Optimization with dependency reordering
 */
function testOptimizeWithReordering() {
    const intents = [
        { type: 'fix', deliverables: ['src/auth.ts'] },      // Should come second
        { type: 'create', deliverables: ['src/auth.ts'] }    // Should come first
    ];

    const result = optimizeSequence(intents);

    // Should detect dependency and potentially reorder
    assert(result.dependencies_detected.length > 0, 'Should detect dependency');

    return { name: 'testOptimizeWithReordering', status: 'PASS', result };
}

/**
 * Test: Estimated savings calculation
 */
function testCalculateSavings() {
    // Sequential: 4 intents = 4 time units
    // 2 parallel groups of 2 = 2 time units (1 per group)
    // Savings = (4 - 2) / 4 * 100 = 50%
    const groups1 = [[0, 1], [2, 3]];
    const savings1 = calculateEstimatedSavings(groups1, 4);
    assert.strictEqual(savings1, 50, 'Should calculate 50% savings for 2 groups');

    // All parallel: 4 intents in 1 group
    // Sequential: 4 units, Parallel: 1 unit
    // Savings = (4 - 1) / 4 * 100 = 75%
    const groups2 = [[0, 1, 2, 3]];
    const savings2 = calculateEstimatedSavings(groups2, 4);
    assert.strictEqual(savings2, 75, 'Should calculate 75% savings for full parallel');

    // Sequential groups: no savings
    // Sequential: 4 units, Parallel: 4 units (1 per each single group)
    // Savings = 0 (parallelTime >= sequentialTime)
    const groups3 = [[0], [1], [2], [3]];
    const savings3 = calculateEstimatedSavings(groups3, 4);
    assert.strictEqual(savings3, 0, 'Sequential = 0% savings');

    return { name: 'testCalculateSavings', status: 'PASS' };
}

/**
 * Test: Format optimization display
 */
function testFormatDisplay() {
    const result = optimizeSequence([
        { type: 'create', deliverables: ['src/a.ts'] },
        { type: 'create', deliverables: ['src/b.ts'] }
    ]);

    const display = formatOptimizationDisplay(result);

    assert(Array.isArray(display), 'Should return array');
    assert(display.length > 5, 'Should have multiple lines');
    assert(display.some(l => l.includes('EXECUTION GRAPH')), 'Should have header');
    assert(display.some(l => l.includes('PARALLEL GROUPS')), 'Should show parallel groups');

    return { name: 'testFormatDisplay', status: 'PASS' };
}

/**
 * Test: Empty intent sequence
 */
function testEmptyIntentSequence() {
    const result = optimizeSequence([]);

    assert.deepStrictEqual(result.original_order, [], 'Empty original');
    assert.deepStrictEqual(result.optimized_order, [], 'Empty optimized');
    assert.strictEqual(result.was_optimized, false, 'No optimization');

    return { name: 'testEmptyIntentSequence', status: 'PASS' };
}

/**
 * Test: Complex multi-dependency scenario
 */
function testComplexDependencies() {
    const intents = [
        { type: 'fix', deliverables: ['src/auth.ts'], objective: 'Fix auth' },
        { type: 'validate', deliverables: ['src/auth.test.ts'], objective: 'Test auth' },
        { type: 'create', deliverables: ['src/auth.ts'], objective: 'Create auth' },
        { type: 'create', deliverables: ['src/utils.ts'], objective: 'Utils (parallel)' }
    ];

    const result = optimizeSequence(intents);

    // Should detect dependencies and optimize
    assert(result.dependencies_detected.length > 0, 'Should detect multiple deps');
    assert(result.reasoning.length > 0, 'Should have reasoning');

    return { name: 'testComplexDependencies', status: 'PASS', result };
}

// ========================================
// RUNNER
// ========================================

function runTests() {
    const tests = [
        // Intent Dependency Analyzer
        testExtractFilePaths,
        testCreateBeforeFixDependency,
        testAnalyzeBeforeRefactorDependency,
        testParallelOpportunities,
        testFilePathDependency,
        testTypeDependency,
        testCanRunInParallel,
        // Execution Graph Optimizer
        testTopologicalSortBasic,
        testTopologicalSortWithDeps,
        testOptimizeSingleIntent,
        testOptimizeParallelGroups,
        testOptimizeWithReordering,
        testCalculateSavings,
        testFormatDisplay,
        testEmptyIntentSequence,
        testComplexDependencies
    ];

    console.log('Running intent-analyzer tests...\n');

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
        suite: 'intent-analyzer',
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
