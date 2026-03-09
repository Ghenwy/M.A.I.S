/**
 * @owner mais_tech_one
 * MAIS+ Risk Assessor - GC-4 Autonomous Plan Synthesis
 *
 * Evaluates risk factors for plan auto-execution decisions.
 * Risk score: 0-100 (inverse of safety - higher = riskier)
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson, fileExists } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const MEMORY_DIR = getProjectRoot() + '/.claude/Memory';
const FRAMEWORK_MEMORY = MEMORY_DIR + '/frameworkMemory.json';

// Risk weights for each factor
const RISK_WEIGHTS = {
    destructive_ops: 35,        // DELETE, DROP, etc.
    multi_domain: 15,           // Multiple domains involved
    deliverable_count: 10,      // More deliverables = more risk
    intent_complexity: 10,      // Complex intent types
    codebase_unfamiliarity: 15, // Low codebase familiarity
    no_prior_success: 15        // No historical success for this intent
};

// Destructive operation keywords
const DESTRUCTIVE_KEYWORDS = [
    'delete', 'remove', 'drop', 'truncate', 'destroy', 'wipe',
    'eliminate', 'erase', 'clear', 'reset', 'purge',
    'uninstall', 'deprecate', 'archive'
];

// High complexity intent types
const HIGH_COMPLEXITY_INTENTS = [
    'migrate', 'refactor', 'architecture', 'integration',
    'migration', 'redesign', 'restructure'
];

/**
 * @owner mais_tech_one
 * Assess risk for a plan mode execution
 *
 * @param {object} intentSequence - Array of intent objects
 * @param {object} deliverables - Deliverables array
 * @param {object} context - Additional context (domains, request, etc.)
 * @returns {object} RiskAssessment
 */
function assessRisk(intentSequence = [], deliverables = [], context = {}) {
    const factors = {
        codebase_familiarity: assessCodebaseFamiliarity(context),
        intent_complexity: assessIntentComplexity(intentSequence),
        deliverable_count: assessDeliverableCount(deliverables),
        multi_domain: assessMultiDomain(context.domains),
        has_destructive_ops: assessDestructiveOps(context.request, intentSequence)
    };

    // Calculate base risk score
    let riskScore = 0;
    const riskFactors = [];

    // Destructive ops - highest weight
    if (factors.has_destructive_ops) {
        riskScore += RISK_WEIGHTS.destructive_ops;
        riskFactors.push('Destructive operations detected (DELETE/DROP/etc)');
    }

    // Multi-domain complexity
    if (factors.multi_domain) {
        riskScore += RISK_WEIGHTS.multi_domain;
        riskFactors.push('Multiple domains involved');
    }

    // Deliverable count risk (>5 = high risk)
    if (factors.deliverable_count > 5) {
        riskScore += RISK_WEIGHTS.deliverable_count;
        riskFactors.push(`High deliverable count: ${factors.deliverable_count}`);
    }

    // Intent complexity
    if (factors.intent_complexity > 1) {
        riskScore += RISK_WEIGHTS.intent_complexity;
        riskFactors.push('Complex intent types detected (migrate/refactor/etc)');
    }

    // Codebase unfamiliarity
    if (factors.codebase_familiarity < 50) {
        riskScore += RISK_WEIGHTS.codebase_unfamiliarity;
        riskFactors.push('Low codebase familiarity');
    }

    // No prior success for similar intents
    if (!hasPriorSuccess(context.primary_intent)) {
        riskScore += RISK_WEIGHTS.no_prior_success;
        riskFactors.push('No historical success for this intent type');
    }

    // Cap at 100
    riskScore = Math.min(riskScore, 100);

    // Generate mitigations
    const mitigations = generateMitigations(riskFactors, factors);

    return {
        score: riskScore,
        factors,
        risk_factors: riskFactors,
        mitigations,
        safe_for_auto: riskScore <= 20,
        safe_for_draft: riskScore <= 30,
        assessed_at: new Date().toISOString()
    };
}

/**
 * @owner mais_tech_one
 * Assess codebase familiarity from memory
 */
function assessCodebaseFamiliarity(context) {
    const frameworkMemory = readJson(FRAMEWORK_MEMORY, {});
    const entries = Object.values(frameworkMemory).filter(e => e.type === 'plan_completion');

    // Base familiarity on recent successful completions
    const recentSuccesses = entries.filter(e => {
        if (!e.date || e.status !== 'success') return false;
        const entryDate = new Date(e.date);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return entryDate > thirtyDaysAgo;
    });

    // 5+ recent successes = high familiarity (100)
    // 2-4 = medium (70)
    // 0-1 = low (30)
    if (recentSuccesses.length >= 5) return 100;
    if (recentSuccesses.length >= 2) return 70;
    return 30;
}

