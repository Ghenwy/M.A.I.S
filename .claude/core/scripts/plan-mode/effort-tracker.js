'use strict';
/**
 * @owner mais_back_worker_one
 * MAIS+ Effort Tracking System
 * MR-4: Effort Estimation Refinement
 *
 * Tracks estimated vs actual time for plans, computes variance,
 * and records data for calibration analysis.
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

/**
 * @owner mais_back_worker_one
 * Record estimated effort for a plan
 *
 * @param {string} planId - Plan identifier
 * @param {string} intentType - Type of intent (create, fix, refactor, etc.)
 * @param {string} domain - Domain (frontend, backend, qa, etc.)
 * @param {string} agent - Agent assigned
 * @param {number} estimatedHours - Estimated time in hours
 * @returns {object} Success status
 */
function recordEstimation(planId, intentType, domain, agent, estimatedHours) {
    if (!planId || !intentType || !domain || !agent) {
        throw new Error('EFFORT-001: Missing required fields (planId, intentType, domain, agent)');
    }

    if (typeof estimatedHours !== 'number' || estimatedHours <= 0) {
        throw new Error('EFFORT-002: estimatedHours must be positive number');
    }

    const memory = readJson(getMemoryPath(), {});

    if (!memory.effort_tracking) {
        memory.effort_tracking = [];
    }

    const record = {
        plan_id: planId,
        intent_type: intentType,
        domain: domain,
        agent: agent,
        estimated_hours: estimatedHours,
        actual_hours: null,
        variance: null,
        phase_timings: {
            understanding: null,
            design: null,
            review: null,
            execution: null
        },
        recorded_at: new Date().toISOString()
    };

    memory.effort_tracking.push(record);
    writeJson(getMemoryPath(), memory);

    return { success: true, record_id: `${planId}-${Date.now()}` };
}

/**
 * @owner mais_back_worker_one
 * Record actual effort for a completed plan
 *
 * @param {string} planId - Plan identifier
 * @param {number} actualHours - Actual time spent in hours
 * @param {object} phaseTimings - Optional breakdown by phase
 * @returns {object} Success status with variance
 */
function recordActual(planId, actualHours, phaseTimings = {}) {
    if (!planId) {
        throw new Error('EFFORT-003: planId required');
    }

    if (typeof actualHours !== 'number' || actualHours < 0) {
        throw new Error('EFFORT-004: actualHours must be non-negative number');
    }

    const memory = readJson(getMemoryPath(), {});

    if (!memory.effort_tracking || !Array.isArray(memory.effort_tracking)) {
        throw new Error('EFFORT-005: No effort tracking data found');
    }

    const record = memory.effort_tracking.find(r => r.plan_id === planId && r.actual_hours === null);

    if (!record) {
        throw new Error(`EFFORT-006: No pending estimation found for plan ${planId}`);
    }

    record.actual_hours = actualHours;
    record.variance = (actualHours - record.estimated_hours) / record.estimated_hours;

    if (phaseTimings.understanding !== undefined) {
        record.phase_timings.understanding = phaseTimings.understanding;
    }
    if (phaseTimings.design !== undefined) {
        record.phase_timings.design = phaseTimings.design;
    }
    if (phaseTimings.review !== undefined) {
        record.phase_timings.review = phaseTimings.review;
    }
    if (phaseTimings.execution !== undefined) {
        record.phase_timings.execution = phaseTimings.execution;
    }

    writeJson(getMemoryPath(), memory);

    return {
        success: true,
        variance: record.variance,
        estimated_hours: record.estimated_hours,
        actual_hours: actualHours
    };
}

/**
 * @owner mais_back_worker_one
 * Get variance for a specific plan
 *
 * @param {string} planId - Plan identifier
 * @returns {object|null} Variance data or null if not found
 */
function getVariance(planId) {
    if (!planId) {
        throw new Error('EFFORT-007: planId required');
    }

    const memory = readJson(getMemoryPath(), {});

    if (!memory.effort_tracking) {
        return null;
    }

    const record = memory.effort_tracking.find(r => r.plan_id === planId);

    if (!record || record.variance === null) {
        return null;
    }

    return {
        plan_id: planId,
        variance: record.variance,
        estimated_hours: record.estimated_hours,
        actual_hours: record.actual_hours,
        intent_type: record.intent_type,
        domain: record.domain,
        agent: record.agent
    };
}

