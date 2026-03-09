/**
 * @owner mais_tech_one
 * MAIS+ Execution Graph Optimizer - Phase 3 Intelligence (MR-2)
 *
 * Optimizes intent execution sequence using dependency analysis.
 * Implements topological sort for reordering and parallel group detection.
 *
 * @version 1.0.0
 * @license MIT
 */

const {
    analyzeDependencies,
    identifyParallelGroups,
    DEPENDENCY_TYPES
} = require('./intent-dependency-analyzer');

/**
 * @owner mais_tech_one
 * Initialize graph structures for topological sort
 *
 * @param {number} intentCount - Number of intents
 * @returns {object} { adjList, inDegree }
 */
function initGraph(intentCount) {
    const adjList = {};
    const inDegree = {};
    for (let i = 0; i < intentCount; i++) {
        adjList[i] = [];
        inDegree[i] = 0;
    }
    return { adjList, inDegree };
}

/**
 * @owner mais_tech_one
 * Parse intent index from dependency string
 *
 * @param {string} intentStr - Intent string like "intent-0"
 * @returns {number|null} Parsed index or null
 */
function parseIntentIndex(intentStr) {
    const idx = parseInt(intentStr.replace('intent-', ''), 10);
    return isNaN(idx) ? null : idx;
}

/**
 * @owner mais_tech_one
 * Build graph edges from dependencies
 *
 * @param {object} graph - Graph with adjList and inDegree
 * @param {Array} dependencies - Dependencies to process
 */
function buildGraphEdges(graph, dependencies) {
    for (const dep of dependencies) {
        if (dep.type !== DEPENDENCY_TYPES.HARD) continue;

        const fromIdx = parseIntentIndex(dep.from_intent);
        const toIdx = parseIntentIndex(dep.to_intent);

        if (fromIdx !== null && toIdx !== null && toIdx < fromIdx) {
            graph.adjList[toIdx].push(fromIdx);
            graph.inDegree[fromIdx]++;
        }
    }
}

/**
 * @owner mais_tech_one
 * Process Kahn's algorithm queue
 *
 * @param {object} graph - Graph structures
 * @param {number} intentCount - Total intents
 * @returns {number[]} Topological order
 */
function processKahnQueue(graph, intentCount) {
    const queue = [];
    const result = [];

    // Find nodes with no incoming edges
    for (let i = 0; i < intentCount; i++) {
        if (graph.inDegree[i] === 0) queue.push(i);
    }

    // Process queue
    while (queue.length > 0) {
        const node = queue.shift();
        result.push(node);

        for (const neighbor of graph.adjList[node]) {
            graph.inDegree[neighbor]--;
            if (graph.inDegree[neighbor] === 0) {
                queue.push(neighbor);
            }
        }
    }

    return result;
}

/**
 * @owner mais_tech_one
 * Topological sort using Kahn's algorithm
 * Returns an ordered sequence respecting all hard dependencies
 *
 * @param {number} intentCount - Total number of intents
 * @param {Array} dependencies - Detected dependencies
 * @returns {object} { order: number[], hasCycle: boolean }
 */
function topologicalSort(intentCount, dependencies) {
    if (intentCount === 0) return { order: [], hasCycle: false };
    if (intentCount === 1) return { order: [0], hasCycle: false };

    const graph = initGraph(intentCount);
    buildGraphEdges(graph, dependencies);
    const result = processKahnQueue(graph, intentCount);

    // Check for cycle
    const hasCycle = result.length !== intentCount;
    if (hasCycle) {
        return { order: Array.from({ length: intentCount }, (_, i) => i), hasCycle: true };
    }

    return { order: result, hasCycle: false };
}

/**
 * @owner mais_tech_one
 * Calculate estimated time savings from parallelization
 *
 * @param {number[][]} parallelGroups - Parallel groups
 * @param {number} intentCount - Total intents
 * @param {object} options - Options including avgIntentTime
 * @returns {number} Estimated savings percentage
 */
