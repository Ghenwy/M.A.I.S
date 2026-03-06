/**
 * @owner mais_tech_excell
 * MAIS+ Phase Checkpoint Loop - F-010 Fix
 *
 * Solves: Pipeline D0-D6 never executes because forked execution
 * doesn't persist state between phases.
 *
 * This script:
 * 1. Reads current pipeline state
 * 2. Determines next phase to execute
 * 3. Generates re-entry command with all context
 * 4. Persists checkpoint after each phase
 *
 * Usage:
 *   node phase-checkpoint.js --init --pipeline-id <ID> --scope <scope>
 *   node phase-checkpoint.js --next --context <path>
 *   node phase-checkpoint.js --checkpoint --context <path> --phase <D0-D6>
 *   node phase-checkpoint.js --status --context <path>
 *   node phase-checkpoint.js --generate-command --context <path>
 *
 * @version 1.0.0
 * @created 2026-02-23
 * @fix F-010
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, ensureDir } = require('./file-utils');
const { getProjectRoot } = require('./project-root');
const { parseCliArgs } = require('./arg-parser');

const PROJECT_ROOT = getProjectRoot();

// Pipeline phases in order
const PHASES = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D5.5', 'D6'];

// Phase to command mapping
const PHASE_COMMANDS = {
    'D0': '/mais_start',
    'D1': '/mais_prd_gen',
    'D2': '/mais_plan_creator',
    'D3': '/mais_executor',
    'D4': '/mais_executor',  // Continue execution
    'D5': '/mais_executor',  // Continue execution
    'D5.5': '/mais_executor --verify',
    'D6': null  // Terminal phase
};

// Phase descriptions
const PHASE_DESCRIPTIONS = {
    'D0': 'Initialization',
    'D1': 'PRD Generation',
    'D2': 'Plan Creation',
    'D3': 'Execution Phase 1',
    'D4': 'Execution Phase 2',
    'D5': 'Execution Phase 3',
    'D5.5': 'Verification',
    'D6': 'Pipeline Complete'
};

/**
 * @owner mais_tech_excell
 * Initialize a new pipeline checkpoint
 */
function initCheckpoint(pipelineId, scope = 'MVP') {
    const checkpoint = {
        pipeline_id: pipelineId,
        scope: scope,
        status: 'initialized',
        current_phase: 'D0',
        next_phase: 'D1',
        phases: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        iterations: 0,
        max_iterations: 5,
        context: {
            prd_path: null,
            plan_path: null,
            artifacts: []
        }
    };

    // Initialize all phases
    for (const phase of PHASES) {
        checkpoint.phases[phase] = {
            status: 'pending',
            started_at: null,
            completed_at: null,
            output_path: null,
            error: null
        };
    }

    return checkpoint;
}

/**
 * @owner mais_tech_excell
 * Get checkpoint file path
 */
function getCheckpointPath(pipelineId) {
    return path.join(
        PROJECT_ROOT,
        '.claude',
        'Framework',
        'commands',
        'mais_dev_team',
        pipelineId,
        'checkpoint.json'
    );
}

/**
 * @owner mais_tech_excell
 * Load checkpoint from file
 */
function loadCheckpoint(contextPath) {
    const fullPath = path.isAbsolute(contextPath)
        ? contextPath
        : path.join(PROJECT_ROOT, contextPath);

    if (!fs.existsSync(fullPath)) {
        // Try as pipeline ID
        const checkpointPath = getCheckpointPath(contextPath);
        if (fs.existsSync(checkpointPath)) {
            return readJson(checkpointPath);
        }
        return { error: 'CHECKPOINT-NOT-FOUND', message: `Checkpoint not found: ${contextPath}` };
    }

    return readJson(fullPath);
}

/**
 * @owner mais_tech_excell
 * Save checkpoint to file
 */
function saveCheckpoint(checkpoint) {
    const checkpointPath = getCheckpointPath(checkpoint.pipeline_id);
    ensureDir(path.dirname(checkpointPath));

    checkpoint.updated_at = new Date().toISOString();
    writeJson(checkpointPath, checkpoint);

    return checkpointPath;
}

/**
 * @owner mais_tech_excell
 * Determine next phase to execute
 */
