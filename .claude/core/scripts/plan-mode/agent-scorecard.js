'use strict';
/**
 * @owner mais_back_worker_one
 * MAIS+ Agent Performance Scorecard
 * MR-1: Agent Performance Scorecard
 *
 * Tracks per-agent performance metrics: success rates, duration,
 * best/worst intent types, and domain statistics.
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson, writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const path = require('path');

function getMemoryPath() {
    return process.env.EFFORT_TEST_MEMORY_PATH || path.join(
        getProjectRoot(),
        '.claude',
        'Framework',
        'commands',
        'mais_executor',
        'executor_memory.json'
    );
}

const KNOWN_AGENTS = [
    'mais_cto',
    'mais_back_master', 'mais_front_master', 'mais_qa_master',
    'mais_tech_excell', 'mais_security_master', 'mais_ops_docs_master', 'mais_styles_master',
    'mais_back_one', 'mais_back_two',
    'mais_front_one', 'mais_front_two',
    'mais_qa_one', 'mais_qa_two',
    'mais_sec_one', 'mais_sec_two',
    'mais_tech_one',
    'mais_styles_one',
    'mais_ops_docs_one',
    'mais_back_worker_one', 'mais_back_worker_two', 'mais_back_worker_three',
    'mais_front_worker_one', 'mais_front_worker_two', 'mais_front_worker_three',
    'mais_qa_worker_one', 'mais_qa_worker_two', 'mais_qa_worker_three',
    'mais_sec_worker_one', 'mais_sec_worker_two',
    'mais_tech_worker_one',
    'mais_styles_worker_one',
    'mais_ops_docs_worker_one',
    'mais_researcher'
];

/**
 * Initialize agent performance structure
 */
function initAgentPerformance(agentId) {
    return {
        agent_id: agentId,
        subphases_completed: 0,
        subphases_failed: 0,
        avg_duration_seconds: 0,
        success_rate: 0,
        best_for_types: [],
        worst_for_types: [],
        intent_stats: {},
        domain_stats: {},
        last_updated: new Date().toISOString()
    };
}

/**
 * Update agent performance after task completion
 */
function updatePerformance(agentId, result) {
    if (!agentId || !result) {
        throw new Error('SCORE-001: agentId and result required');
    }

    const { intent, domain, duration, success } = result;

    if (!intent || !domain || typeof duration !== 'number') {
        throw new Error('SCORE-002: result must have intent, domain, duration');
    }

    const memory = readJson(getMemoryPath(), {});

    if (!memory.agent_performance) {
        memory.agent_performance = {};
    }

    if (!memory.agent_performance[agentId]) {
        memory.agent_performance[agentId] = initAgentPerformance(agentId);
    }

    const perf = memory.agent_performance[agentId];

    if (success) {
        perf.subphases_completed++;
    } else {
        perf.subphases_failed++;
    }

    const total = perf.subphases_completed + perf.subphases_failed;
    perf.success_rate = Math.round((perf.subphases_completed / total) * 100);

    const prevTotal = perf.avg_duration_seconds * (total - 1);
    perf.avg_duration_seconds = Math.round((prevTotal + duration) / total);

    if (!perf.intent_stats[intent]) {
        perf.intent_stats[intent] = { completed: 0, failed: 0, avg_duration: 0, success_rate: 0 };
    }

    const intentStat = perf.intent_stats[intent];
    if (success) intentStat.completed++; else intentStat.failed++;
    const intentTotal = intentStat.completed + intentStat.failed;
    intentStat.success_rate = Math.round((intentStat.completed / intentTotal) * 100);
    const prevIntentDuration = intentStat.avg_duration * (intentTotal - 1);
    intentStat.avg_duration = Math.round((prevIntentDuration + duration) / intentTotal);

    if (!perf.domain_stats[domain]) {
        perf.domain_stats[domain] = { completed: 0, failed: 0, success_rate: 0 };
    }

    const domainStat = perf.domain_stats[domain];
    if (success) domainStat.completed++; else domainStat.failed++;
    const domainTotal = domainStat.completed + domainStat.failed;
    domainStat.success_rate = Math.round((domainStat.completed / domainTotal) * 100);

    updateBestWorstTypes(perf);
    perf.last_updated = new Date().toISOString();

    memory.agent_performance[agentId] = perf;
    writeJson(getMemoryPath(), memory);

    return perf;
}

/**
 * Update best and worst intent types
 */
function updateBestWorstTypes(perf) {
    const intentRates = [];
    for (const [intent, stats] of Object.entries(perf.intent_stats)) {
        const total = stats.completed + stats.failed;
        if (total >= 2) {
            intentRates.push({ intent, success_rate: stats.success_rate, total });
        }
    }
    if (intentRates.length === 0) return;

    intentRates.sort((a, b) => b.success_rate - a.success_rate);
    perf.best_for_types = intentRates.filter(r => r.success_rate >= 70).slice(0, 3).map(r => r.intent);
    perf.worst_for_types = intentRates.filter(r => r.success_rate < 70).slice(-3).map(r => r.intent);
}

/**
 * Get agent performance stats
 */
function getAgentStats(agentId) {
    if (!agentId) throw new Error('SCORE-003: agentId required');
    const memory = readJson(getMemoryPath(), {});
    return memory.agent_performance?.[agentId] || null;
}

/**
 * Get best agent for intent type and domain
 */
