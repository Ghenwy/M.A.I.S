/**
 * @owner mais_tech_one
 * MAIS+ Dependency Learner - Phase 5b Intelligence (GC-2)
 *
 * Learns from execution history to detect hidden dependencies.
 * Records execution patterns and analyzes failure patterns to discover
 * dependencies not detectable by static analysis.
 *
 * @version 1.0.0
 * @license MIT
 */

const path = require('path');
const { readJson, writeJson, fileExists } = require('../shared/file-utils');

/**
 * @owner mais_tech_one
 * Memory file path for graph optimization data
 */
const MEMORY_FILE_PATH = path.join(__dirname, '../../../Framework/commands/mais_executor/executor_memory.json');

/**
 * @owner mais_tech_one
 * Minimum occurrences before pattern is considered significant
 */
const MIN_OCCURRENCES = 3;

/**
 * @owner mais_tech_one
 * Confidence threshold for hidden dependency detection
 */
const CONFIDENCE_THRESHOLD = 70;

/**
 * @owner mais_tech_one
 * Initialize memory structure if not exists
 *
 * @returns {object} Memory structure
 */
function initMemory() {
    return {
        graph_optimization: {
            patterns: [],
            hidden_dependencies: [],
            stats: {
                patterns_learned: 0,
                hidden_deps_detected: 0,
                optimizations_applied: 0,
                success_rate_after_optimization: 0,
                avg_improvement_percent: 0
            }
        },
        last_updated: null
    };
}

/**
 * @owner mais_tech_one
 * Load memory from file
 *
 * @returns {object} Memory structure
 */
function loadMemory() {
    if (!fileExists(MEMORY_FILE_PATH)) {
        return initMemory();
    }
    const data = readJson(MEMORY_FILE_PATH, initMemory());
    if (!data.graph_optimization) {
        data.graph_optimization = initMemory().graph_optimization;
    }
    return data;
}

/**
 * @owner mais_tech_one
 * Save memory to file
 *
 * @param {object} memory - Memory structure to save
 */
function saveMemory(memory) {
    memory.last_updated = new Date().toISOString();
    writeJson(MEMORY_FILE_PATH, memory);
}

/**
 * @owner mais_tech_one
 * Create pattern key from intent pair
 *
 * @param {string} type1 - First intent type
 * @param {string} type2 - Second intent type
 * @returns {string} Pattern key
 */
function createPatternKey(type1, type2) {
    return `${type1.toLowerCase()}|${type2.toLowerCase()}`;
}

/**
 * @owner mais_tech_one
 * Extract intent type from task or intent object
 *
 * @param {object} item - Task or intent object
 * @returns {string} Intent type
 */
function extractIntentType(item) {
    if (item.type) return item.type.toLowerCase();
    if (item.intent) return item.intent.toLowerCase();
    if (item.objective) {
        const objective = item.objective.toLowerCase();
        if (objective.includes('create')) return 'create';
        if (objective.includes('fix')) return 'fix';
        if (objective.includes('analyze')) return 'analyze';
        if (objective.includes('refactor')) return 'refactor';
        if (objective.includes('validate')) return 'validate';
        if (objective.includes('migrate')) return 'migrate';
    }
    return 'unknown';
}

/**
 * @owner mais_tech_one
 * Record execution pattern to memory
 *
 * @param {string} planId - Plan identifier
 * @param {object} graph - Execution graph with parallel_groups
 * @param {object} results - Execution results per task
 */
