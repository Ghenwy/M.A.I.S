/**
 * @owner mais_tech_one
 * MAIS+ Graph Optimizer - Phase 5b Intelligence (GC-2)
 *
 * Applies learned patterns to optimize execution graphs.
 * Converts parallel groups to sequential when hidden dependencies
 * are detected, reducing parallel execution failures.
 *
 * @version 1.0.0
 * @license MIT
 */

const {
    getKnownHiddenDeps,
    getPatterns,
    getStats,
    updateStats,
    shouldSequentialize,
    MIN_OCCURRENCES
} = require('./dependency-learner');

const {
    analyzeDependencies,
    identifyParallelGroups,
    DEPENDENCY_TYPES
} = require('./intent-dependency-analyzer');

/**
 * @owner mais_tech_one
 * Optimization types
 * @readonly
 */
const OPTIMIZATION_TYPES = {
    REORDER: 'reorder',
    SEQUENTIALIZE: 'sequentialize',
    PARALLELIZE: 'parallelize'
};

/**
 * @owner mais_tech_one
 * Task type cache for current optimization
 */
let taskTypeCache = {};

/**
 * @owner mais_tech_one
 * Optimize execution graph based on learned history
 *
 * @param {object} executionGraph - Original execution graph
 * @param {object} history - Execution history (optional)
 * @returns {object} GraphOptimization result
 */
function optimizeGraph(executionGraph, history = null) {
    const optimizations = [];
    const hiddenDeps = getKnownHiddenDeps();
    const patterns = getPatterns();

    if (!executionGraph || !executionGraph.parallel_groups) {
        return createEmptyOptimization(executionGraph);
    }

    // Build task type cache from graph tasks array
    taskTypeCache = {};
    if (executionGraph.tasks && Array.isArray(executionGraph.tasks)) {
        executionGraph.tasks.forEach((task, idx) => {
            taskTypeCache[idx] = extractType(task);
        });
    }

    // Deep clone original graph
    const originalGraph = JSON.parse(JSON.stringify(executionGraph));
    const optimizedGraph = JSON.parse(JSON.stringify(executionGraph));
    const newParallelGroups = [];

    // Process each parallel group
    for (const group of executionGraph.parallel_groups) {
        const processedGroup = processParallelGroup(group, hiddenDeps, patterns, optimizations);
        newParallelGroups.push(...processedGroup);
    }

    optimizedGraph.parallel_groups = newParallelGroups;

    // Calculate improvement estimate
    const improvement = estimateImprovement(originalGraph, optimizedGraph);

    // Update stats
    if (optimizations.length > 0) {
        const stats = getStats();
        const newOptimizationsApplied = (stats.optimizations_applied || 0) + optimizations.length;
        const totalImprovements = (stats.avg_improvement_percent || 0) * (stats.optimizations_applied || 0) + improvement.estimated_improvement_percent;
        const avgImprovement = Math.round(totalImprovements / newOptimizationsApplied);

        updateStats({
            optimizations_applied: newOptimizationsApplied,
            avg_improvement_percent: avgImprovement
        });
    }

    return {
        original_graph: originalGraph,
        optimized_graph: optimizedGraph,
        optimizations_applied: optimizations,
        estimated_improvement_percent: improvement.estimated_improvement_percent,
        hidden_dependencies_considered: hiddenDeps.length,
        patterns_analyzed: patterns.length
    };
}

/**
 * @owner mais_tech_one
 * Process a single parallel group, applying optimizations
 *
 * @param {number[]} group - Array of task indices
 * @param {Array} hiddenDeps - Known hidden dependencies
 * @param {Array} patterns - Learned patterns
 * @param {Array} optimizations - Optimizations array to push to
 * @returns {number[][]} Processed groups (may be split)
 */
