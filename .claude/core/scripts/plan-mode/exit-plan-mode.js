/**
 * @owner mais_tech_one
 * MAIS+ Exit Plan Mode
 * Formal exit handler for plan mode with approval workflow
 *
 * @version 2.2.0 - Added auto-approve option (GC-4)
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const { decideAutonomy, isAutonomyDisabled, executeAutoDraft, getAutonomyStats } = require('./autonomy-engine');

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
 * Display approval survey with confidence badge (G-6) and optimization info (MR-2)
 * GC-4: Added auto-approve option display
 */
function displaySurvey(planId, autoApprove = false) {
    const state = loadState(planId);
    const confidence = state.confidence || { score: 50, level: 'medium' };
    const optimization = state.optimization || { applied: false };

    // Build confidence badge
    const levelColors = { high: 'green', medium: 'yellow', low: 'red' };
    const levelEmoji = { high: '[HIGH]', medium: '[MED]', low: '[LOW]' };
    const color = levelColors[confidence.level] || 'yellow';
    const badge = `${levelEmoji[confidence.level]} ${confidence.score}/100`;

    // GC-4: Check autonomy status and make auto decision
    const autonomyDisabled = isAutonomyDisabled();
    const autonomyDecision = decideAutonomy(confidence.score, state.risk_score || 30, { plan_id: planId });

    const display = [
        '========================================',
        'PLAN READY - USER APPROVAL REQUIRED',
        '========================================',
        `Plan ID: ${planId}`,
        `Phases: ${state.intent_sequence?.length || 0} | Mode: ${state.execution_mode || 'sequential'}`,
        `Confidence: ${badge} (${confidence.level})`,
        `Optimization Applied: ${optimization.applied ? 'YES' : 'NO'}`,
        `Estimated Savings: ${optimization.estimated_savings || 0}%`,
        `Autonomy Mode: ${autonomyDecision.mode.toUpperCase()}`,
        `Plan File: .claude/Framework/commands/mais_plan_mode/${planId}/full_plan.md`,
        '',
        'SELECT OPTION:',
        '[7] APPROVE & IMPLEMENT NOW -> Execute all phases',
        '[8] APPROVE WITH CUSTOM AGENTS -> Select agents per phase',
        '[9] MODIFY PLAN -> Return to Phase 2 (Design)',
        '[0] CANCEL -> Save plan for later execution',
        '========================================'
    ];

    // GC-4: Add auto-approve option if applicable
    if (autonomyDecision.mode === 'auto_draft' && !autonomyDisabled) {
        display.push('[A] AUTO-APPROVE (Draft) -> Queue for batch review');
        display.push(`    Reason: ${autonomyDecision.decision_reasoning}`);
        display.push('========================================');
    } else if (autonomyDecision.mode === 'auto_execute' && !autonomyDisabled) {
        display.push('[A] AUTO-APPROVE (Execute) -> Skip review, execute now');
        display.push(`    Reason: ${autonomyDecision.decision_reasoning}`);
        display.push('========================================');
    }

    // Add suggestions if low confidence
    if (confidence.score < 70 && confidence.suggestions && confidence.suggestions.length > 0) {
        display.push('');
        display.push('CONFIDENCE SUGGESTIONS:');
        confidence.suggestions.forEach((s, i) => {
            display.push(`  ${i + 1}. ${s}`);
        });
        display.push('========================================');
    }

    // Add optimization details if available
    if (optimization.applied && optimization.parallel_groups) {
        display.push('');
        display.push('OPTIMIZATION DETAILS:');
        display.push(`  Original: [${(optimization.original_sequence || []).join(', ')}]`);
        display.push(`  Optimized: [${(optimization.optimized_sequence || []).join(', ')}]`);
        optimization.parallel_groups.forEach((group, idx) => {
            const mode = group.length > 1 ? 'PARALLEL' : 'SEQUENTIAL';
            display.push(`  Group ${idx + 1}: [${group.join(', ')}] (${mode})`);
        });
        display.push('========================================');
    }

    // GC-4: Handle auto-approve
    if (autoApprove && !autonomyDisabled) {
        if (autonomyDecision.mode === 'auto_draft') {
            const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');
            const queueResult = executeAutoDraft(planId, statePath);
            return {
                plan_mode_id: planId,
                phase: 'auto_draft',
                survey_options: ['A', '7', '8', '9', '0'],
                status: 'queued_for_batch_review',
                autonomy_decision: autonomyDecision,
                queue_result: queueResult,
                confidence: {
                    score: confidence.score,
                    level: confidence.level,
                    badge
                },
                optimization: {
                    applied: optimization.applied,
                    estimated_savings: optimization.estimated_savings || 0
                },
                display: ['Auto-approved and queued for batch review']
            };
        } else if (autonomyDecision.mode === 'auto_execute') {
            // Auto-execute: proceed directly to implementation
            state.survey_response = '7'; // Same as APPROVE & IMPLEMENT NOW
            state.auto_approved = true;
            state.phase = 'implement';
            state.approved_at = new Date().toISOString();
            saveState(planId, state);

            return {
                plan_mode_id: planId,
                phase: 'implement',
                survey_options: ['A', '7', '8', '9', '0'],
                status: 'auto_approved',
                autonomy_decision: autonomyDecision,
                confidence: {
                    score: confidence.score,
                    level: confidence.level,
                    badge
                },
                optimization: {
                    applied: optimization.applied,
                    estimated_savings: optimization.estimated_savings || 0
                },
                display: ['Auto-approved for immediate execution']
            };
        }
    }

    return {
        plan_mode_id: planId,
        phase: 'exit_plan_mode',
        survey_options: ['7', '8', '9', '0', ...(autonomyDecision.mode !== 'manual' ? ['A'] : [])],
        status: 'waiting_approval',
        autonomy_decision: autonomyDecision,
        confidence: {
            score: confidence.score,
            level: confidence.level,
            badge
        },
        optimization: {
            applied: optimization.applied,
            estimated_savings: optimization.estimated_savings || 0
        },
        display
    };
}

