'use strict';
/**
 * @owner mais_tech_excell
 * F-010 Integration: Pipeline Context Sync Functions
 *
 * Bridges phase-checkpoint with pipeline_context.json.
 * Extracted from phase-checkpoint.js to reduce MODULE_LOC.
 *
 * @version 1.0.0
 */

const fs = require('fs');
const path = require('path');
const { readJson, ensureDir } = require('./file-utils');
const { getProjectRoot } = require('./project-root');

const PROJECT_ROOT = getProjectRoot();

// Pipeline phases (mirrored from phase-checkpoint to avoid circular dep)
const PHASES = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D5.5', 'D6'];

const PHASE_TO_STEP_MAP = {
    'D0': null,    'D1': 'prd',     'D2': 'plan',
    'D3': 'exec',  'D4': 'analyst', 'D5': 'fixer',
    'D5.5': 'verify', 'D6': null
};

const PHASE_TO_STATE_MAP = {
    'D1': 'PRD_COMPLETE',      'D2': 'PLAN_COMPLETE',
    'D3': 'EXEC_COMPLETE',     'D4': 'ANALYST_COMPLETE',
    'D5': 'FIXER_COMPLETE',    'D5.5': 'VERIFY_COMPLETE',
    'D6': 'PIPELINE_COMPLETE'
};

/**
 * Apply artifact updates based on phase
 */
function applyArtifactUpdate(context, phase, outputPath) {
    if (!outputPath) return;
    const artifactMap = {
        'D1': 'prd_path',
        'D2': 'plan_path',
        'D4': 'analysis_path',
        'D5': 'fix_report_path'
    };
    if (artifactMap[phase]) {
        context.artifacts[artifactMap[phase]] = outputPath;
    }
}

/**
 * Get phase state descriptor
 */
function getPhaseState(phase, error, step) {
    if (error) {
        return {
            step_state: (step || 'UNKNOWN').toUpperCase() + '_FAILED',
            status: 'failed'
        };
    }
    return {
        step_state: PHASE_TO_STATE_MAP[phase] || phase,
        status: phase === 'D6' ? 'complete' : 'running'
    };
}

/**
 * Get pipeline context file path
 */
function getPipelineContextPath(pipelineId) {
    return path.join(
        PROJECT_ROOT,
        '.claude', 'Framework', 'commands', 'mais_dev_team',
        pipelineId,
        'pipeline_context.json'
    );
}

/**
 * Load pipeline context from file
 */
function loadPipelineContext(contextPath) {
    const fullPath = path.isAbsolute(contextPath)
        ? contextPath
        : path.join(PROJECT_ROOT, contextPath);

    if (!fs.existsSync(fullPath)) {
        return { error: 'PIPELINE-CONTEXT-NOT-FOUND', message: `Pipeline context not found: ${contextPath}` };
    }

    try {
        return readJson(fullPath);
    } catch (e) {
        return { error: 'PIPELINE-CONTEXT-INVALID', message: `Cannot parse pipeline context: ${e.message}` };
    }
}

/**
 * Save pipeline context atomically
 */
function savePipelineContext(contextPath, context) {
    const fullPath = path.isAbsolute(contextPath)
        ? contextPath
        : path.join(PROJECT_ROOT, contextPath);

    ensureDir(path.dirname(fullPath));
    const tempPath = fullPath + '.tmp';
    fs.writeFileSync(tempPath, JSON.stringify(context, null, 2));
    fs.renameSync(tempPath, fullPath);
    return fullPath;
}

/**
 * Update a single step status in pipeline context (extracted for CCN reduction)
 */
function updateStepInContext(pipelineContext, step, now, error, outputPath) {
    if (!step || !pipelineContext.steps || !pipelineContext.steps[step]) return;
    pipelineContext.steps[step].status = error ? 'failed' : 'complete';
    if (error) pipelineContext.steps[step].error = error;
    pipelineContext.steps[step].completed_at = now;
    if (outputPath) pipelineContext.steps[step].output_path = outputPath;
}

/**
 * Update checkpoint.json after pipeline context sync (lazy require breaks circular dep)
 */
function updateCheckpointAfterSync(pipelineId, phase, error, outputPath) {
    const pc = require('./phase-checkpoint'); /* intentional: lazy require breaks circular dep */
    const checkpoint = pc.loadCheckpoint(pipelineId);
    if (checkpoint.error) return;
    if (error) {
        pc.failPhase(checkpoint, phase, error);
    } else {
        pc.completePhase(checkpoint, phase, outputPath);
    }
    pc.saveCheckpoint(checkpoint);
}

/**
 * Sync phase completion to pipeline_context.json (F-010 fix)
 */