function processParallelGroup(group, hiddenDeps, patterns, optimizations) {
    if (group.length <= 1) {
        return [group];
    }

    // Check for pairs that should be sequentialized
    const toSequentialize = new Set();

    for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
            const taskI = group[i];
            const taskJ = group[j];

            // Check learned patterns
            const check = shouldSequentialize(
                getTypeForTask(taskI),
                getTypeForTask(taskJ)
            );

            if (check.shouldSequentialize) {
                toSequentialize.add(`${i}-${j}`);
                optimizations.push({
                    type: OPTIMIZATION_TYPES.SEQUENTIALIZE,
                    tasks: [`task-${taskI}`, `task-${taskJ}`],
                    reason: check.reason,
                    confidence: check.confidence
                });
            }

            // Check hidden dependencies
            const hasHiddenDep = hiddenDeps.some(dep => {
                const fromMatch = matchesTask(dep.from_deliverable, taskI) &&
                                  matchesTask(dep.to_deliverable, taskJ);
                const toMatch = matchesTask(dep.from_deliverable, taskJ) &&
                                matchesTask(dep.to_deliverable, taskI);
                return fromMatch || toMatch;
            });

            if (hasHiddenDep) {
                toSequentialize.add(`${i}-${j}`);
            }
        }
    }

    // If no sequentialization needed, return original group
    if (toSequentialize.size === 0) {
        return [group];
    }

    // Split group based on sequentialization needs
    return splitGroupForSequential(group, toSequentialize);
}

/**
 * @owner mais_tech_one
 * Split a group into multiple groups for sequential execution
 *
 * @param {number[]} group - Original group
 * @param {Set<string>} toSequentialize - Pairs that must be sequential
 * @returns {number[][]} Split groups
 */
function splitGroupForSequential(group, toSequentialize) {
    // Build dependency graph within group
    const dependsOn = new Map();
    group.forEach(idx => dependsOn.set(idx, new Set()));

    toSequentialize.forEach(pair => {
        const [i, j] = pair.split('-').map(Number);
        const taskI = group[i];
        const taskJ = group[j];
        // taskJ depends on taskI (taskI must come before taskJ)
        dependsOn.get(taskJ).add(taskI);
    });

    // Topological sort within group
    const inDegree = new Map();
    group.forEach(idx => inDegree.set(idx, dependsOn.get(idx).size));

    const result = [];
    const remaining = new Set(group);

    while (remaining.size > 0) {
        // Find tasks with no dependencies
        const ready = [];
        remaining.forEach(idx => {
            let deps = 0;
            dependsOn.get(idx).forEach(dep => {
                if (remaining.has(dep)) deps++;
            });
            if (deps === 0) {
                ready.push(idx);
            }
        });

        if (ready.length === 0) {
            // Cycle detected, just add remaining in order
            result.push(Array.from(remaining));
            break;
        }

        // Ready tasks can run in parallel
        if (ready.length > 0) {
            result.push(ready);
        }

        // Remove ready tasks from remaining
        ready.forEach(idx => remaining.delete(idx));
    }

    return result;
}

/**
 * @owner mais_tech_one
 * Get type for task from cache
 *
 * @param {number} taskIdx - Task index
 * @returns {string} Task type
 */
function getTypeForTask(taskIdx) {
    return taskTypeCache[taskIdx] || `task-${taskIdx}`;
}

/**
 * @owner mais_tech_one
 * Check if a deliverable matches a task
 *
 * @param {string} deliverable - Deliverable string
 * @param {number} taskIdx - Task index
 * @returns {boolean} True if matches
 */
function matchesTask(deliverable, taskIdx) {
    // Simple heuristic - can be enhanced
    return deliverable.includes(`task-${taskIdx}`) ||
           deliverable.includes(`intent-${taskIdx}`);
}

/**
 * @owner mais_tech_one
 * Suggest sequentializing tasks with reasoning
 *
 * @param {Array} tasks - Array of task objects
 * @param {string} reason - Reason for sequentialization
 * @returns {object} Sequentialization suggestion
 */
