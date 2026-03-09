'use strict';
/**
 * @owner mais_back_worker_one
 * MAIS+ Agent Ranking System
 * MR-1: Agent Performance Scorecard (Ranking Module)
 *
 * Ranks agents for specific intent types and domains
 * using performance data from agent-scorecard.
 *
 * @version 1.0.0
 * @license MIT
 */

const { getAgentStats, getAllPerformances, KNOWN_AGENTS } = require('./agent-scorecard');
const { getCalibrationFactors } = require('./effort-calibration');

/**
 * Minimum sample size for high confidence ranking
 */
const MIN_SAMPLES_HIGH = 10;
const MIN_SAMPLES_MEDIUM = 5;

/**
 * Score weights for ranking calculation
 */
const WEIGHTS = {
    success_rate: 0.60,
    speed: 0.20,      // Faster = better (inverse of duration)
    relevance: 0.20   // Domain + intent match
};

/**
 * Domain-Agent static mapping (fallback when no data)
 */
const DOMAIN_AGENT_MAP = {
    frontend: ['mais_front_one', 'mais_front_two', 'mais_front_master'],
    backend: ['mais_back_one', 'mais_back_two', 'mais_back_master'],
    qa: ['mais_qa_one', 'mais_qa_two', 'mais_qa_master'],
    security: ['mais_sec_one', 'mais_sec_two', 'mais_security_master'],
    devops: ['mais_ops_docs_one', 'mais_ops_docs_master'],
    docs: ['mais_ops_docs_one', 'mais_ops_docs_master'],
    styles: ['mais_styles_one', 'mais_styles_master'],
    tech: ['mais_tech_one', 'mais_tech_excell'],
    research: ['mais_researcher'],
    general: ['mais_cto']
};

/**
 * Rank agents for a specific intent type and domain
 *
 * @param {string} intentType - Intent type (create, fix, refactor, etc.)
 * @param {string} domain - Domain (frontend, backend, etc.)
 * @param {object} options - Options {minSamples, includeAll}
 * @returns {object} Ranking result with ranked_agents list
 */
function rankAgentsFor(intentType, domain, options = {}) {
    if (!intentType || !domain) {
        throw new Error('RANK-001: intentType and domain required');
    }

    const minSamples = options.minSamples || 2;
    const includeAll = options.includeAll !== false;

    const allPerf = getAllPerformances();
    const rankings = [];

    for (const agentId of KNOWN_AGENTS) {
        const perf = allPerf[agentId] || getAgentStats(agentId);

        if (!perf) continue;

        const totalTasks = perf.subphases_completed + perf.subphases_failed;

        // Skip if insufficient data and not including all
        if (!includeAll && totalTasks < minSamples) continue;

        // Calculate relevance score
        let relevanceScore = 0;
        const domainStat = perf.domain_stats?.[domain];
        if (domainStat) {
            relevanceScore = domainStat.success_rate;
        }

        // Calculate speed score (inverse of duration, normalized to 0-100)
        let speedScore = 50; // Default mid-range
        if (perf.avg_duration_seconds > 0) {
            // Faster tasks get higher score (assume 300s = 5min as reference)
            const referenceDuration = 300;
            const ratio = referenceDuration / perf.avg_duration_seconds;
            speedScore = Math.min(100, Math.round(ratio * 50));
        }

        // Intent-specific success rate
        let intentSuccessRate = perf.success_rate;
        if (perf.intent_stats?.[intentType]) {
            const intentTotal = perf.intent_stats[intentType].completed + perf.intent_stats[intentType].failed;
            if (intentTotal >= 2) {
                intentSuccessRate = perf.intent_stats[intentType].success_rate;
            }
        }

        // Combined score
        const score = Math.round(
            intentSuccessRate * WEIGHTS.success_rate +
            speedScore * WEIGHTS.speed +
            relevanceScore * WEIGHTS.relevance
        );

        // Confidence level
        let confidence = 'low';
        if (totalTasks >= MIN_SAMPLES_HIGH && (domainStat?.completed || 0) >= MIN_SAMPLES_HIGH) {
            confidence = 'high';
        } else if (totalTasks >= MIN_SAMPLES_MEDIUM) {
            confidence = 'medium';
        }

        rankings.push({
            agent_id: agentId,
            score,
            confidence,
            sample_size: totalTasks,
            breakdown: {
                success_rate: intentSuccessRate,
                speed_score: speedScore,
                relevance_score: relevanceScore
            }
        });
    }

    // Sort by score descending
    rankings.sort((a, b) => b.score - a.score);

    return {
        intent_type: intentType,
        domain,
        ranked_agents: rankings,
        total_candidates: rankings.length,
        fallback_used: rankings.filter(r => r.sample_size < minSamples).length > 0
    };
}

