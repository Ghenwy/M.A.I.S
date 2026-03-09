/**
 * @owner mais_tech_one
 * MAIS+ Autonomy Engine - GC-4 Autonomous Plan Synthesis
 *
 * Enables auto-execution for low-risk plans (90%+ confidence).
 * Phase 1: Auto-draft mode only.
 *
 * Decision rules:
 * - confidence >= 90 AND risk <= 20 -> auto_execute
 * - confidence >= 80 AND risk <= 30 -> auto_draft
 * - else -> manual
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson, writeJson, fileExists, ensureDir } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const { assessRisk, getRiskLevel } = require('./risk-assessor');

const PLAN_MODE_DIR = getProjectRoot() + '/.claude/Framework/commands/mais_plan_mode';
const AUTONOMY_DISABLED_FILE = PLAN_MODE_DIR + '/AUTONOMY_DISABLED';
const AUTONOMY_STATS_FILE = PLAN_MODE_DIR + '/autonomy_stats.json';
const AUTO_DRAFT_QUEUE = PLAN_MODE_DIR + '/auto_draft_queue.json';

// Autonomy thresholds
const THRESHOLDS = {
    auto_execute: { min_confidence: 90, max_risk: 20 },
    auto_draft: { min_confidence: 80, max_risk: 30 }
};

/**
 * @owner mais_tech_one
 * Main autonomy decision function
 *
 * @param {number} confidence - Confidence score (0-100)
 * @param {number} riskScore - Risk score (0-100)
 * @param {object} context - Additional context (plan_id, etc.)
 * @returns {object} AutonomyDecision
 */
function decideAutonomy(confidence, riskScore, context = {}) {
    const planId = context.plan_id || 'unknown';

    // Check kill switch
    if (isAutonomyDisabled()) {
        return buildDecision({
            plan_id: planId,
            mode: 'manual',
            confidence,
            risk_score: riskScore,
            risk_factors: ['Autonomy disabled by kill switch'],
            decision_reasoning: 'AUTONOMY_DISABLED file exists - forcing manual mode',
            can_override: false
        });
    }

    const riskFactors = [];
    let reasoning = [];
    let mode = 'manual';
    let canOverride = true;

    // Evaluate auto-execute conditions
    if (confidence >= THRESHOLDS.auto_execute.min_confidence &&
        riskScore <= THRESHOLDS.auto_execute.max_risk) {
        mode = 'auto_execute';
        reasoning.push(`Confidence ${confidence} >= 90 and risk ${riskScore} <= 20`);
        reasoning.push('Plan qualifies for automatic execution');
        canOverride = false; // Auto-execute doesn't need user override
    }
    // Evaluate auto-draft conditions
    else if (confidence >= THRESHOLDS.auto_draft.min_confidence &&
             riskScore <= THRESHOLDS.auto_draft.max_risk) {
        mode = 'auto_draft';
        reasoning.push(`Confidence ${confidence} >= 80 and risk ${riskScore} <= 30`);
        reasoning.push('Plan qualifies for auto-draft (batch review)');
        canOverride = true;
    }
    // Fall back to manual
    else {
        reasoning.push(`Confidence ${confidence} < 80 or risk ${riskScore} > 30`);
        reasoning.push('Manual review required');

        if (confidence < 80) {
            riskFactors.push(`Low confidence: ${confidence}`);
        }
        if (riskScore > 30) {
            riskFactors.push(`Elevated risk: ${riskScore}`);
        }
    }

    // Build decision object
    return buildDecision({
        plan_id: planId,
        mode,
        confidence,
        risk_score: riskScore,
        risk_factors: riskFactors,
        decision_reasoning: reasoning.join('. '),
        can_override: canOverride,
        thresholds: THRESHOLDS,
        decided_at: new Date().toISOString()
    });
}

/**
 * @owner mais_tech_one
 * Build decision object with standard structure
 */
function buildDecision(partial) {
    return {
        plan_id: partial.plan_id,
        mode: partial.mode,
        confidence: partial.confidence,
        risk_score: partial.risk_score,
        risk_level: getRiskLevel(partial.risk_score),
        risk_factors: partial.risk_factors || [],
        decision_reasoning: partial.decision_reasoning,
        can_override: partial.can_override !== false,
        thresholds: partial.thresholds || THRESHOLDS,
        decided_at: partial.decided_at || new Date().toISOString()
    };
}

/**
 * @owner mais_tech_one
 * Check if autonomy is disabled via kill switch
 */
function isAutonomyDisabled() {
    return fileExists(AUTONOMY_DISABLED_FILE);
}

/**
 * @owner mais_tech_one
 * Enable autonomy (remove kill switch)
 */
function enableAutonomy() {
    if (fileExists(AUTONOMY_DISABLED_FILE)) {
        fs.unlinkSync(AUTONOMY_DISABLED_FILE);
        return { success: true, message: 'Autonomy enabled' };
    }
    return { success: true, message: 'Autonomy already enabled' };
}

/**
 * @owner mais_tech_one
 * Disable autonomy (create kill switch)
 */
function disableAutonomy(reason = 'Manual disable') {
    ensureDir(path.dirname(AUTONOMY_DISABLED_FILE));
    fs.writeFileSync(AUTONOMY_DISABLED_FILE, JSON.stringify({
        disabled_at: new Date().toISOString(),
        reason
    }, null, 2));
    return { success: true, message: 'Autonomy disabled - all plans will require manual review' };
}

/**
 * @owner mais_tech_one
 * Queue plan for auto-draft batch review
 */