/**
 * @owner mais_tech_one
 * Record user approval choice
 * GC-4: Added 'A' option for auto-approve
 */
function recordApproval(planId, option) {
    const state = loadState(planId);

    // GC-4: Handle auto-approve option
    if (option === 'A') {
        return handleAutoApprove(planId);
    }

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

/**
 * @owner mais_tech_one
 * Handle auto-approve option (GC-4)
 */
function handleAutoApprove(planId) {
    const state = loadState(planId);
    const confidence = state.confidence || { score: 50 };
    const autonomyDecision = decideAutonomy(confidence.score, state.risk_score || 30, { plan_id: planId });

    if (isAutonomyDisabled()) {
        return {
            success: false,
            error: 'AUTONOMY_DISABLED',
            message: 'Auto-approve is disabled. Use manual options [7/8/9/0].'
        };
    }

    if (autonomyDecision.mode === 'auto_draft') {
        const statePath = path.join(PLAN_MODE_DIR, planId, 'state.json');
        const queueResult = executeAutoDraft(planId, statePath);

        state.survey_response = 'A';
        state.auto_approved = true;
        state.autonomy_mode = 'auto_draft';
        state.phase = 'queued';
        state.approved_at = new Date().toISOString();
        saveState(planId, state);

        return {
            success: true,
            plan_mode_id: planId,
            action: 'auto_approve_draft',
            autonomy_decision: autonomyDecision,
            queue_result: queueResult,
            next_phase: 'batch_review'
        };
    }

    if (autonomyDecision.mode === 'auto_execute') {
        state.survey_response = 'A';
        state.auto_approved = true;
        state.autonomy_mode = 'auto_execute';
        state.phase = 'implement';
        state.approved_at = new Date().toISOString();
        saveState(planId, state);

        return {
            success: true,
            plan_mode_id: planId,
            action: 'auto_approve_execute',
            autonomy_decision: autonomyDecision,
            next_phase: 'implement'
        };
    }

    return {
        success: false,
        error: 'AUTO_APPROVE_NOT_ELIGIBLE',
        message: 'Plan does not meet auto-approve criteria.',
        autonomy_decision: autonomyDecision
    };
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let planId = null;
    let command = null;
    let option = null;
    let autoApprove = false;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--plan-id') planId = args[++i];
        else if (args[i] === '--survey') command = 'survey';
        else if (args[i] === '--approve') { command = 'approve'; option = args[++i]; }
        else if (args[i] === '--status') command = 'status';
        else if (args[i] === '--auto-approve') { command = 'survey'; autoApprove = true; }
        else if (args[i] === '--autonomy-stats') command = 'autonomy-stats';
    }

    if (!planId && command !== 'autonomy-stats') {
        console.error('Error: --plan-id is required');
        process.exit(1);
    }

    let result;
    switch (command) {
        case 'survey':
            result = displaySurvey(planId, autoApprove);
            break;
        case 'approve':
            result = recordApproval(planId, option);
            break;
        case 'status':
            result = loadState(planId);
            break;
        case 'autonomy-stats':
            result = getAutonomyStats();
            break;
        default:
            result = { error: 'Unknown command. Use --survey, --approve, --status, or --autonomy-stats' };
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success !== false ? 0 : 1);
}

if (require.main === module) {
    main();
}

module.exports = { displaySurvey, recordApproval, loadState, handleAutoApprove };
