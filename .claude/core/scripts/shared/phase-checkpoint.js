/**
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

const PROJECT_ROOT = process.cwd();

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

/**
 * CLI entry point
 */
function main() {
    const args = process.argv.slice(2);

    let command = null;
    let pipelineId = null;
    let scope = 'MVP';
    let contextPath = null;
    let phase = null;
    let outputPath = null;
    let error = null;

    for (let i = 0; i < args.length; i++) {
        switch (args[i]) {
            case '--init':
                command = 'init';
                break;
            case '--next':
                command = 'next';
                break;
            case '--checkpoint':
                command = 'checkpoint';
                break;
            case '--status':
                command = 'status';
                break;
            case '--generate-command':
                command = 'generate-command';
                break;
            case '--pipeline-id':
                pipelineId = args[++i];
                break;
            case '--scope':
                scope = args[++i];
                break;
            case '--context':
                contextPath = args[++i];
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
            case '--help':
            case '-h':
                command = 'help';
                break;
        }
    }

    if (command === 'help' || !command) {
        console.log(`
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

Options:
  --pipeline-id       Pipeline identifier (e.g., PIPE-2026-0223-XXXX)
  --scope             Project scope (PoC|MVP|MVP+|Production|Enterprise)
  --context           Path to checkpoint.json or pipeline ID
  --phase             Phase to update (D0, D1, D2, D3, D4, D5, D5.5, D6)
  --output            Output path from phase execution
  --error             Error message for failed phase

Exit Codes:
  0 - Success
  1 - Error
`);
        process.exit(0);
    }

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
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
}

// Run CLI if executed directly
if (require.main === module) {
    main();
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
    PHASE_DESCRIPTIONS
};
