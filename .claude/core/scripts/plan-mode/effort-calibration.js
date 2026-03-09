'use strict';
/**
 * @owner mais_back_worker_one
 * MAIS+ Effort Calibration System
 * MR-4: Effort Estimation Refinement
 *
 * Computes calibration factors from historical data
 * and applies them to new estimations.
 *
 * @version 1.0.0
 * @license MIT
 */

const { readJson, writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');
const path = require('path');

const EXECUTOR_MEMORY_PATH = path.join(
    getProjectRoot(),
    '.claude',
    'Framework',
    'commands',
    'mais_executor',
    'executor_memory.json'
);

const DEFAULT_CALIBRATION = {
    intent_multipliers: {
        create: 1.0,
        fix: 1.0,
        refactor: 1.0,
        test: 1.0,
        docs: 1.0,
        deploy: 1.0,
        research: 1.0,
        analysis: 1.0
    },
    domain_multipliers: {
        frontend: 1.0,
        backend: 1.0,
        qa: 1.0,
        security: 1.0,
        devops: 1.0,
        docs: 1.0
    },
    agent_multipliers: {},
    last_calibrated: null,
    sample_size: 0
};

/**
 * @owner mais_back_worker_one
 * Calculate calibration factors from historical data
 *
 * @param {number} minSamples - Minimum samples per category (default: 10)
 * @returns {object} Calibration factors
 */
function calculateCalibration(minSamples = 10) {
    const memory = readJson(EXECUTOR_MEMORY_PATH, {});

    if (!memory.effort_tracking || !Array.isArray(memory.effort_tracking)) {
        return DEFAULT_CALIBRATION;
    }

    const records = memory.effort_tracking.filter(r => r.variance !== null);

    if (records.length < minSamples) {
        return {
            ...DEFAULT_CALIBRATION,
            last_calibrated: new Date().toISOString(),
            sample_size: records.length,
            note: `Insufficient samples (${records.length} < ${minSamples}), using defaults`
        };
    }

    const calibration = {
        intent_multipliers: { ...DEFAULT_CALIBRATION.intent_multipliers },
        domain_multipliers: { ...DEFAULT_CALIBRATION.domain_multipliers },
        agent_multipliers: {},
        last_calibrated: new Date().toISOString(),
        sample_size: records.length
    };

    const intentGroups = {};
    const domainGroups = {};
    const agentGroups = {};

    records.forEach(r => {
        if (!intentGroups[r.intent_type]) {
            intentGroups[r.intent_type] = [];
        }
        intentGroups[r.intent_type].push(1 + r.variance);

        if (!domainGroups[r.domain]) {
            domainGroups[r.domain] = [];
        }
        domainGroups[r.domain].push(1 + r.variance);

        if (!agentGroups[r.agent]) {
            agentGroups[r.agent] = [];
        }
        agentGroups[r.agent].push(1 + r.variance);
    });

    for (const [intent, ratios] of Object.entries(intentGroups)) {
        if (ratios.length >= minSamples) {
            const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
            calibration.intent_multipliers[intent] = Math.round(avg * 100) / 100;
        }
    }

    for (const [domain, ratios] of Object.entries(domainGroups)) {
        if (ratios.length >= minSamples) {
            const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
            calibration.domain_multipliers[domain] = Math.round(avg * 100) / 100;
        }
    }

    for (const [agent, ratios] of Object.entries(agentGroups)) {
        if (ratios.length >= minSamples) {
            const avg = ratios.reduce((a, b) => a + b, 0) / ratios.length;
            calibration.agent_multipliers[agent] = Math.round(avg * 100) / 100;
        }
    }

    memory.calibration_factors = calibration;
    writeJson(EXECUTOR_MEMORY_PATH, memory);

    return calibration;
}

/**
 * @owner mais_back_worker_one
 * Apply calibration to a base estimate
 *
 * @param {number} baseHours - Base estimate in hours
 * @param {string} intentType - Type of intent
 * @param {string} domain - Domain
 * @param {string} agent - Agent (optional)
 * @returns {object} Calibrated estimate with breakdown
 */
function applyCalibration(baseHours, intentType, domain, agent = null) {
    if (typeof baseHours !== 'number' || baseHours <= 0) {
        throw new Error('CALIB-001: baseHours must be positive number');
    }

    const memory = readJson(EXECUTOR_MEMORY_PATH, {});
    const calibration = memory.calibration_factors || DEFAULT_CALIBRATION;

    const intentMult = calibration.intent_multipliers[intentType] || 1.0;
    const domainMult = calibration.domain_multipliers[domain] || 1.0;
    const agentMult = agent ? (calibration.agent_multipliers[agent] || 1.0) : 1.0;

    const combinedMultiplier = intentMult * domainMult * agentMult;
    const calibratedHours = baseHours * combinedMultiplier;

    return {
        base_hours: baseHours,
        calibrated_hours: Math.round(calibratedHours * 100) / 100,
        multipliers: {
            intent: { type: intentType, value: intentMult },
            domain: { type: domain, value: domainMult },
            agent: agent ? { type: agent, value: agentMult } : null
        },
        combined_multiplier: Math.round(combinedMultiplier * 100) / 100,
        confidence: getConfidenceLevel(calibration, intentType, domain, agent)
    };
}

/**
 * @owner mais_back_worker_one
 * Get confidence level for calibration
 *
 * @param {object} calibration - Calibration factors
 * @param {string} intentType - Intent type
 * @param {string} domain - Domain
 * @param {string} agent - Agent (optional)
 * @returns {string} Confidence level (high, medium, low)
 */
function getConfidenceLevel(calibration, intentType, domain, agent) {
    const minHigh = 10;
    const minMedium = 5;

    const memory = readJson(EXECUTOR_MEMORY_PATH, {});
    if (!memory.effort_tracking) {
        return 'low';
    }

    const records = memory.effort_tracking.filter(r => r.variance !== null);

    const intentSamples = records.filter(r => r.intent_type === intentType).length;
    const domainSamples = records.filter(r => r.domain === domain).length;
    const agentSamples = agent ? records.filter(r => r.agent === agent).length : minHigh;

    if (intentSamples >= minHigh && domainSamples >= minHigh && agentSamples >= minHigh) {
        return 'high';
    }

    if (intentSamples >= minMedium && domainSamples >= minMedium) {
        return 'medium';
    }

    return 'low';
}

/**
 * @owner mais_back_worker_one
 * Get current calibration factors
 *
 * @returns {object} Current calibration factors
 */
function getCalibrationFactors() {
    const memory = readJson(EXECUTOR_MEMORY_PATH, {});
    return memory.calibration_factors || DEFAULT_CALIBRATION;
}

/**
 * @owner mais_back_worker_one
 * Reset calibration to defaults
 *
 * @returns {object} Reset confirmation
 */
function resetCalibration() {
    const memory = readJson(EXECUTOR_MEMORY_PATH, {});
    memory.calibration_factors = {
        ...DEFAULT_CALIBRATION,
        last_calibrated: new Date().toISOString(),
        sample_size: 0
    };
    writeJson(EXECUTOR_MEMORY_PATH, memory);

    return { success: true, message: 'Calibration reset to defaults' };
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
        baseHours: null,
        intentType: null,
        domain: null,
        agent: null,
        minSamples: 10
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
    return ['--calculate', '--apply', '--get', '--reset'].includes(arg);
}

function getCommandFromFlag(arg) {
    const commandMap = {
        '--calculate': 'calculate',
        '--apply': 'apply',
        '--get': 'get',
        '--reset': 'reset'
    };
    return commandMap[arg];
}

function isParameterFlag(arg) {
    return ['--base-hours', '--intent-type', '--domain', '--agent', '--min-samples'].includes(arg);
}

function handleParameter(arg, args, index, parsed) {
    const nextArg = args[index + 1];
    switch (arg) {
        case '--base-hours':
            parsed.baseHours = parseFloat(nextArg);
            break;
        case '--intent-type':
            parsed.intentType = nextArg;
            break;
        case '--domain':
            parsed.domain = nextArg;
            break;
        case '--agent':
            parsed.agent = nextArg;
            break;
        case '--min-samples':
            parsed.minSamples = parseInt(nextArg, 10);
            break;
    }
}

/**
 * Validate command requirements
 */
function validateCommand(command, parsed) {
    if (command === 'apply') {
        if (parsed.baseHours === null || !parsed.intentType || !parsed.domain) {
            console.error('Error: --base-hours, --intent-type, --domain required');
            process.exit(1);
        }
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
        console.error('Error: Specify --calculate, --apply, --get, or --reset');
        process.exit(1);
    }
}

function getCommandExecutor(command) {
    const executors = {
        'calculate': (p) => calculateCalibration(p.minSamples),
        'apply': (p) => applyCalibration(p.baseHours, p.intentType, p.domain, p.agent),
        'get': () => getCalibrationFactors(),
        'reset': () => resetCalibration()
    };
    return executors[command];
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    const parsed = parseArguments(args);

    if (!parsed.command) {
        console.error('Error: Specify --calculate, --apply, --get, or --reset');
        process.exit(1);
    }

    validateCommand(parsed.command, parsed);
    const result = executeCommand(parsed.command, parsed);
}

if (require.main === module) {
    main();
}

module.exports = {
    calculateCalibration,
    applyCalibration,
    getCalibrationFactors,
    getConfidenceLevel,
    resetCalibration
};