/**
 * Get top N agents for a task
 *
 * @param {string} intentType - Intent type
 * @param {string} domain - Domain
 * @param {number} topN - Number of top agents to return (default: 3)
 * @returns {object} Top agents with recommendation
 */
function getTopAgents(intentType, domain, topN = 3) {
    const ranking = rankAgentsFor(intentType, domain, { includeAll: true });
    const topAgents = ranking.ranked_agents.slice(0, topN);

    // If no data, fall back to static mapping
    if (topAgents.length === 0 || topAgents[0].sample_size < 2) {
        const fallbackAgents = DOMAIN_AGENT_MAP[domain] || DOMAIN_AGENT_MAP.general;
        return {
            intent_type: intentType,
            domain,
            top_agents: fallbackAgents.slice(0, topN).map((agentId, idx) => ({
                agent_id: agentId,
                score: 100 - (idx * 10),
                confidence: 'low',
                sample_size: 0,
                fallback: true
            })),
            recommendation: fallbackAgents[0],
            fallback_used: true,
            reason: 'Insufficient performance data, using static mapping'
        };
    }

    return {
        intent_type: intentType,
        domain,
        top_agents: topAgents,
        recommendation: topAgents[0].agent_id,
        fallback_used: false,
        reason: `Selected based on ${topAgents[0].sample_size} samples with ${topAgents[0].confidence} confidence`
    };
}

/**
 * Get agent recommendation with explanation
 *
 * @param {string} intentType - Intent type
 * @param {string} domain - Domain
 * @returns {object} Recommendation with reasoning
 */
function getRecommendation(intentType, domain) {
    const topAgents = getTopAgents(intentType, domain, 3);
    const best = topAgents.top_agents[0];

    return {
        recommended_agent: best.agent_id,
        confidence: best.confidence,
        score: best.score,
        reasoning: buildReasoning(best, intentType, domain),
        alternatives: topAgents.top_agents.slice(1).map(a => ({
            agent_id: a.agent_id,
            score: a.score,
            confidence: a.confidence
        })),
        fallback_used: best.fallback || false
    };
}

/**
 * Build human-readable reasoning for recommendation
 */
function buildReasoning(agent, intentType, domain) {
    if (agent.fallback) {
        return `No performance data available. Using domain mapping for ${domain}.`;
    }

    const parts = [];

    if (agent.confidence === 'high') {
        parts.push(`Strong performance history (${agent.sample_size} tasks)`);
    } else if (agent.confidence === 'medium') {
        parts.push(`Moderate performance history (${agent.sample_size} tasks)`);
    } else {
        parts.push(`Limited data (${agent.sample_size} tasks), recommendation tentative`);
    }

    parts.push(`Success rate: ${agent.breakdown?.success_rate || agent.score}%`);

    if (agent.breakdown?.relevance_score >= 70) {
        parts.push(`Strong ${domain} domain expertise`);
    }

    return parts.join('. ') + '.';
}

/**
 * Compare two agents for a specific task
 *
 * @param {string} agent1 - First agent ID
 * @param {string} agent2 - Second agent ID
 * @param {string} intentType - Intent type
 * @param {string} domain - Domain
 * @returns {object} Comparison result
 */
function compareAgents(agent1, agent2, intentType, domain) {
    const stats1 = getAgentStats(agent1);
    const stats2 = getAgentStats(agent2);

    if (!stats1 && !stats2) {
        return { error: 'No data for either agent', winner: null };
    }

    const calcScore = (stats) => {
        if (!stats) return 0;
        let score = stats.success_rate;
        if (stats.intent_stats?.[intentType]) {
            score = (score + stats.intent_stats[intentType].success_rate) / 2;
        }
        if (stats.domain_stats?.[domain]) {
            score = (score + stats.domain_stats[domain].success_rate) / 2;
        }
        return Math.round(score);
    };

    const score1 = calcScore(stats1);
    const score2 = calcScore(stats2);

    return {
        agent1: { id: agent1, score: score1, stats: stats1 },
        agent2: { id: agent2, score: score2, stats: stats2 },
        winner: score1 >= score2 ? agent1 : agent2,
        margin: Math.abs(score1 - score2)
    };
}