/**
 * @owner mais_tech_one
 * Assess intent complexity
 */
function assessIntentComplexity(intentSequence) {
    if (!Array.isArray(intentSequence) || intentSequence.length === 0) return 0;

    let complexity = 0;
    for (const intent of intentSequence) {
        const type = (intent.type || '').toLowerCase();
        if (HIGH_COMPLEXITY_INTENTS.includes(type)) {
            complexity += 1;
        }
    }
    return complexity;
}

/**
 * @owner mais_tech_one
 * Count deliverables
 */
function assessDeliverableCount(deliverables) {
    if (!Array.isArray(deliverables)) return 0;
    return deliverables.length;
}

/**
 * @owner mais_tech_one
 * Check if multiple domains involved
 */
function assessMultiDomain(domains) {
    if (!Array.isArray(domains)) return false;
    return domains.length > 1;
}

/**
 * @owner mais_tech_one
 * Detect destructive operations
 */
function assessDestructiveOps(request, intentSequence) {
    // Check request text
    const requestText = (request || '').toLowerCase();
    for (const keyword of DESTRUCTIVE_KEYWORDS) {
        if (requestText.includes(keyword)) return true;
    }

    // Check intent types
    if (Array.isArray(intentSequence)) {
        for (const intent of intentSequence) {
            const type = (intent.type || '').toLowerCase();
            if (DESTRUCTIVE_KEYWORDS.includes(type)) return true;
        }
    }

    return false;
}

/**
 * @owner mais_tech_one
 * Check for prior success with similar intent
 */
function hasPriorSuccess(primaryIntent) {
    if (!primaryIntent) return false;

    const frameworkMemory = readJson(FRAMEWORK_MEMORY, {});
    const similarCompletions = Object.values(frameworkMemory).filter(e => {
        return e.type === 'plan_completion' &&
               e.intent_type === primaryIntent &&
               e.status === 'success';
    });

    return similarCompletions.length > 0;
}

/**
 * @owner mais_tech_one
 * Generate mitigation suggestions
 */
function generateMitigations(riskFactors, factors) {
    const mitigations = [];

    if (factors.has_destructive_ops) {
        mitigations.push('Require explicit user confirmation before destructive operations');
        mitigations.push('Create backup/snapshot before execution');
    }

    if (factors.multi_domain) {
        mitigations.push('Use domain specialist agents for each area');
        mitigations.push('Add integration testing phase');
    }

    if (factors.deliverable_count > 5) {
        mitigations.push('Break into smaller execution batches');
        mitigations.push('Add checkpoint reviews between batches');
    }

    if (factors.codebase_familiarity < 50) {
        mitigations.push('Run extended exploration phase');
        mitigations.push('Add manual code review checkpoint');
    }

    if (factors.intent_complexity > 1) {
        mitigations.push('Add dry-run or simulation phase');
        mitigations.push('Create rollback plan');
    }

    return mitigations;
}

/**
 * @owner mais_tech_one
 * Get risk level label
 */
function getRiskLevel(score) {
    if (score <= 20) return 'low';
    if (score <= 40) return 'medium';
    if (score <= 60) return 'high';
    return 'critical';
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let statePath = null;
    let command = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--state') statePath = args[++i];
        else if (args[i] === '--test') command = 'test';
        else if (args[i] === '--assess') command = 'assess';
    }

    if (command === 'test') {
        // Test mode with sample data
        const testIntents = [
            { type: 'create', status: 'pending' }
        ];
        const testDeliverables = ['src/new-feature.ts'];
        const testContext = {
            domains: ['frontend'],
            request: 'Create a new dashboard component',
            primary_intent: 'create'
        };

        const result = assessRisk(testIntents, testDeliverables, testContext);
        console.log(JSON.stringify({
            ...result,
            risk_level: getRiskLevel(result.score)
        }, null, 2));
        return;
    }

    if (command === 'assess' && statePath) {
        const state = readJson(statePath, {});
        const result = assessRisk(
            state.intent_sequence || [],
            state.deliverables || [],
            {
                domains: state.domains,
                request: state.request,
                primary_intent: state.primary_intent
            }
        );
        console.log(JSON.stringify({
            ...result,
            risk_level: getRiskLevel(result.score)
        }, null, 2));
        return;
    }

    console.log('Usage: node risk-assessor.js [options]');
    console.log('Options:');
    console.log('  --test                Run with sample data');
    console.log('  --assess --state FILE Assess risk from state file');
}

module.exports = {
    assessRisk,
    getRiskLevel,
    assessCodebaseFamiliarity,
    assessIntentComplexity,
    assessDeliverableCount,
    assessMultiDomain,
    assessDestructiveOps
};

if (require.main === module) {
    main();
}