function calculateEstimatedSavings(parallelGroups, intentCount, options = {}) {
    if (intentCount <= 1) return 0;
    if (parallelGroups.length === 0) return 0;

    const avgIntentTime = options.avgIntentTime || 1; // Default 1 unit per intent

    // Sequential time: intentCount * avgIntentTime
    const sequentialTime = intentCount * avgIntentTime;

    // Parallel time: sum of group times
    // Each group: intents in group run in parallel, so time = avgIntentTime
    // But if group has 1 intent, it's sequential within that step
    const parallelTime = parallelGroups.reduce((total, group) => {
        // Group with multiple intents runs in parallel (1 unit)
        // Group with single intent takes 1 unit
        return total + avgIntentTime;
    }, 0);

    // If no savings (sequential execution), return 0
    if (parallelTime >= sequentialTime) return 0;

    const savings = ((sequentialTime - parallelTime) / sequentialTime) * 100;
    return Math.round(Math.max(0, savings));
}

/**
 * @owner mais_tech_one
 * Build reasoning explanation for optimization
 *
 * @param {number[]} originalOrder - Original sequence
 * @param {number[]} optimizedOrder - Optimized sequence
 * @param {Array} dependencies - Detected dependencies
 * @param {number[][]} parallelGroups - Parallel groups
 * @param {number} savings - Estimated savings percentage
 * @returns {string} Human-readable reasoning
 */
function buildReasoning(originalOrder, optimizedOrder, dependencies, parallelGroups, savings) {
    const parts = [];

    // Check if reordering occurred
    const wasReordered = originalOrder.some((v, i) => v !== optimizedOrder[i]);
    if (wasReordered) {
        parts.push('Intent sequence reordered to respect dependencies');
    } else {
        parts.push('Original sequence preserves dependency order');
    }

    // Parallel groups info
    if (parallelGroups.length > 1) {
        const parallelCount = parallelGroups.filter(g => g.length > 1).length;
        if (parallelCount > 0) {
            parts.push(`${parallelGroups.length} execution groups identified`);
            parts.push(`${parallelCount} group(s) can run in parallel`);
        }
    } else {
        parts.push('Sequential execution required (all intents have dependencies)');
    }

    // Savings
    if (savings > 0) {
        parts.push(`Estimated time savings: ${savings}%`);
    }

    // Dependencies summary
    const hardDeps = dependencies.filter(d => d.type === DEPENDENCY_TYPES.HARD).length;
    const softDeps = dependencies.filter(d => d.type === DEPENDENCY_TYPES.SOFT).length;
    if (hardDeps > 0 || softDeps > 0) {
        parts.push(`${hardDeps} hard + ${softDeps} soft dependencies detected`);
    }

    return parts.join('. ') + '.';
}

/**
 * @owner mais_tech_one
 * Main optimizer function - produces optimized execution sequence
 *
 * @param {Array} intentSequence - Array of intent objects
 * @param {object} options - Optimization options
 * @returns {OptimizedSequence} Optimization result
 */
function optimizeSequence(intentSequence, options = {}) {
    const intentCount = intentSequence.length;

    // Default result (no optimization)
    const defaultResult = {
        original_order: Array.from({ length: intentCount }, (_, i) => i),
        optimized_order: Array.from({ length: intentCount }, (_, i) => i),
        dependencies_detected: [],
        parallel_groups: intentCount > 0 ? [[0]] : [],
        estimated_savings_percent: 0,
        reasoning: 'No optimization needed (single intent or no dependencies)',
        was_optimized: false
    };

    if (intentCount <= 1) {
        return defaultResult;
    }

    // Analyze dependencies
    const dependencies = analyzeDependencies(intentSequence);

    // No dependencies = all parallel
    if (dependencies.length === 0) {
        const allParallelGroup = Array.from({ length: intentCount }, (_, i) => i);
        const savings = calculateEstimatedSavings([allParallelGroup], intentCount, options);

        return {
            original_order: Array.from({ length: intentCount }, (_, i) => i),
            optimized_order: Array.from({ length: intentCount }, (_, i) => i),
            dependencies_detected: [],
            parallel_groups: [allParallelGroup],
            estimated_savings_percent: savings,
            reasoning: `All ${intentCount} intents can run in parallel (no dependencies)`,
            was_optimized: savings > 0
        };
    }

    // Topological sort for reordering
    const { order: optimizedOrder, hasCycle } = topologicalSort(intentCount, dependencies);

    // If cycle detected, warn but proceed with original order
    let cycleWarning = null;
    if (hasCycle) {
        cycleWarning = 'Circular dependency detected, using original order';
    }

    // Identify parallel groups based on optimized order
    const parallelGroups = identifyParallelGroups(intentCount, dependencies);

    // Reorder parallel groups according to optimized order
    const orderedParallelGroups = parallelGroups.map(group => {
        return group.sort((a, b) => {
            const aIdx = optimizedOrder.indexOf(a);
            const bIdx = optimizedOrder.indexOf(b);
            return aIdx - bIdx;
        });
    });

    // Calculate savings
    const savings = calculateEstimatedSavings(orderedParallelGroups, intentCount, options);

    // Build reasoning
    const originalOrder = Array.from({ length: intentCount }, (_, i) => i);
    const reasoning = buildReasoning(
        originalOrder,
        optimizedOrder,
        dependencies,
        orderedParallelGroups,
        savings
    );

    const wasOptimized = savings > 0 ||
        originalOrder.some((v, i) => v !== optimizedOrder[i]);

    return {
        original_order: originalOrder,
        optimized_order: optimizedOrder,
        dependencies_detected: dependencies,
        parallel_groups: orderedParallelGroups,
        estimated_savings_percent: savings,
        reasoning: cycleWarning ? `${cycleWarning}. ${reasoning}` : reasoning,
        was_optimized: wasOptimized,
        has_cycle: hasCycle
    };
}