function executeAutoDraft(planId, statePath) {
    // Load current queue
    const queue = readJson(AUTO_DRAFT_QUEUE, { pending: [], processed: [] });

    // Add to pending
    const entry = {
        plan_id: planId,
        state_path: statePath,
        queued_at: new Date().toISOString(),
        status: 'pending'
    };

    queue.pending.push(entry);
    writeJson(AUTO_DRAFT_QUEUE, queue);

    // Update stats
    updateStats('auto_drafted');

    return {
        success: true,
        plan_id: planId,
        queued: true,
        queue_position: queue.pending.length,
        message: `Plan ${planId} queued for batch review`
    };
}

/**
 * @owner mais_tech_one
 * Get autonomy statistics
 */
function getAutonomyStats() {
    const stats = readJson(AUTONOMY_STATS_FILE, {
        auto_executed: 0,
        auto_drafted: 0,
        manual_review: 0,
        auto_success_count: 0,
        auto_failure_count: 0,
        rollback_count: 0,
        last_updated: null
    });

    // Calculate success rate
    const total = stats.auto_success_count + stats.auto_failure_count;
    stats.auto_success_rate = total > 0
        ? Math.round((stats.auto_success_count / total) * 100)
        : 0;
    stats.last_updated = stats.last_updated || new Date().toISOString();

    return stats;
}

/**
 * @owner mais_tech_one
 * Update autonomy statistics
 */
function updateStats(type) {
    const stats = getAutonomyStats();

    switch (type) {
        case 'auto_executed':
            stats.auto_executed++;
            break;
        case 'auto_drafted':
            stats.auto_drafted++;
            break;
        case 'manual_review':
            stats.manual_review++;
            break;
        case 'auto_success':
            stats.auto_success_count++;
            break;
        case 'auto_failure':
            stats.auto_failure_count++;
            break;
        case 'rollback':
            stats.rollback_count++;
            break;
    }

    stats.last_updated = new Date().toISOString();
    writeJson(AUTONOMY_STATS_FILE, stats);

    return stats;
}

/**
 * @owner mais_tech_one
 * Record auto-execution result
 */
function recordAutoResult(planId, success, rollback = false) {
    if (success) {
        updateStats('auto_success');
    } else {
        updateStats('auto_failure');
        if (rollback) {
            updateStats('rollback');
        }
    }

    return {
        plan_id: planId,
        success,
        rollback,
        recorded_at: new Date().toISOString()
    };
}

/**
 * @owner mais_tech_one
 * Process state and return full autonomy decision
 */
function processStateForAutonomy(statePath) {
    const state = readJson(statePath, {});

    // Get confidence from state
    const confidence = state.confidence?.score || 50;

    // Assess risk
    const riskAssessment = assessRisk(
        state.intent_sequence || [],
        state.deliverables || [],
        {
            domains: state.domains,
            request: state.request,
            primary_intent: state.primary_intent
        }
    );

    // Make autonomy decision
    const decision = decideAutonomy(confidence, riskAssessment.score, {
        plan_id: state.plan_mode_id
    });

    return {
        decision,
        risk_assessment: riskAssessment,
        state_summary: {
            plan_id: state.plan_mode_id,
            phase: state.phase,
            intent_count: state.intent_sequence?.length || 0,
            domains: state.domains
        }
    };
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let statePath = null;
    let planId = null;
    let command = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--state') statePath = args[++i];
        else if (args[i] === '--plan-id') planId = args[++i];
        else if (args[i] === '--test') command = 'test';
        else if (args[i] === '--decide') command = 'decide';
        else if (args[i] === '--stats') command = 'stats';
        else if (args[i] === '--enable') command = 'enable';
        else if (args[i] === '--disable') command = 'disable';
        else if (args[i] === '--auto-draft') command = 'auto-draft';
    }

    switch (command) {
        case 'test':
            // Test mode with sample data
            const testResult = decideAutonomy(85, 25, { plan_id: 'test-plan' });
            console.log(JSON.stringify(testResult, null, 2));
            break;

        case 'decide':
            if (!statePath) {
                console.error('Error: --state is required for --decide');
                process.exit(1);
            }
            const fullResult = processStateForAutonomy(statePath);
            console.log(JSON.stringify(fullResult, null, 2));
            break;

        case 'stats':
            console.log(JSON.stringify(getAutonomyStats(), null, 2));
            break;

        case 'enable':
            console.log(JSON.stringify(enableAutonomy(), null, 2));
            break;

        case 'disable':
            console.log(JSON.stringify(disableAutonomy('CLI command'), null, 2));
            break;

        case 'auto-draft':
            if (!planId || !statePath) {
                console.error('Error: --plan-id and --state are required for --auto-draft');
                process.exit(1);
            }
            console.log(JSON.stringify(executeAutoDraft(planId, statePath), null, 2));
            break;

        default:
            console.log('Usage: node autonomy-engine.js [options]');
            console.log('Options:');
            console.log('  --test                    Run with sample data');
            console.log('  --decide --state FILE     Process state and decide autonomy');
            console.log('  --stats                   Show autonomy statistics');
            console.log('  --enable                  Enable autonomy (remove kill switch)');
            console.log('  --disable                 Disable autonomy (create kill switch)');
            console.log('  --auto-draft --plan-id ID --state FILE  Queue plan for batch review');
    }
}

module.exports = {
    decideAutonomy,
    isAutonomyDisabled,
    enableAutonomy,
    disableAutonomy,
    executeAutoDraft,
    getAutonomyStats,
    updateStats,
    recordAutoResult,
    processStateForAutonomy,
    THRESHOLDS
};

if (require.main === module) {
    main();
}