function suggestSequentializing(tasks, reason) {
    if (!Array.isArray(tasks) || tasks.length < 2) {
        return { valid: false, reason: 'Need at least 2 tasks to sequentialize' };
    }

    const suggestions = [];

    for (let i = 0; i < tasks.length; i++) {
        for (let j = i + 1; j < tasks.length; j++) {
            const type1 = extractType(tasks[i]);
            const type2 = extractType(tasks[j]);

            const check = shouldSequentialize(type1, type2);

            if (check.shouldSequentialize) {
                suggestions.push({
                    tasks: [tasks[i], tasks[j]],
                    reason: check.reason || reason,
                    confidence: check.confidence
                });
            }
        }
    }

    return {
        valid: suggestions.length > 0,
        suggestions,
        reason: suggestions.length > 0 ? undefined : 'No sequentialization needed based on learned patterns'
    };
}

/**
 * @owner mais_tech_one
 * Extract type from task object
 *
 * @param {object} task - Task object
 * @returns {string} Task type
 */
function extractType(task) {
    if (typeof task === 'string') return task.toLowerCase();
    if (task.type) return task.type.toLowerCase();
    if (task.intent) return task.intent.toLowerCase();
    return 'unknown';
}

/**
 * @owner mais_tech_one
 * Estimate improvement from optimization
 *
 * @param {object} original - Original graph
 * @param {object} optimized - Optimized graph
 * @returns {object} { estimated_improvement_percent, reasoning }
 */
function estimateImprovement(original, optimized) {
    const originalGroups = original.parallel_groups || [];
    const optimizedGroups = optimized.parallel_groups || [];

    // Count original parallel opportunities
    const originalParallelGroups = originalGroups.filter(g => g.length > 1);
    const originalParallelCount = originalParallelGroups.length;

    // Count optimized parallel opportunities
    const optimizedParallelGroups = optimizedGroups.filter(g => g.length > 1);
    const optimizedParallelCount = optimizedParallelGroups.length;

    // Estimate based on failure prevention
    // If we sequentialized tasks, we prevent failures
    // Trade-off: slightly longer execution but higher success rate

    const groupsAdded = optimizedGroups.length - originalGroups.length;
    const parallelismReduction = originalParallelCount > 0
        ? ((originalParallelCount - optimizedParallelCount) / originalParallelCount) * 100
        : 0;

    // Improvement is estimated as failure prevention
    // Even though we may lose some parallelism, success rate improves
    // Assume 20% improvement per sequentialization decision (failure prevention)
    const estimatedImprovement = Math.min(50, groupsAdded * 10);

    let reasoning = 'No significant changes';
    if (groupsAdded > 0) {
        reasoning = `Added ${groupsAdded} sequential execution step(s) to prevent failures`;
    }
    if (parallelismReduction > 0) {
        reasoning += `. Parallelism reduced by ${Math.round(parallelismReduction)}%`;
    }

    return {
        estimated_improvement_percent: estimatedImprovement,
        reasoning,
        groups_added: groupsAdded,
        parallelism_reduction_percent: Math.round(parallelismReduction)
    };
}

/**
 * @owner mais_tech_one
 * Create empty optimization result
 *
 * @param {object} graph - Original graph
 * @returns {object} Empty GraphOptimization
 */
function createEmptyOptimization(graph) {
    return {
        original_graph: graph,
        optimized_graph: graph,
        optimizations_applied: [],
        estimated_improvement_percent: 0,
        hidden_dependencies_considered: 0,
        patterns_analyzed: 0
    };
}

/**
 * @owner mais_tech_one
 * Get optimization statistics
 *
 * @returns {object} GraphOptimizationStats
 */
function getOptimizationStats() {
    return getStats();
}

/**
 * @owner mais_tech_one
 * Format optimization result for display
 *
 * @param {object} result - GraphOptimization result
 * @returns {string[]} Lines for display
 */