function getBestAgentFor(intentType, domain) {
    if (!intentType || !domain) throw new Error('SCORE-004: intentType and domain required');
    const memory = readJson(getMemoryPath(), {});
    if (!memory.agent_performance) return null;

    let bestAgent = null;
    let bestScore = -1;
    let bestConfidence = 'low';

    for (const [agentId, perf] of Object.entries(memory.agent_performance)) {
        if (!perf.domain_stats) continue;
        const domainStat = perf.domain_stats[domain];
        if (!domainStat || domainStat.completed + domainStat.failed < 2) continue;

        let score = perf.success_rate * 0.6;
        if (perf.intent_stats[intentType]) {
            const intentStat = perf.intent_stats[intentType];
            const intentTotal = intentStat.completed + intentStat.failed;
            if (intentTotal >= 2) score += intentStat.success_rate * 0.2;
        }
        score += domainStat.success_rate * 0.2;

        const totalTasks = perf.subphases_completed + perf.subphases_failed;
        let confidence = 'low';
        if (totalTasks >= 10) confidence = 'high';
        else if (totalTasks >= 5) confidence = 'medium';

        if (score > bestScore) {
            bestScore = score;
            bestAgent = agentId;
            bestConfidence = confidence;
        }
    }

    if (!bestAgent) return null;
    return {
        agent_id: bestAgent,
        score: Math.round(bestScore),
        confidence: bestConfidence,
        sample_size: memory.agent_performance[bestAgent].subphases_completed +
                     memory.agent_performance[bestAgent].subphases_failed
    };
}

/**
 * Get all agent performances
 */
function getAllPerformances() {
    const memory = readJson(getMemoryPath(), {});
    return memory.agent_performance || {};
}

/**
 * Initialize all known agents
 */
function initializeAllAgents() {
    const memory = readJson(getMemoryPath(), {});
    if (!memory.agent_performance) memory.agent_performance = {};
    let initialized = 0;
    for (const agentId of KNOWN_AGENTS) {
        if (!memory.agent_performance[agentId]) {
            memory.agent_performance[agentId] = initAgentPerformance(agentId);
            initialized++;
        }
    }
    writeJson(getMemoryPath(), memory);
    return { success: true, initialized, total_agents: KNOWN_AGENTS.length };
}

/**
 * Parse command line arguments
 */
function parseArgs(args) {
    const parsed = {
        command: null,
        agentId: null,
        intentType: null,
        domain: null,
        duration: null,
        success: null
    };

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (isCommandFlag(arg)) {
            parsed.command = arg.substring(2);
        } else if (isParameterFlag(arg)) {
            handleParameterFlag(arg, args, i, parsed);
            // Skip next argument if it's a parameter value
            if (args[i + 1] && !args[i + 1].startsWith('--')) {
                i++;
            }
        }
    }

    return parsed;
}

function isCommandFlag(arg) {
    return ['--update', '--get', '--best', '--all', '--init'].includes(arg);
}

function isParameterFlag(arg) {
    return ['--agent', '--intent', '--domain', '--duration', '--success', '--fail'].includes(arg);
}

function handleParameterFlag(arg, args, index, parsed) {
    const nextArg = args[index + 1];
    switch (arg) {
        case '--agent':
            parsed.agentId = nextArg;
            break;
        case '--intent':
            parsed.intentType = nextArg;
            break;
        case '--domain':
            parsed.domain = nextArg;
            break;
        case '--duration':
            parsed.duration = parseInt(nextArg, 10);
            break;
        case '--success':
            parsed.success = nextArg === 'true';
            break;
        case '--fail':
            parsed.success = false;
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
        'update': validateUpdateCommand,
        'get': validateGetCommand,
        'best': validateBestCommand
    };
    return validators[command];
}

function validateUpdateCommand(parsed) {
    if (!parsed.agentId || !parsed.intentType || !parsed.domain ||
        parsed.duration === null || parsed.success === null) {
        console.error('Error: --agent, --intent, --domain, --duration, --success/--fail required');
        process.exit(1);
    }
}

function validateGetCommand(parsed) {
    if (!parsed.agentId) {
        console.error('Error: --agent required');
        process.exit(1);
    }
}

function validateBestCommand(parsed) {
    if (!parsed.intentType || !parsed.domain) {
        console.error('Error: --intent and --domain required');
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
        console.error('Error: Specify --update, --get, --best, --all, or --init');
        process.exit(1);
    }
}

function getCommandExecutor(command) {
    const executors = {
        'update': (p) => updatePerformance(p.agentId, {
            intent: p.intentType,
            domain: p.domain,
            duration: p.duration,
            success: p.success
        }),
        'get': (p) => getAgentStats(p.agentId),
        'best': (p) => getBestAgentFor(p.intentType, p.domain),
        'all': () => getAllPerformances(),
        'init': () => initializeAllAgents()
    };
    return executors[command];
}

// CLI
function main() {
    const args = process.argv.slice(2);
    const parsed = parseArgs(args);

    if (!parsed.command) {
        console.error('Error: Specify --update, --get, --best, --all, or --init');
        process.exit(1);
    }

    validateCommand(parsed.command, parsed);
    const result = executeCommand(parsed.command, parsed);
}

if (require.main === module) main();

module.exports = {
    updatePerformance, getAgentStats, getBestAgentFor, getAllPerformances,
    initializeAllAgents, initAgentPerformance, KNOWN_AGENTS
};
