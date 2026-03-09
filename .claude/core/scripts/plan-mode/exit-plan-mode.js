/**
 * @owner mais_tech_one
 * MAIS+ Exit Plan Mode
 * Formal exit handler for plan mode with approval workflow
 *
 * @version 2.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const PLAN_MODE_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'commands', 'mais_plan_mode');

/**
 * @owner mais_tech_one
 * Load plan mode state
 */
function loadState(planId) {
    const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');
    return readJson(statePath);
}

/**
 * @owner mais_tech_one
 * Save plan mode state
 */
function saveState(planId, state) {
    const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');
    writeJson(statePath, state);
}

/**
 * @owner mais_tech_one
 * Display approval survey with confidence badge (G-6)
 */
function displaySurvey(planId) {
    const state = loadState(planId);
    const confidence = state.confidence || { score: 50, level: 'medium' };

    // Build confidence badge
    const levelColors = { high: 'green', medium: 'yellow', low: 'red' };
    const levelEmoji = { high: '[HIGH]', medium: '[MED]', low: '[LOW]' };
    const color = levelColors[confidence.level] || 'yellow';
    const badge = `${levelEmoji[confidence.level]} ${confidence.score}/100`;

    const display = [
        '========================================',
        'PLAN READY - USER APPROVAL REQUIRED',
        '========================================',
        `Plan ID: ${planId}`,
        `Phases: ${state.intent_sequence?.length || 0} | Mode: ${state.execution_mode || 'sequential'}`,
        `Confidence: ${badge} (${confidence.level})`,
        `Plan File: .claude/Framework/commands/mais_plan_mode/${planId}/full_plan.md`,
        '',
        'SELECT OPTION:',
        '[7] APPROVE & IMPLEMENT NOW -> Execute all phases',
        '[8] APPROVE WITH CUSTOM AGENTS -> Select agents per phase',
        '[9] MODIFY PLAN -> Return to Phase 2 (Design)',
        '[0] CANCEL -> Save plan for later execution',
        '========================================'
    ];

    // Add suggestions if low confidence
    if (confidence.score < 70 && confidence.suggestions && confidence.suggestions.length > 0) {
        display.push('');
        display.push('CONFIDENCE SUGGESTIONS:');
        confidence.suggestions.forEach((s, i) => {
            display.push(`  ${i + 1}. ${s}`);
        });
        display.push('========================================');
    }

    return {
        plan_mode_id: planId,
        phase: 'exit_plan_mode',
        survey_options: ['7', '8', '9', '0'],
        status: 'waiting_approval',
        confidence: {
            score: confidence.score,
            level: confidence.level,
            badge
        },
        display
    };
}

/**
 * @owner mais_tech_one
 * Record user approval choice
 */
function recordApproval(planId, option) {
    const state = loadState(planId);

    if (!['7', '8', '9', '0'].includes(option)) {
        return { success: false, error: 'INVALID_OPTION' };
    }

    state.survey_response = option;
    state.phase = 'implement';
    state.approved_at = new Date().toISOString();

    saveState(planId, state);

    const actions = {
        '7': 'approve_implement',
        '8': 'approve_custom_agents',
        '9': 'modify_plan',
        '0': 'cancel'
    };

    return {
        success: true,
        plan_mode_id: planId,
        action: actions[option],
        next_phase: option === '9' ? 'design' : (option === '0' ? 'done' : 'implement')
    };
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let planId = null;
    let command = null;
    let option = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--plan-id') planId = args[++i];
        else if (args[i] === '--survey') command = 'survey';
        else if (args[i] === '--approve') { command = 'approve'; option = args[++i]; }
        else if (args[i] === '--status') command = 'status';
    }

    if (!planId) {
        console.error('Error: --plan-id is required');
        process.exit(1);
    }

    let result;
    switch (command) {
        case 'survey':
            result = displaySurvey(planId);
            break;
        case 'approve':
            result = recordApproval(planId, option);
            break;
        case 'status':
            result = loadState(planId);
            break;
        default:
            result = { error: 'Unknown command. Use --survey, --approve, or --status' };
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success !== false ? 0 : 1);
}

if (require.main === module) {
    main();
}

module.exports = { displaySurvey, recordApproval, loadState };
