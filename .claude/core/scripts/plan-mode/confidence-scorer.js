/**
 * @owner mais_tech_one
 * MAIS+ Confidence Scorer - Plan Mode Foundation Feature G-6
 *
 * Calculates confidence score for plan mode based on multiple factors:
 * - Codebase familiarity
 * - Intent clarity
 * - Agent match quality
 * - Historical success rate
 * - Complexity risk (inverse)
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const MEMORY_DIR = path.join(getProjectRoot(), '.claude', 'Memory');
const AGENT_MEMORY = path.join(MEMORY_DIR, 'agentMemory.json');
const FRAMEWORK_MEMORY = path.join(MEMORY_DIR, 'frameworkMemory.json');

/**
 * @owner mais_tech_one
 * Calculate codebase familiarity score (0-100)
 *
 * Factors:
 * - Number of previous sessions in this codebase
 * - Recent successful plans (last 30 days)
 * - Files explored count
 *
 * @param {object} context - Plan mode context
 * @returns {number} Score 0-100
 */
function calculateCodebaseFamiliarity(context) {
    const agentMemory = readJson(AGENT_MEMORY, {});
    const frameworkMemory = readJson(FRAMEWORK_MEMORY, {});

    let score = 50; // Base score

    // Factor 1: Session count (max +30)
    const sessionCount = Object.keys(agentMemory).filter(k => k.startsWith('MB-')).length;
    score += Math.min(sessionCount * 2, 30);

    // Factor 2: Recent successful plans (max +20)
    const recentPlans = Object.values(frameworkMemory)
        .filter(entry => entry.type === 'plan_completion')
        .filter(entry => {
            if (!entry.date) return false;
            const planDate = new Date(entry.date);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return planDate > thirtyDaysAgo;
        });
    score += Math.min(recentPlans.length * 5, 20);

    return Math.min(score, 100);
}

/**
 * @owner mais_tech_one
 * Calculate intent clarity score (0-100)
 *
 * Factors:
 * - Request length (too short = unclear)
 * - Contains specific keywords (create, fix, analyze, etc.)
 * - Has domain context
 *
 * @param {string} request - User request
 * @param {object} context - Parsed context
 * @returns {number} Score 0-100
 */
function calculateIntentClarity(request, context) {
    let score = 50; // Base score

    // Factor 1: Request length (optimal 20-200 chars)
    const len = request.length;
    if (len >= 20 && len <= 200) score += 20;
    else if (len < 20) score -= 10;
    else if (len > 500) score -= 5;

    // Factor 2: Has intent keywords
    const intentKeywords = [
        'crear', 'create', 'implement', 'fix', 'arreglar', 'solucionar',
        'analyze', 'analizar', 'refactor', 'improve', 'mejorar', 'add', 'añadir'
    ];
    const hasIntent = intentKeywords.some(kw => request.toLowerCase().includes(kw));
    if (hasIntent) score += 15;

    // Factor 3: Has domain indicators
    const domainKeywords = ['frontend', 'backend', 'api', 'database', 'ui', 'test'];
    const hasDomain = domainKeywords.some(kw => request.toLowerCase().includes(kw));
    if (hasDomain) score += 15;

    return Math.min(Math.max(score, 0), 100);
}

/**
 * @owner mais_tech_one
 * Calculate agent match score (0-100)
 *
 * @param {string} selectedAgent - Agent ID
 * @param {string} intent - Detected intent
 * @param {string[]} domains - Detected domains
 * @returns {number} Score 0-100
 */
function calculateAgentMatch(selectedAgent, intent, domains) {
    // Domain to agent mapping (simplified)
    const domainAgentMap = {
        frontend: ['mais_front_one', 'mais_front_master'],
        backend: ['mais_back_one', 'mais_back_master'],
        qa: ['mais_qa_one', 'mais_qa_master'],
        security: ['mais_sec_one', 'mais_sec_master'],
        architecture: ['mais_tech_one', 'mais_cto'],
        research: ['mais_researcher', 'mais_research_master']
    };

    // Intent to domain mapping
    const intentDomainMap = {
        analyze: 'research',
        research: 'research',
        create: 'frontend',
        implement: 'frontend',
        fix: 'backend',
        refactor: 'backend',
        test: 'qa',
        validate: 'qa'
    };

    const targetDomain = intentDomainMap[intent] || domains[0];
    const preferredAgents = domainAgentMap[targetDomain] || [];

    if (preferredAgents.includes(selectedAgent)) {
        return 100;
    }

    // Partial match if agent belongs to correct master tier
    const agentTier = selectedAgent.includes('master') ? 'master' : 'worker';
    if (agentTier === 'master') return 70;

    return 50; // Default for generic agents
}

/**
 * @owner mais_tech_one
 * Calculate historical success rate (0-100)
 *
 * @param {string} intent - Current intent type
 * @returns {number} Score 0-100
 */
function calculateHistoricalSuccess(intent) {
    const frameworkMemory = readJson(FRAMEWORK_MEMORY, {});

    // Find similar past intents
    const similarEntries = Object.values(frameworkMemory).filter(entry => {
        if (entry.type !== 'plan_completion') return false;
        if (!entry.intent_type) return false;
        return entry.intent_type === intent;
    });

    if (similarEntries.length === 0) {
        return 50; // Neutral if no history
    }

    // Calculate success rate
    const successful = similarEntries.filter(e => e.status === 'success').length;
    return Math.round((successful / similarEntries.length) * 100);
}

/**
 * @owner mais_tech_one
 * Calculate complexity risk (inverse - lower complexity = higher score)
 *
 * @param {object} context - Plan mode context
 * @returns {number} Score 0-100
 */