/**
 * @owner mais_back_worker_one
 * Get all effort records for analysis
 *
 * @param {object} filters - Optional filters {intent_type, domain, agent}
 * @returns {array} Filtered effort records
 */
function getEffortRecords(filters = {}) {
    const memory = readJson(getMemoryPath(), {});

    if (!memory.effort_tracking) {
        return [];
    }

    let records = memory.effort_tracking;

    if (filters.intent_type) {
        records = records.filter(r => r.intent_type === filters.intent_type);
    }
    if (filters.domain) {
        records = records.filter(r => r.domain === filters.domain);
    }
    if (filters.agent) {
        records = records.filter(r => r.agent === filters.agent);
    }

    return records;
}

/**
 * @owner mais_back_worker_one
 * Calculate overall variance statistics
 *
 * @returns {object} Variance statistics
 */
function getVarianceStats() {
    const records = getEffortRecords();
    const completed = records.filter(r => r.variance !== null);

    if (completed.length === 0) {
        return {
            sample_size: 0,
            avg_variance: 0,
            max_variance: 0,
            min_variance: 0,
            under_estimate_count: 0,
            over_estimate_count: 0
        };
    }

    const variances = completed.map(r => r.variance);
    const avgVariance = variances.reduce((a, b) => a + b, 0) / variances.length;
    const maxVariance = Math.max(...variances);
    const minVariance = Math.min(...variances);
    const underEstimate = completed.filter(r => r.variance > 0).length;
    const overEstimate = completed.filter(r => r.variance < 0).length;

    return {
        sample_size: completed.length,
        avg_variance: avgVariance,
        max_variance: maxVariance,
        min_variance: minVariance,
        under_estimate_count: underEstimate,
        over_estimate_count: overEstimate
    };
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
        planId: null,
        intentType: null,
        domain: null,
        agent: null,
        hours: null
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
    return ['--record-estimate', '--record-actual', '--get-variance', '--stats'].includes(arg);
}

function getCommandFromFlag(arg) {
    const commandMap = {
        '--record-estimate': 'estimate',
        '--record-actual': 'actual',
        '--get-variance': 'variance',
        '--stats': 'stats'
    };
    return commandMap[arg];
}

function isParameterFlag(arg) {
    return ['--plan-id', '--intent-type', '--domain', '--agent', '--hours'].includes(arg);
}

function handleParameter(arg, args, index, parsed) {
    const nextArg = args[index + 1];
    switch (arg) {
        case '--plan-id':
            parsed.planId = nextArg;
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
        case '--hours':
            parsed.hours = parseFloat(nextArg);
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
        'estimate': validateEstimateCommand,
        'actual': validateActualCommand,
        'variance': validateVarianceCommand
    };
    return validators[command];
}

function validateEstimateCommand(parsed) {
    if (!parsed.planId || !parsed.intentType || !parsed.domain || !parsed.agent || parsed.hours === null) {
        console.error('Error: --plan-id, --intent-type, --domain, --agent, --hours required');
        process.exit(1);
    }
}

function validateActualCommand(parsed) {
    if (!parsed.planId || parsed.hours === null) {
        console.error('Error: --plan-id, --hours required');
        process.exit(1);
    }
}

function validateVarianceCommand(parsed) {
    if (!parsed.planId) {
        console.error('Error: --plan-id required');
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
        console.error('Error: Specify --record-estimate, --record-actual, --get-variance, or --stats');
        process.exit(1);
    }
}

function getCommandExecutor(command) {
    const executors = {
        'estimate': (p) => recordEstimation(p.planId, p.intentType, p.domain, p.agent, p.hours),
        'actual': (p) => recordActual(p.planId, p.hours),
        'variance': (p) => getVariance(p.planId),
        'stats': () => getVarianceStats()
    };
    return executors[command];
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    const parsed = parseArguments(args);

    if (!parsed.command) {
        console.error('Error: Specify --record-estimate, --record-actual, --get-variance, or --stats');
        process.exit(1);
    }

    validateCommand(parsed.command, parsed);
    const result = executeCommand(parsed.command, parsed);
}

if (require.main === module) {
    main();
}

module.exports = {
    recordEstimation,
    recordActual,
    getVariance,
    getEffortRecords,
    getVarianceStats
};