function syncPhaseToPipelineContext(pipelineId, phase, options = {}) {
    const { outputPath, error, context } = options;

    const contextPath = getPipelineContextPath(pipelineId);
    const pipelineContext = loadPipelineContext(contextPath);

    if (pipelineContext.error) return pipelineContext;

    const now = new Date().toISOString();
    const step = PHASE_TO_STEP_MAP[phase];

    updateStepInContext(pipelineContext, step, now, error, outputPath);
    applyArtifactUpdate(pipelineContext, phase, outputPath);

    const { step_state, status } = getPhaseState(phase, error, step);
    pipelineContext.state.current_step = step_state;
    pipelineContext.state.current_status = status;

    const completedCount = Object.values(pipelineContext.steps || {})
        .filter(s => s.status === 'complete').length;
    pipelineContext.state.completed_steps = completedCount;

    if (pipelineContext.metadata) pipelineContext.metadata.updated = now;

    if (!pipelineContext.history) pipelineContext.history = [];
    pipelineContext.history.push({
        timestamp: now,
        event: error ? 'failed' : 'completed',
        step,
        phase,
        message: error || `Phase ${phase} completed`
    });
    if (pipelineContext.history.length > 100) {
        pipelineContext.history = pipelineContext.history.slice(-100);
    }

    if (context) pipelineContext.context = { ...pipelineContext.context, ...context };

    savePipelineContext(contextPath, pipelineContext);
    updateCheckpointAfterSync(pipelineId, phase, error, outputPath);

    return {
        success: true,
        phase,
        step,
        state: pipelineContext.state.current_step,
        completed_steps: completedCount,
        updated_at: now
    };
}

/**
 * Get current phase from pipeline context (F-010 fix)
 */
function getCurrentPhaseFromContext(pipelineId) {
    const contextPath = getPipelineContextPath(pipelineId);
    const context = loadPipelineContext(contextPath);

    if (context.error) return context;

    const currentStep = context.state?.current_step || 'IDLE';
    const stateToPhase = {
        'IDLE': 'D0',
        'PRD_RUNNING': 'D1', 'PRD_COMPLETE': 'D1',
        'PLAN_RUNNING': 'D2', 'PLAN_COMPLETE': 'D2',
        'EXEC_RUNNING': 'D3', 'EXEC_COMPLETE': 'D3',
        'ANALYST_RUNNING': 'D4', 'ANALYST_COMPLETE': 'D4',
        'FIXER_RUNNING': 'D5', 'FIXER_COMPLETE': 'D5',
        'VERIFY_RUNNING': 'D5.5', 'VERIFY_FAILED': 'D5.5', 'VERIFY_COMPLETE': 'D5.5',
        'PIPELINE_COMPLETE': 'D6',
        'PIPELINE_FAILED': 'D8',
        'ABORTED': 'D8'
    };

    const phase = stateToPhase[currentStep] || 'D0';
    const phaseIndex = PHASES.indexOf(phase);
    const nextPhase = (phaseIndex >= 0 && phaseIndex < PHASES.length - 1)
        ? PHASES[phaseIndex + 1]
        : null;

    return {
        success: true,
        pipeline_id: pipelineId,
        current_step: currentStep,
        current_phase: phase,
        next_phase: nextPhase,
        completed_steps: context.state?.completed_steps || 0,
        loop_iteration: context.context?.pipeline_loop_control?.current_iteration || 0
    };
}

/**
 * CLI handler for --sync command
 */
function handleSyncCommand(args) {
    const { parseCliArgs } = require('./arg-parser');
    const defs = [
        { flag: '--pipeline-id', type: 'string', default: null, aliases: ['--project-id'] },
        { flag: '--phase',       type: 'string', default: null },
        { flag: '--output',      type: 'string', default: null },
        { flag: '--error',       type: 'string', default: null },
    ];
    const parsed = parseCliArgs(defs, args);
    if (!parsed['pipeline-id'] || !parsed.phase) {
        return { error: 'MISSING-ARGS', message: '--pipeline-id and --phase are required for --sync' };
    }
    return syncPhaseToPipelineContext(parsed['pipeline-id'], parsed.phase, {
        outputPath: parsed.output,
        error: parsed.error
    });
}

/**
 * CLI handler for --get-current-phase command
 */
function handleGetCurrentPhase(args) {
    const { parseCliArgs } = require('./arg-parser');
    const defs = [
        { flag: '--pipeline-id', type: 'string', default: null, aliases: ['--project-id'] },
    ];
    const parsed = parseCliArgs(defs, args);
    if (!parsed['pipeline-id']) {
        return { error: 'MISSING-PIPELINE-ID', message: '--pipeline-id is required for --get-current-phase' };
    }
    return getCurrentPhaseFromContext(parsed['pipeline-id']);
}

module.exports = {
    syncPhaseToPipelineContext,
    getCurrentPhaseFromContext,
    getPipelineContextPath,
    loadPipelineContext,
    savePipelineContext,
    applyArtifactUpdate,
    getPhaseState,
    handleSyncCommand,
    handleGetCurrentPhase,
    PHASE_TO_STEP_MAP,
    PHASE_TO_STATE_MAP
};