function calculateComplexityRisk(context) {
    let riskScore = 0;

    // Factor 1: Intent sequence length
    const intentCount = context.intent_sequence?.length || 1;
    riskScore += Math.min(intentCount * 10, 40);

    // Factor 2: Domain count (multi-domain = more complex)
    const domainCount = context.domains?.length || 1;
    if (domainCount > 2) riskScore += 20;
    else if (domainCount > 1) riskScore += 10;

    // Factor 3: Request mentions integration/dependencies
    const request = context.request || '';
    const complexKeywords = ['integration', 'migration', 'dependency', 'architecture'];
    const hasComplexity = complexKeywords.some(kw => request.toLowerCase().includes(kw));
    if (hasComplexity) riskScore += 15;

    // Invert: lower risk = higher confidence
    return Math.max(100 - riskScore, 20);
}

/**
 * @owner mais_tech_one
 * Main confidence calculation function
 *
 * @param {object} state - Plan mode state
 * @param {object} context - Additional context
 * @returns {object} ConfidenceResult
 */
function calculateConfidence(state, context = {}) {
    const factors = {
        codebaseFamiliarity: calculateCodebaseFamiliarity(context),
        intentClarity: calculateIntentClarity(state.request || '', context),
        agentMatch: calculateAgentMatch(
            state.agents?.primary || 'mais_cto',
            context.primary_intent || 'create',
            context.domains || []
        ),
        historicalSuccess: calculateHistoricalSuccess(context.primary_intent || 'create'),
        complexityRisk: calculateComplexityRisk(state)
    };

    // Weighted average
    const score = Math.round(
        factors.codebaseFamiliarity * 0.25 +
        factors.intentClarity * 0.25 +
        factors.agentMatch * 0.20 +
        factors.historicalSuccess * 0.20 +
        factors.complexityRisk * 0.10
    );

    // Determine level
    let level;
    if (score >= 80) level = 'high';
    else if (score >= 60) level = 'medium';
    else level = 'low';

    // Build reasoning
    const reasoning = buildReasoning(factors, score);

    // Generate suggestions if score < 70
    let suggestions;
    if (score < 70) {
        suggestions = generateSuggestions(factors);
    }

    return {
        score,
        factors,
        level,
        reasoning,
        suggestions
    };
}

/**
 * @owner mais_tech_one
 * Build human-readable reasoning text
 */
function buildReasoning(factors, score) {
    const parts = [];

    if (factors.codebaseFamiliarity >= 70) {
        parts.push('Strong codebase familiarity');
    } else if (factors.codebaseFamiliarity < 50) {
        parts.push('Limited codebase history');
    }

    if (factors.intentClarity >= 70) {
        parts.push('Clear user intent');
    } else if (factors.intentClarity < 50) {
        parts.push('Ambiguous request detected');
    }

    if (factors.agentMatch >= 80) {
        parts.push('Excellent agent selection');
    } else if (factors.agentMatch < 60) {
        parts.push('Suboptimal agent match');
    }

    return parts.join('. ') || `Confidence score: ${score}`;
}

/**
 * @owner mais_tech_one
 * Generate improvement suggestions for low confidence
 */
function generateSuggestions(factors) {
    const suggestions = [];

    if (factors.intentClarity < 60) {
        suggestions.push('Clarify the specific deliverables expected');
        suggestions.push('Specify target domain (frontend/backend/etc)');
    }

    if (factors.agentMatch < 60) {
        suggestions.push('Consider using a domain-specific specialist agent');
    }

    if (factors.complexityRisk < 50) {
        suggestions.push('Break down into smaller, focused phases');
        suggestions.push('Consider starting with a proof of concept');
    }

    if (factors.codebaseFamiliarity < 50) {
        suggestions.push('Allow exploration phase to understand codebase structure');
    }

    return suggestions.length > 0 ? suggestions : ['Provide more context about the desired outcome'];
}

// CLI entry point for testing
function main() {
    const args = process.argv.slice(2);
    let statePath = null;
    let contextPath = null;
    let command = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--state') statePath = args[++i];
        else if (args[i] === '--context') contextPath = args[++i];
        else if (args[i] === '--test') command = 'test';
        else if (args[i] === '--calculate') command = 'calculate';
    }

    if (command === 'test') {
        // Test mode with sample data
        const testState = {
            request: 'Create a new dashboard component with charts',
            phase: 'understanding',
            agents: { primary: 'mais_front_one' },
            intent_sequence: [{ type: 'create', status: 'pending' }]
        };

        const testContext = {
            primary_intent: 'create',
            domains: ['frontend'],
            intent_sequence: [{ type: 'create', status: 'pending' }]
        };

        const result = calculateConfidence(testState, testContext);
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    if (command === 'calculate' && statePath) {
        // Load state from file
        const state = readJson(statePath, {});
        const context = contextPath ? readJson(contextPath, {}) : {};

        const result = calculateConfidence(state, context);
        console.log(JSON.stringify(result, null, 2));
        return;
    }

    console.log('Usage: node confidence-scorer.js [options]');
    console.log('Options:');
    console.log('  --test                Run with sample data and output result');
    console.log('  --calculate --state FILE  Calculate confidence from state file');
    console.log('  --context FILE        Optional context file for --calculate');
}

module.exports = {
    calculateConfidence,
    calculateCodebaseFamiliarity,
    calculateIntentClarity,
    calculateAgentMatch,
    calculateHistoricalSuccess,
    calculateComplexityRisk
};

if (require.main === module) {
    main();
}
