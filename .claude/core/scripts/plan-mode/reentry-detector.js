/**
 * @owner mais_tech_one
 * MAIS+ Plan Mode Re-Entry Detector
 * Detects if plan mode is being re-entered and determines resume point
 *
 * @version 2.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const PLAN_MODE_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'commands', 'mais_plan_mode');

// Phase order for re-entry detection
const PHASE_ORDER = ['understanding', 'design', 'review', 'final_plan', 'exit_plan_mode', 'implement', 'done'];

/**
 * @owner mais_tech_one
 * Detect re-entry state
 */
function detectReentry(planId) {
    const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');

    if (!fs.existsSync(statePath)) {
        return { reentry: false, reason: 'new_session' };
    }

    const state = readJson(statePath);

    // Phase completion check
    if (state.phase === 'done' || state.phase === 'cancelled') {
        return {
            reentry: true,
            type: 'completed',
            message: 'Plan already completed. Use /mais_executor to re-execute.'
        };
    }

    if (state.phase === 'implement') {
        return {
            reentry: true,
            type: 'in_execution',
            resume_from: 'P6',
            current_phase: state.phase,
            message: 'Plan was approved for implementation. Resume execution?'
        };
    }

    if (state.phase === 'exit_plan_mode') {
        return {
            reentry: true,
            type: 'awaiting_approval',
            resume_from: 'P5',
            current_phase: state.phase,
            message: 'Plan awaiting approval. Display survey?'
        };
    }

    const nextPhase = PHASE_ORDER[PHASE_ORDER.indexOf(state.phase) + 1] || state.phase;

    return {
        reentry: true,
        type: 'in_progress',
        resume_from: state.phase,
        next_phase: nextPhase,
        message: `Resuming from phase: ${state.phase}`
    };
}

/**
 * @owner mais_tech_one
 * Skip to specific phase
 */
function skipToPhase(planId, targetPhase) {
    const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');
    const state = readJson(statePath);

    const targetIndex = PHASE_ORDER.indexOf(targetPhase);
    if (targetIndex === -1) {
        return { success: false, error: 'INVALID_PHASE' };
    }

    for (let i = 0; i < targetIndex; i++) {
        const phase = PHASE_ORDER[i];
        state[phase + '_complete'] = true;
        state[phase + '_skipped'] = true;
    }

    state.phase = targetPhase;
    state.reentry_count = (state.reentry_count || 0) + 1;
    state.last_reentry = new Date().toISOString();

    writeJson(statePath, state);

    return { success: true, phase: targetPhase };
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let planId = null;
    let command = null;
    let targetPhase = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--plan-id') planId = args[++i];
        else if (args[i] === '--skip-to') { command = 'skip'; targetPhase = args[++i]; }
    }

    if (!planId) {
        console.error('Error: --plan-id is required');
        process.exit(1);
    }

    let result;
    if (command === 'skip') {
        result = skipToPhase(planId, targetPhase);
    } else {
        result = detectReentry(planId);
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.reentry === false ? 0 : (result.type === 'completed' ? 1 : 0));
}

if (require.main === module) {
    main();
}

module.exports = { detectReentry, skipToPhase };