function getNextPhase(checkpoint) {
    const currentPhase = checkpoint.current_phase;
    const currentIndex = PHASES.indexOf(currentPhase);

    if (currentIndex === -1) {
        return { error: 'INVALID-PHASE', message: `Invalid current phase: ${currentPhase}` };
    }

    // Check if current phase is complete
    const currentPhaseData = checkpoint.phases[currentPhase];
    if (currentPhaseData.status !== 'complete') {
        // Current phase still running or failed
        return {
            phase: currentPhase,
            command: PHASE_COMMANDS[currentPhase],
            reason: 'current_incomplete',
            description: PHASE_DESCRIPTIONS[currentPhase]
        };
    }

    // Move to next phase
    const nextIndex = currentIndex + 1;
    if (nextIndex >= PHASES.length) {
        return {
            phase: 'D6',
            command: null,
            reason: 'pipeline_complete',
            description: PHASE_DESCRIPTIONS['D6']
        };
    }

    const nextPhase = PHASES[nextIndex];
    return {
        phase: nextPhase,
        command: PHASE_COMMANDS[nextPhase],
        reason: 'next_sequential',
        description: PHASE_DESCRIPTIONS[nextPhase]
    };
}

/**
 * @owner mais_tech_excell
 * Mark phase as started
 */
function startPhase(checkpoint, phase) {
    if (!checkpoint.phases[phase]) {
        return { error: 'INVALID-PHASE', message: `Invalid phase: ${phase}` };
    }

    checkpoint.phases[phase].status = 'running';
    checkpoint.phases[phase].started_at = new Date().toISOString();
    checkpoint.current_phase = phase;

    return checkpoint;
}

/**
 * @owner mais_tech_excell
 * Mark phase as complete
 */
function completePhase(checkpoint, phase, outputPath = null) {
    if (!checkpoint.phases[phase]) {
        return { error: 'INVALID-PHASE', message: `Invalid phase: ${phase}` };
    }

    checkpoint.phases[phase].status = 'complete';
    checkpoint.phases[phase].completed_at = new Date().toISOString();
    checkpoint.phases[phase].output_path = outputPath;

    // Update context based on phase
    if (phase === 'D1' && outputPath) {
        checkpoint.context.prd_path = outputPath;
    } else if (phase === 'D2' && outputPath) {
        checkpoint.context.plan_path = outputPath;
    }

    // Calculate next phase
    const next = getNextPhase(checkpoint);
    checkpoint.next_phase = next.phase;

    if (next.phase === 'D6') {
        checkpoint.status = 'complete';
    }

    return checkpoint;
}

/**
 * @owner mais_tech_excell
 * Mark phase as failed
 */
function failPhase(checkpoint, phase, error) {
    if (!checkpoint.phases[phase]) {
        return { error: 'INVALID-PHASE', message: `Invalid phase: ${phase}` };
    }

    checkpoint.phases[phase].status = 'failed';
    checkpoint.phases[phase].completed_at = new Date().toISOString();
    checkpoint.phases[phase].error = error;

    return checkpoint;
}

/**
 * @owner mais_tech_excell
 * Generate re-entry command
 */
function generateReentryCommand(checkpoint) {
    const next = getNextPhase(checkpoint);

    if (next.reason === 'pipeline_complete') {
        return {
            command: null,
            message: 'Pipeline is complete. No re-entry needed.',
            status: 'complete'
        };
    }

    let cmd = next.command || '/mais_dev_team';

    // Add context flags
    const flags = [];

    if (checkpoint.context.prd_path) {
        flags.push(`--prd="${checkpoint.context.prd_path}"`);
    }

    if (checkpoint.context.plan_path) {
        flags.push(`--plan="${checkpoint.context.plan_path}"`);
    }

    flags.push(`--resume=${checkpoint.pipeline_id}`);
    flags.push(`--phase=${next.phase}`);

    if (flags.length > 0) {
        cmd += ' ' + flags.join(' ');
    }

    return {
        command: cmd,
        phase: next.phase,
        description: next.description,
        status: checkpoint.status,
        pipeline_id: checkpoint.pipeline_id
    };
}

/**
 * @owner mais_tech_excell
 * Get checkpoint status summary
 */
function getStatus(checkpoint) {
    const summary = {
        pipeline_id: checkpoint.pipeline_id,
        status: checkpoint.status,
        current_phase: checkpoint.current_phase,
        next_phase: checkpoint.next_phase,
        iterations: checkpoint.iterations,
        max_iterations: checkpoint.max_iterations,
        created_at: checkpoint.created_at,
        updated_at: checkpoint.updated_at,
        phases: {}
    };

    for (const [phase, data] of Object.entries(checkpoint.phases)) {
        summary.phases[phase] = {
            status: data.status,
            duration: data.started_at && data.completed_at
                ? Math.round((new Date(data.completed_at) - new Date(data.started_at)) / 1000)
                : null
        };
    }

    return summary;
}