/**
 * @owner mais_tech_one
 * Format optimization result for display
 *
 * @param {OptimizedSequence} result - Optimization result
 * @returns {string[]} Lines for display
 */
function formatOptimizationDisplay(result) {
    const lines = [];

    lines.push('========================================');
    lines.push('EXECUTION GRAPH OPTIMIZATION');
    lines.push('========================================');
    lines.push(`Original:  [${result.original_order.join(', ')}]`);
    lines.push(`Optimized: [${result.optimized_order.join(', ')}]`);
    lines.push(`Optimized: ${result.was_optimized ? 'YES' : 'NO'}`);
    lines.push(`Dependencies: ${result.dependencies_detected.length}`);
    lines.push(`Parallel Groups: ${result.parallel_groups.length}`);
    lines.push(`Estimated Savings: ${result.estimated_savings_percent}%`);
    lines.push('----------------------------------------');

    if (result.parallel_groups.length > 0) {
        lines.push('PARALLEL GROUPS:');
        result.parallel_groups.forEach((group, idx) => {
            const mode = group.length > 1 ? 'PARALLEL' : 'SEQUENTIAL';
            lines.push(`  Group ${idx + 1}: [${group.join(', ')}] (${mode})`);
        });
    }

    if (result.dependencies_detected.length > 0) {
        lines.push('----------------------------------------');
        lines.push('DEPENDENCIES:');
        result.dependencies_detected.forEach(dep => {
            lines.push(`  ${dep.from_intent} -> ${dep.to_intent} (${dep.type})`);
            lines.push(`    Reason: ${dep.reason}`);
        });
    }

    lines.push('----------------------------------------');
    lines.push(result.reasoning);
    lines.push('========================================');

    return lines;
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);

    if (args.includes('--help')) {
        console.log(`
MAIS+ Execution Graph Optimizer

Usage: node execution-graph-optimizer.js [options]

Options:
  --test               Run with sample data
  --optimize FILE      Optimize intents from JSON file
  --display            Show formatted display output
  --help               Show this help

Output:
  JSON OptimizedSequence object
`);
        process.exit(0);
    }

    if (args.includes('--test')) {
        const testIntents = [
            { type: 'fix', deliverables: ['src/auth.ts'], objective: 'Fix auth bug' },
            { type: 'create', deliverables: ['src/auth.ts'], objective: 'Create auth module' },
            { type: 'create', deliverables: ['src/utils.ts'], objective: 'Create utils' }
        ];

        const result = optimizeSequence(testIntents);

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
        const data = readJson(filePath, { intent_sequence: [] });
        const intents = data.intent_sequence || data;
        const result = optimizeSequence(intents);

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
    optimizeSequence,
    topologicalSort,
    calculateEstimatedSavings,
    buildReasoning,
    formatOptimizationDisplay
};

if (require.main === module) {
    main();
}
