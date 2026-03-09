/**
 * @owner mais_tech_one
 * MAIS+ Plan Mode to Executor Bridge
 * Bidirectional compatibility between plan mode and executor
 *
 * @version 2.1.0
 * @license MIT
 */

const { readJson, writeJson } = require('../shared/file-utils');
const { calculateCompatibilityScore } = require('../shared/compatibility-bridge');
const { getProjectRoot } = require('../shared/project-root');
const path = require('path');
const fs = require('fs');

// GC-2: Self-Optimizing Execution Graphs
const { optimizeGraph } = require('./graph-optimizer');
const { recordExecution } = require('./dependency-learner');

/**
 * @owner mais_tech_one
 * Convert plan mode output to executor format
 */
function convertPlanToExecutorFormat(planModeDir, planId) {
    const statePath = path.join(planModeDir, planId, 'state.json');
    const planPath = path.join(planModeDir, planId, 'full_plan.md');

    if (!fs.existsSync(statePath) || !fs.existsSync(planPath)) {
        return { success: false, error: 'PLAN_FILES_NOT_FOUND' };
    }

    const state = readJson(statePath);
    const planContent = fs.readFileSync(planPath, 'utf8');

    // Build executor-compatible plan
    const executorPlan = {
        metadata: {
            project_id: planId,
            scope: 'custom',
            stack: state.stack || 'typescript',
            methodology: state.execution_mode === 'parallel' ? 'PARALLEL' : 'TRADITIONAL',
            created_at: state.started_at,
            plan_mode_id: planId
        },
        phases: [],
        dependency_graph: {
            execution_order: [],
            parallel_groups: state.execution_mode === 'parallel' ? [] : undefined
        },
        intent_sequence: state.intent_sequence || []
    };

    // Convert intent_sequence to phases
    if (state.intent_sequence && Array.isArray(state.intent_sequence)) {
        state.intent_sequence.forEach((intent, idx) => {
            const phase = {
                id: `PHASE-${idx + 1}`,
                name: `${intent.type.toUpperCase()} Phase`,
                description: intent.objective || `${intent.type} implementation`,
                subphases: [{
                    id: `SP-${idx + 1}-01`,
                    name: intent.deliverables?.join(', ') || `${intent.type} task`,
                    objective: intent.objective || `Execute ${intent.type}`,
                    assigned_agent: state.agents?.primary || 'mais_tech_excell',
                    secondary_agent: state.agents?.fallback,
                    tasks: intent.deliverables || [],
                    dod: [`Complete ${intent.type} phase`, 'All deliverables created'],
                    evidence: [],
                    dependencies: []
                }]
            };
            executorPlan.phases.push(phase);
            executorPlan.dependency_graph.execution_order.push(`SP-${idx + 1}-01`);
        });
    }

    return {
        success: true,
        executor_plan: executorPlan,
        compatibility_score: 85
    };
}

/**
 * @owner mais_tech_one
 * Validate compatibility before handoff
 */
function validateExecutorHandoff(planModeDir, planId) {
    const result = convertPlanToExecutorFormat(planModeDir, planId);

    if (!result.success) {
        return result;
    }

    const score = calculateCompatibilityScore('plan', 'executor', result.executor_plan);

    return {
        success: score >= 70,
        compatibility_score: score,
        recommendation: score >= 70 ? 'APPROVED' : 'REVIEW_NEEDED',
        executor_plan: result.executor_plan
    };
}

/**
 * @owner mais_tech_one
 * Apply GC-2 graph optimization to execution plan
 * Uses learned patterns to optimize parallel vs sequential execution
 *
 * @param {object} executorPlan - Plan with dependency_graph.parallel_groups
 * @returns {object} Optimized plan with graph_optimization metadata
 */
function applyGraphOptimization(executorPlan) {
    if (!executorPlan.dependency_graph || !executorPlan.dependency_graph.parallel_groups) {
        return { plan: executorPlan, optimization: null };
    }

    const graph = {
        parallel_groups: executorPlan.dependency_graph.parallel_groups,
        tasks: executorPlan.phases?.flatMap((phase, phaseIdx) =>
            (phase.subphases || []).map((sp, spIdx) => ({
                type: phase.name?.split(' ')[0]?.toLowerCase() || 'unknown',
                objective: sp.objective,
                deliverables: sp.tasks
            }))
        ) || []
    };

    const optimization = optimizeGraph(graph);

    // Apply optimized parallel groups if improvement detected
    if (optimization.optimizations_applied.length > 0) {
        executorPlan.dependency_graph.parallel_groups = optimization.optimized_graph.parallel_groups;
        executorPlan.metadata.graph_optimization = {
            applied: true,
            optimizations_count: optimization.optimizations_applied.length,
            improvement_percent: optimization.estimated_improvement_percent,
            hidden_deps_considered: optimization.hidden_dependencies_considered
        };
    }

    return { plan: executorPlan, optimization };
}

/**
 * @owner mais_tech_one
 * Record execution results for learning (GC-2)
 *
 * @param {string} planId - Plan identifier
 * @param {object} graph - Execution graph used
 * @param {object} results - Execution results per task
 */
function recordExecutionResults(planId, graph, results) {
    recordExecution(planId, graph, results);
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let planId = null;
    let planModeDir = null;
    let command = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--plan-id') planId = args[++i];
        else if (args[i] === '--plan-mode-dir') planModeDir = args[++i];
        else if (args[i] === '--validate') command = 'validate';
        else if (args[i] === '--convert') command = 'convert';
    }

    if (!planId) {
        console.error('Error: --plan-id is required');
        process.exit(1);
    }

    if (!planModeDir) {
        planModeDir = path.join(getProjectRoot(), '.claude', 'Framework', 'commands', 'mais_plan_mode');
    }

    let result;
    if (command === 'validate') {
        result = validateExecutorHandoff(planModeDir, planId);
    } else {
        result = convertPlanToExecutorFormat(planModeDir, planId);
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
}

if (require.main === module) {
    main();
}

module.exports = {
    convertPlanToExecutorFormat,
    validateExecutorHandoff,
    applyGraphOptimization,
    recordExecutionResults
};