// Help text constant (extracted for reduction)
const HELP_TEXT = `
MAIS+ Phase Checkpoint Loop - F-010 Fix

Usage:
  node phase-checkpoint.js --init --pipeline-id <ID> [--scope <scope>]
  node phase-checkpoint.js --next --context <path|pipeline-id>
  node phase-checkpoint.js --checkpoint --context <path> --phase <D0-D6> [--output <path>]
  node phase-checkpoint.js --fail --context <path> --phase <D0-D6> --error <message>
  node phase-checkpoint.js --status --context <path|pipeline-id>
  node phase-checkpoint.js --generate-command --context <path|pipeline-id>

Commands:
  --init              Initialize new checkpoint
  --next              Get next phase to execute
  --checkpoint        Mark phase as complete
  --fail              Mark phase as failed
  --status            Get checkpoint status
  --generate-command  Generate re-entry command
  --sync              Sync phase to pipeline_context.json (F-010 fix)
  --get-current-phase  Get current phase from pipeline context (F-010 fix)

Options:
  --pipeline-id       Pipeline identifier (e.g., PIPE-2026-0223-XXXX)
  --project-id        Alias for --pipeline-id (backwards compatibility)
  --scope             Project scope (PoC|MVP|MVP+|Production|Enterprise)
  --context           Path to checkpoint.json or pipeline ID
  --phase             Phase to update (D0, D1, D2, D3, D4, D5, D5.5, D6)
  --output            Output path from phase execution
  --error             Error message for failed phase

Exit Codes:
  0 - Success
  1 - Error
`;

/**
 * @owner mais_tech_excell
 * Argument definitions for CLI parsing
 */
const ARG_DEFS = [
  { flag: '--init',             type: 'boolean', default: false },
  { flag: '--next',             type: 'boolean', default: false },
  { flag: '--checkpoint',       type: 'boolean', default: false },
  { flag: '--status',           type: 'boolean', default: false },
  { flag: '--generate-command', type: 'boolean', default: false },
  { flag: '--sync',             type: 'boolean', default: false },
  { flag: '--get-current-phase',type: 'boolean', default: false },
  { flag: '--fail',             type: 'boolean', default: false },
  { flag: '--help',             type: 'boolean', default: false, aliases: ['-h'] },
  { flag: '--pipeline-id',      type: 'string',  default: null,  aliases: ['--project-id'] },
  { flag: '--scope',            type: 'string',  default: 'MVP' },
  { flag: '--context',          type: 'string',  default: null },
  { flag: '--phase',            type: 'string',  default: null },
  { flag: '--output',           type: 'string',  default: null },
  { flag: '--error',            type: 'string',  default: null },
];

/**
 * @owner mais_tech_excell
 * Execute command dispatcher (extracted for CCN reduction)
 */
function executeCommand(command, opts) {
    const { pipelineId, scope, contextPath, phase, outputPath, error } = opts;
    let result = {};

    switch (command) {
        case 'init':
            if (!pipelineId) {
                result = { error: 'MISSING-PIPELINE-ID', message: '--pipeline-id is required for --init' };
            } else {
                const checkpoint = initCheckpoint(pipelineId, scope);
                const savedPath = saveCheckpoint(checkpoint);
                result = { success: true, checkpoint_path: savedPath, checkpoint };
            }
            break;

        case 'next':
            if (!contextPath) {
                result = { error: 'MISSING-CONTEXT', message: '--context is required for --next' };
            } else {
                const checkpoint = loadCheckpoint(contextPath);
                if (checkpoint.error) {
                    result = checkpoint;
                } else {
                    result = { success: true, ...getNextPhase(checkpoint) };
                }
            }
            break;

        case 'checkpoint':
            if (!contextPath || !phase) {
                result = { error: 'MISSING-ARGS', message: '--context and --phase are required for --checkpoint' };
            } else {
                const checkpoint = loadCheckpoint(contextPath);
                if (checkpoint.error) {
                    result = checkpoint;
                } else {
                    const updated = completePhase(checkpoint, phase, outputPath);
                    const savedPath = saveCheckpoint(updated);
                    result = { success: true, checkpoint_path: savedPath, phase, status: 'complete' };
                }
            }
            break;

        case 'fail':
            if (!contextPath || !phase || !error) {
                result = { error: 'MISSING-ARGS', message: '--context, --phase, and --error are required for --fail' };
            } else {
                const checkpoint = loadCheckpoint(contextPath);
                if (checkpoint.error) {
                    result = checkpoint;
                } else {
                    const updated = failPhase(checkpoint, phase, error);
                    const savedPath = saveCheckpoint(updated);
                    result = { success: true, checkpoint_path: savedPath, phase, status: 'failed', error };
                }
            }
            break;

        case 'status':
            if (!contextPath) {
                result = { error: 'MISSING-CONTEXT', message: '--context is required for --status' };
            } else {
                const checkpoint = loadCheckpoint(contextPath);
                if (checkpoint.error) {
                    result = checkpoint;
                } else {
                    result = { success: true, ...getStatus(checkpoint) };
                }
            }
            break;

        case 'generate-command':
            if (!contextPath) {
                result = { error: 'MISSING-CONTEXT', message: '--context is required for --generate-command' };
            } else {
                const checkpoint = loadCheckpoint(contextPath);
                if (checkpoint.error) {
                    result = checkpoint;
                } else {
                    result = { success: true, ...generateReentryCommand(checkpoint) };
                }
            }
            break;

        case 'sync':
            result = handleSyncCommand(process.argv.slice(2));
            break;

        case 'get-current-phase':
            result = handleGetCurrentPhase(process.argv.slice(2));
            break;
    }

    return result;
}