function recordExecution(planId, graph, results) {
    const memory = loadMemory();
    const patterns = memory.graph_optimization.patterns;

    if (!graph || !graph.parallel_groups || !results) {
        return;
    }

    // Analyze each parallel group for failures
    for (const group of graph.parallel_groups) {
        if (group.length < 2) continue; // Skip non-parallel groups

        // Check for failures in this parallel group
        const failures = [];
        const successes = [];

        for (const taskIdx of group) {
            const taskKey = `task-${taskIdx}`;
            const intentKey = `intent-${taskIdx}`;
            const result = results[taskKey] || results[intentKey];

            if (result) {
                if (result.success === false || result.status === 'failed') {
                    failures.push({
                        index: taskIdx,
                        type: extractIntentType(result),
                        reason: result.error || result.failure_reason || 'Unknown'
                    });
                } else {
                    successes.push({
                        index: taskIdx,
                        type: extractIntentType(result)
                    });
                }
            }
        }

        // Record pattern for each pair in the group
        for (let i = 0; i < group.length; i++) {
            for (let j = i + 1; j < group.length; j++) {
                const type1 = successes.find(s => s.index === group[i])?.type ||
                              failures.find(f => f.index === group[i])?.type || 'unknown';
                const type2 = successes.find(s => s.index === group[j])?.type ||
                              failures.find(f => f.index === group[j])?.type || 'unknown';

                const patternKey = createPatternKey(type1, type2);
                const existingPattern = patterns.find(p =>
                    createPatternKey(p.intent_pair[0], p.intent_pair[1]) === patternKey
                );

                const hadFailure = failures.some(f => f.index === group[i] || f.index === group[j]);

                if (existingPattern) {
                    existingPattern.occurrences++;
                    if (hadFailure) {
                        existingPattern.attempted_parallel = true;
                        existingPattern.success = false;
                        if (!existingPattern.failure_reason && failures.length > 0) {
                            existingPattern.failure_reason = failures[0].reason;
                        }
                    }
                } else {
                    patterns.push({
                        intent_pair: [type1, type2],
                        attempted_parallel: true,
                        success: !hadFailure,
                        failure_reason: hadFailure && failures.length > 0 ? failures[0].reason : undefined,
                        occurrences: 1,
                        first_detected: new Date().toISOString(),
                        plans: [planId]
                    });
                }
            }
        }
    }

    memory.graph_optimization.stats.patterns_learned = patterns.length;
    saveMemory(memory);
}

/**
 * @owner mais_tech_one
 * Detect hidden dependency from failure pattern
 *
 * @param {object} failure - Failure analysis object
 * @returns {object|null} HiddenDependency or null
 */
function detectHiddenDependency(failure) {
    if (!failure || !failure.task1 || !failure.task2) {
        return null;
    }

    const memory = loadMemory();
    const patterns = memory.graph_optimization.patterns;

    const type1 = extractIntentType(failure.task1);
    const type2 = extractIntentType(failure.task2);

    // Find matching pattern
    const pattern = patterns.find(p =>
        (p.intent_pair[0] === type1 && p.intent_pair[1] === type2) ||
        (p.intent_pair[0] === type2 && p.intent_pair[1] === type1)
    );

    if (!pattern || pattern.occurrences < MIN_OCCURRENCES) {
        return null;
    }

    // Calculate confidence based on occurrences and failure rate
    const failureRate = pattern.success ? 0 : 1;
    const confidence = Math.min(95, Math.round(
        (pattern.occurrences / MIN_OCCURRENCES) * 30 + failureRate * 50 + 20
    ));

    if (confidence < CONFIDENCE_THRESHOLD) {
        return null;
    }

    // Determine dependency direction based on failure context
    let fromDeliverable = failure.task1.deliverables?.[0] || failure.task1.objective || type1;
    let toDeliverable = failure.task2.deliverables?.[0] || failure.task2.objective || type2;

    // If task2 failed after task1 was supposed to complete, task2 depends on task1
    if (failure.task2Failed && !failure.task1Failed) {
        // task2 depends on task1
    } else if (failure.task1Failed && !failure.task2Failed) {
        // Swap: task1 depends on task2
        [fromDeliverable, toDeliverable] = [toDeliverable, fromDeliverable];
    }

    const hiddenDep = {
        from_deliverable: fromDeliverable,
        to_deliverable: toDeliverable,
        detected_from: failure.planId || 'unknown',
        failure_type: pattern.failure_reason || 'parallel_execution_failure',
        confidence: confidence,
        occurrences: pattern.occurrences,
        detected_at: new Date().toISOString()
    };

    // Add to memory if not duplicate
    const existingDep = memory.graph_optimization.hidden_dependencies.find(d =>
        d.from_deliverable === hiddenDep.from_deliverable &&
        d.to_deliverable === hiddenDep.to_deliverable
    );

    if (!existingDep) {
        memory.graph_optimization.hidden_dependencies.push(hiddenDep);
        memory.graph_optimization.stats.hidden_deps_detected =
            memory.graph_optimization.hidden_dependencies.length;
        saveMemory(memory);
    }

    return hiddenDep;
}

/**
 * @owner mais_tech_one
 * Get known hidden dependencies from memory
 *
 * @returns {Array} Array of HiddenDependency objects
 */
function getKnownHiddenDeps() {
    const memory = loadMemory();
    return memory.graph_optimization.hidden_dependencies || [];
}

/**
 * @owner mais_tech_one
 * Get patterns from memory
 *
 * @returns {Array} Array of ExecutionPattern objects
 */
function getPatterns() {
    const memory = loadMemory();
    return memory.graph_optimization.patterns || [];
}

/**
 * @owner mais_tech_one
 * Get statistics
 *
 * @returns {object} GraphOptimizationStats
 */