function formatOptimizationDisplay(result) {
    const lines = [];

    lines.push('========================================');
    lines.push('GRAPH OPTIMIZATION RESULT (GC-2)');
    lines.push('========================================');

    lines.push(`Hidden Dependencies: ${result.hidden_dependencies_considered}`);
    lines.push(`Patterns Analyzed: ${result.patterns_analyzed}`);
    lines.push(`Optimizations Applied: ${result.optimizations_applied.length}`);
    lines.push(`Estimated Improvement: ${result.estimated_improvement_percent}%`);

    if (result.optimizations_applied.length > 0) {
        lines.push('----------------------------------------');
        lines.push('OPTIMIZATIONS:');
        result.optimizations_applied.forEach((opt, idx) => {
            lines.push(`  ${idx + 1}. ${opt.type.toUpperCase()}`);
            lines.push(`     Tasks: ${opt.tasks.join(', ')}`);
            lines.push(`     Reason: ${opt.reason}`);
            lines.push(`     Confidence: ${opt.confidence}%`);
        });
    }

    lines.push('----------------------------------------');
    lines.push('ORIGINAL PARALLEL GROUPS:');
    result.original_graph.parallel_groups?.forEach((group, idx) => {
        const mode = group.length > 1 ? 'PARALLEL' : 'SEQUENTIAL';
        lines.push(`  Group ${idx + 1}: [${group.join(', ')}] (${mode})`);
    });

    lines.push('----------------------------------------');
    lines.push('OPTIMIZED PARALLEL GROUPS:');
    result.optimized_graph.parallel_groups?.forEach((group, idx) => {
        const mode = group.length > 1 ? 'PARALLEL' : 'SEQUENTIAL';
        lines.push(`  Group ${idx + 1}: [${group.join(', ')}] (${mode})`);
    });

    lines.push('========================================');

    return lines;
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);

    if (args.includes('--help')) {
        console.log(`
MAIS+ Graph Optimizer - GC-2

Usage: node graph-optimizer.js [options]

Options:
  --stats              Show optimization statistics
  --test               Run test optimization
  --optimize FILE      Optimize graph from JSON file
  --help               Show this help

Output:
  JSON GraphOptimization object
`);
        process.exit(0);
    }

    if (args.includes('--stats')) {
        const stats = getOptimizationStats();
        console.log(JSON.stringify(stats, null, 2));
        return;
    }

    if (args.includes('--test')) {
        // Create test graph
        const testGraph = {
            parallel_groups: [
                [0, 1, 2],  // create, fix, create
                [3, 4]       // validate, validate
            ]
        };

        console.log('Running test optimization...');
        const result = optimizeGraph(testGraph);

        if (args.includes('--display')) {
            console.log(formatOptimizationDisplay(result).join('\n'));
        } else {
            console.log(JSON.stringify(result, null, 2));
        }
        return;
    }

    const optimizeIdx = args.indexOf('--optimize');
    if (optimizeIdx >= 0) {
        const filePath = args[optimizeIdx + 1];
        if (!filePath) {
            console.error('Error: --optimize requires file path');
            process.exit(1);
        }

        const { readJson } = require('../shared/file-utils');
        const graph = readJson(filePath, { parallel_groups: [] });

        const result = optimizeGraph(graph);

        if (args.includes('--display')) {
            console.log(formatOptimizationDisplay(result).join('\n'));
        } else {
            console.log(JSON.stringify(result, null, 2));
        }
        return;
    }

    console.log('Use --help for usage information');
}

module.exports = {
    optimizeGraph,
    suggestSequentializing,
    estimateImprovement,
    getOptimizationStats,
    formatOptimizationDisplay,
    OPTIMIZATION_TYPES,
    // For testing
    _setTaskTypeCache: (cache) => { taskTypeCache = cache; },
    _getTaskTypeCache: () => taskTypeCache
};

if (require.main === module) {
    main();
}