/**
 * @owner mais_tech_excell
 * CLI entry point
 */
function main() {
    const args = process.argv.slice(2);
    const parsed = parseCliArgs(ARG_DEFS, args);

    const command = (() => {
        const FLAGS = ['init', 'next', 'checkpoint', 'status', 'generate-command', 'sync', 'get-current-phase', 'fail', 'help'];
        return FLAGS.find(f => parsed[f]) || null;
    })();

    if (command === 'help' || !command) {
        console.log(HELP_TEXT);
        process.exit(0);
    }

    const result = executeCommand(command, {
        pipelineId: parsed['pipeline-id'],
        scope: parsed['scope'],
        contextPath: parsed['context'],
        phase: parsed['phase'],
        outputPath: parsed['output'],
        error: parsed['error']
    });

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
}

// Run CLI if executed directly
if (require.main === module) {
    main();
}

// ============================================================
// F-010 INTEGRATION: Pipeline Context Sync Functions
// These functions bridge phase-checkpoint with pipeline_context.json
// ============================================================

/**
 * @owner mais_tech_excell
 * Phase to step mapping constant
 */
const PHASE_TO_STEP_MAP = {
    'D0': null,    'D1': 'prd',     'D2': 'plan',
    'D3': 'exec',  'D4': 'analyst', 'D5': 'fixer',
    'D5.5': 'verify', 'D6': null
};

/**
 * @owner mais_tech_excell
 * Phase to state mapping constant
 */
const PHASE_TO_STATE_MAP = {
    'D1': 'PRD_COMPLETE',      'D2': 'PLAN_COMPLETE',
    'D3': 'EXEC_COMPLETE',     'D4': 'ANALYST_COMPLETE',
    'D5': 'FIXER_COMPLETE',    'D5.5': 'VERIFY_COMPLETE',
    'D6': 'PIPELINE_COMPLETE'
};

/**
 * @owner mais_tech_excell
 * Apply artifact updates based on phase (extracted for CCN reduction)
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
 * @owner mais_tech_excell
 * Get phase state (extracted for CCN reduction)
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
 * @owner mais_tech_excell
 * Sync phase completion to pipeline_context.json (F-010 fix)
 * Updates both checkpoint.json and pipeline_context.json atomically
 * @param {string} pipelineId - Pipeline identifier
 * @param {string} phase - Phase that completed (D0-D6)
 * @param {Object} options - Additional options
 */
function syncPhaseToPipelineContext(pipelineId, phase, options = {}) {
    const { outputPath, error, context } = options;

    // Load pipeline context
    const contextPath = getPipelineContextPath(pipelineId);
    const pipelineContext = loadPipelineContext(contextPath);

    if (pipelineContext.error) {
        return pipelineContext;
    }

    const now = new Date().toISOString();
    const step = PHASE_TO_STEP_MAP[phase];

    // Update step status
    if (step && pipelineContext.steps && pipelineContext.steps[step]) {
        pipelineContext.steps[step].status = error ? 'failed' : 'complete';
        if (error) {
            pipelineContext.steps[step].error = error;
        }
        pipelineContext.steps[step].completed_at = now;
        if (outputPath) {
            pipelineContext.steps[step].output_path = outputPath;
        }
    }

    // Update artifacts
    applyArtifactUpdate(pipelineContext, phase, outputPath);

    // Update state
    const { step_state, status } = getPhaseState(phase, error, step);
    pipelineContext.state.current_step = step_state;
    pipelineContext.state.current_status = status;

    // Count completed steps
    const completedCount = Object.values(pipelineContext.steps || {})
        .filter(s => s.status === 'complete').length;
    pipelineContext.state.completed_steps = completedCount;

    // Update metadata
    if (pipelineContext.metadata) {
        pipelineContext.metadata.updated = now;
    }

    // Add history entry
    if (!pipelineContext.history) pipelineContext.history = [];
    pipelineContext.history.push({
        timestamp: now,
        event: error ? 'failed' : 'completed',
        step: step,
        phase: phase,
        message: error || `Phase ${phase} completed`
    });

    // Limit history to 100 entries
    if (pipelineContext.history.length > 100) {
        pipelineContext.history = pipelineContext.history.slice(-100);
    }

    // Update context if provided
    if (context) {
        pipelineContext.context = { ...pipelineContext.context, ...context };
    }

    // Save pipeline context
    savePipelineContext(contextPath, pipelineContext);

    // Also update checkpoint.json for compatibility
    const checkpoint = loadCheckpoint(pipelineId);
    if (!checkpoint.error) {
        if (error) {
            failPhase(checkpoint, phase, error);
        } else {
            completePhase(checkpoint, phase, outputPath);
        }
        saveCheckpoint(checkpoint);
    }

    return {
        success: true,
        phase: phase,
        step: step,
        state: pipelineContext.state.current_step,
        completed_steps: completedCount,
        updated_at: now
    };
}