/**
 * Get domain-specific agent list (static fallback)
 *
 * @param {string} domain - Domain
 * @returns {string[]} List of agents for domain
 */
function getDomainAgents(domain) {
    return DOMAIN_AGENT_MAP[domain] || DOMAIN_AGENT_MAP.general;
}

// ============================================================================
// CLI Refactoring - Command Pattern Implementation
// ============================================================================

/**
 * Parse command line arguments
 */
function parseArguments(args) {
    const parsed = {
        command: null,
        intentType: null,
        domain: null,
        topN: 3,
        agent1: null,
        agent2: null
    };

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (isCommandFlag(arg)) {
            parsed.command = getCommandFromFlag(arg);
        } else if (isParameterFlag(arg)) {
            handleParameter(arg, args, i, parsed);
            // Skip next argument if it's a parameter value
            if (args[i + 1] && !args[i + 1].startsWith('--')) {
                i++;
            }
        }
    }

    return parsed;
}

function isCommandFlag(arg) {
    return ['--rank', '--top', '--recommend', '--compare', '--domain-agents'].includes(arg);
}

function getCommandFromFlag(arg) {
    const commandMap = {
        '--rank': 'rank',
        '--top': 'top',
        '--recommend': 'recommend',
        '--compare': 'compare',
        '--domain-agents': 'domain'
    };
    return commandMap[arg];
}

function isParameterFlag(arg) {
    return ['--intent', '--domain', '--top-n', '--agent1', '--agent2'].includes(arg);
}

function handleParameter(arg, args, index, parsed) {
    const nextArg = args[index + 1];
    switch (arg) {
        case '--intent':
            parsed.intentType = nextArg;
            break;
        case '--domain':
            parsed.domain = nextArg;
            break;
        case '--top-n':
            parsed.topN = parseInt(nextArg, 10);
            break;
        case '--agent1':
            parsed.agent1 = nextArg;
            break;
        case '--agent2':
            parsed.agent2 = nextArg;
            break;
    }
}

/**
 * Validate command requirements
 */
function validateCommand(command, parsed) {
    const validator = getCommandValidator(command);
    if (validator) {
        validator(parsed);
    }
}

function getCommandValidator(command) {
    const validators = {
        'rank': validateIntentDomainRequired,
        'top': validateIntentDomainRequired,
        'recommend': validateIntentDomainRequired,
        'compare': validateCompareCommand,
        'domain': validateDomainRequired
    };
    return validators[command];
}

function validateIntentDomainRequired(parsed) {
    if (!parsed.intentType || !parsed.domain) {
        console.error('Error: --intent and --domain required');
        process.exit(1);
    }
}

function validateCompareCommand(parsed) {
    if (!parsed.agent1 || !parsed.agent2 || !parsed.intentType || !parsed.domain) {
        console.error('Error: --agent1, --agent2, --intent, --domain required');
        process.exit(1);
    }
}

function validateDomainRequired(parsed) {
    if (!parsed.domain) {
        console.error('Error: --domain required');
        process.exit(1);
    }
}

/**
 * Execute command with parsed arguments
 */
function executeCommand(command, parsed) {
    const executor = getCommandExecutor(command);
    if (executor) {
        return executor(parsed);
    } else {
        console.error('Error: Specify --rank, --top, --recommend, --compare, or --domain-agents');
        process.exit(1);
    }
}

function getCommandExecutor(command) {
    const executors = {
        'rank': (p) => rankAgentsFor(p.intentType, p.domain),
        'top': (p) => getTopAgents(p.intentType, p.domain, p.topN),
        'recommend': (p) => getRecommendation(p.intentType, p.domain),
        'compare': (p) => compareAgents(p.agent1, p.agent2, p.intentType, p.domain),
        'domain': (p) => ({ domain: p.domain, agents: getDomainAgents(p.domain) })
    };
    return executors[command];
}

// CLI
function main() {
    const args = process.argv.slice(2);
    const parsed = parseArguments(args);

    if (!parsed.command) {
        console.error('Error: Specify --rank, --top, --recommend, --compare, or --domain-agents');
        process.exit(1);
    }

    validateCommand(parsed.command, parsed);
    const result = executeCommand(parsed.command, parsed);
}

if (require.main === module) main();

module.exports = {
    rankAgentsFor,
    getTopAgents,
    getRecommendation,
    compareAgents,
    getDomainAgents,
    DOMAIN_AGENT_MAP,
    WEIGHTS
};