function getStats() {
    const memory = loadMemory();
    return memory.graph_optimization.stats;
}

/**
 * @owner mais_tech_one
 * Update statistics after optimization
 *
 * @param {object} updates - Stats updates
 */
function updateStats(updates) {
    const memory = loadMemory();
    Object.assign(memory.graph_optimization.stats, updates);
    saveMemory(memory);
}

/**
 * @owner mais_tech_one
 * Check if two intent types should be sequentialized based on learned patterns
 *
 * @param {string} type1 - First intent type
 * @param {string} type2 - Second intent type
 * @returns {object} { shouldSequentialize: boolean, reason: string, confidence: number }
 */
function shouldSequentialize(type1, type2) {
    const patterns = getPatterns();
    const key1 = createPatternKey(type1, type2);
    const key2 = createPatternKey(type2, type1);

    const pattern = patterns.find(p =>
        createPatternKey(p.intent_pair[0], p.intent_pair[1]) === key1 ||
        createPatternKey(p.intent_pair[0], p.intent_pair[1]) === key2
    );

    if (!pattern || pattern.occurrences < MIN_OCCURRENCES) {
        return { shouldSequentialize: false, reason: '', confidence: 0 };
    }

    // If pattern shows failures when parallelized, recommend sequential
    if (pattern.attempted_parallel && !pattern.success) {
        const confidence = Math.min(95, Math.round(
            (pattern.occurrences / MIN_OCCURRENCES) * 40 + 40
        ));
        return {
            shouldSequentialize: true,
            reason: pattern.failure_reason || 'Parallel execution failures detected',
            confidence
        };
    }

    return { shouldSequentialize: false, reason: '', confidence: 0 };
}

/**
 * @owner mais_tech_one
 * Clear all learned data (for testing/reset)
 */
function clearMemory() {
    const memory = initMemory();
    saveMemory(memory);
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);

    if (args.includes('--help')) {
        console.log(`
MAIS+ Dependency Learner - GC-2

Usage: node dependency-learner.js [options]

Options:
  --stats              Show learning statistics
  --patterns           Show learned patterns
  --deps               Show hidden dependencies
  --clear              Clear all learned data
  --test               Run test simulation
  --help               Show this help

Output:
  JSON data for programmatic use
`);
        process.exit(0);
    }

    if (args.includes('--stats')) {
        const stats = getStats();
        console.log(JSON.stringify(stats, null, 2));
        return;
    }

    if (args.includes('--patterns')) {
        const patterns = getPatterns();
        console.log(JSON.stringify(patterns, null, 2));
        return;
    }

    if (args.includes('--deps')) {
        const deps = getKnownHiddenDeps();
        console.log(JSON.stringify(deps, null, 2));
        return;
    }

    if (args.includes('--clear')) {
        clearMemory();
        console.log('Memory cleared');
        return;
    }

    if (args.includes('--test')) {
        // Simulate execution recording
        const testPlanId = 'test-plan-001';
        const testGraph = {
            parallel_groups: [[0, 1, 2], [3, 4]]
        };
        const testResults = {
            'task-0': { success: true, type: 'create' },
            'task-1': { success: false, type: 'fix', error: 'File not found' },
            'task-2': { success: true, type: 'create' },
            'task-3': { success: true, type: 'validate' },
            'task-4': { success: true, type: 'validate' }
        };

        recordExecution(testPlanId, testGraph, testResults);
        console.log('Test execution recorded');

        // Simulate hidden dependency detection
        const failure = {
            task1: { type: 'create', objective: 'Create auth module' },
            task2: { type: 'fix', objective: 'Fix auth bug', failed: true },
            task2Failed: true,
            task1Failed: false,
            planId: testPlanId
        };

        // Repeat to meet MIN_OCCURRENCES
        for (let i = 0; i < MIN_OCCURRENCES; i++) {
            detectHiddenDependency(failure);
        }

        console.log('\nHidden Dependencies:');
        console.log(JSON.stringify(getKnownHiddenDeps(), null, 2));

        console.log('\nShould Sequentialize (create, fix):');
        console.log(JSON.stringify(shouldSequentialize('create', 'fix'), null, 2));
        return;
    }

    console.log('Use --help for usage information');
}

module.exports = {
    recordExecution,
    detectHiddenDependency,
    getKnownHiddenDeps,
    getPatterns,
    getStats,
    updateStats,
    shouldSequentialize,
    clearMemory,
    loadMemory,
    saveMemory,
    MIN_OCCURRENCES,
    CONFIDENCE_THRESHOLD
};

if (require.main === module) {
    main();
}