/**
 * @owner mais_tech_excell
 * Get pipeline context path
 */
function getPipelineContextPath(pipelineId) {
    return path.join(
        PROJECT_ROOT,
        '.claude',
        'Framework',
        'commands',
        'mais_dev_team',
        pipelineId,
        'pipeline_context.json'
    );
}

/**
 * @owner mais_tech_excell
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
 * @owner mais_tech_excell
 * Save pipeline context to file (atomic write)
 */
function savePipelineContext(contextPath, context) {
    const fullPath = path.isAbsolute(contextPath)
        ? contextPath
        : path.join(PROJECT_ROOT, contextPath);

    ensureDir(path.dirname(fullPath));

    // Atomic write: temp file + rename
    const tempPath = fullPath + '.tmp';
    fs.writeFileSync(tempPath, JSON.stringify(context, null, 2));
    fs.renameSync(tempPath, fullPath);

    return fullPath;
}

/**
 * @owner mais_tech_excell
 * Get current phase from pipeline context (F-010 fix)
 * Determines current phase based on pipeline state
 */
function getCurrentPhaseFromContext(pipelineId) {
    const contextPath = getPipelineContextPath(pipelineId);
    const context = loadPipelineContext(contextPath);

    if (context.error) {
        return context;
    }

    const currentStep = context.state?.current_step || 'IDLE';

    // Map state to phase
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

    // Determine next phase
    let nextPhase = null;
    const phaseIndex = PHASES.indexOf(phase);
    if (phaseIndex >= 0 && phaseIndex < PHASES.length - 1) {
        nextPhase = PHASES[phaseIndex + 1];
    }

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
 * @owner mais_tech_excell
 * CLI command for sync (F-010 fix)
 */
function handleSyncCommand(args) {
    let pipelineId = null;
    let phase = null;
    let outputPath = null;
    let error = null;

    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--pipeline-id':
            case '--project-id':
                pipelineId = args[++i];
                break;
            case '--phase':
                phase = args[++i];
                break;
            case '--output':
                outputPath = args[++i];
                break;
            case '--error':
                error = args[++i];
                break;
        }
    }

    if (!pipelineId || !phase) {
        return { error: 'MISSING-ARGS', message: '--pipeline-id and --phase are required for --sync' };
    }

    return syncPhaseToPipelineContext(pipelineId, phase, { outputPath, error });
}

/**
 * @owner mais_tech_excell
 * CLI command for get-current-phase (F-010 fix)
 */
function handleGetCurrentPhase(args) {
    let pipelineId = null;

    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--pipeline-id':
            case '--project-id':
                pipelineId = args[++i];
                break;
        }
    }

    if (!pipelineId) {
        return { error: 'MISSING-PIPELINE-ID', message: '--pipeline-id is required for --get-current-phase' };
    }

    return getCurrentPhaseFromContext(pipelineId);
}

// Export for programmatic use
module.exports = {
    initCheckpoint,
    loadCheckpoint,
    saveCheckpoint,
    getNextPhase,
    startPhase,
    completePhase,
    failPhase,
    generateReentryCommand,
    getStatus,
    PHASES,
    PHASE_COMMANDS,
    PHASE_DESCRIPTIONS,
    // F-010 Integration functions
    syncPhaseToPipelineContext,
    getCurrentPhaseFromContext,
    getPipelineContextPath,
    loadPipelineContext,
    savePipelineContext
};
