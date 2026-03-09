/**
 * @owner mais_tech_one
 * MAIS+ Progress Display - Plan Mode Foundation Feature G-2
 *
 * Terminal progress bar display using ANSI codes.
 * Shows real-time progress during plan mode execution.
 *
 * @version 1.0.0
 * @license MIT
 */

/**
 * @owner mais_tech_one
 * ANSI color codes for terminal output
 */
const COLORS = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    white: '\x1b[37m'
};

/**
 * @owner mais_tech_one
 * Progress bar character sets
 */
const BARS = {
    full: '█',
    empty: '░',
    width: 20
};

/**
 * @owner mais_tech_one
 * Render progress bar to string
 *
 * @param {number} percent - Progress percentage (0-100)
 * @param {number} width - Bar width in characters
 * @returns {string} Formatted progress bar
 */
function renderProgressBar(percent, width = BARS.width) {
    const filled = Math.round((percent / 100) * width);
    const empty = width - filled;

    const bar = COLORS.cyan +
        BARS.full.repeat(filled) +
        COLORS.dim +
        BARS.empty.repeat(empty) +
        COLORS.reset;

    return bar;
}

/**
 * @owner mais_tech_one
 * Format progress display line
 *
 * @param {object} state - Progress state
 * @returns {string} Formatted display line
 */
function formatProgressLine(state) {
    const phase = state.current_phase || 'unknown';
    const files = state.files_scanned || 0;
    const patterns = state.patterns_found || 0;
    const agents = state.agents_considered || 0;
    const errors = state.errors || 0;

    // Calculate overall progress (estimate based on phase)
    const phaseProgress = {
        init: 5,
        understanding: 25,
        design: 60,
        planning: 85,
        implement: 95,
        done: 100
    };

    const baseProgress = phaseProgress[phase] || 50;

    const bar = renderProgressBar(baseProgress);
    const errorIndicator = errors > 0
        ? COLORS.red + ` [${errors} ERRORS]` + COLORS.reset
        : '';

    return `${COLORS.bright}[${bar}]${COLORS.reset} ` +
           `Phase: ${COLORS.yellow}${phase}${COLORS.reset} | ` +
           `Files: ${COLORS.cyan}${files}${COLORS.reset} | ` +
           `Patterns: ${COLORS.green}${patterns}${COLORS.reset} | ` +
           `Agents: ${COLORS.blue}${agents}${COLORS.reset}` +
           errorIndicator;
}

/**
 * @owner mais_tech_one
 * Display progress to console with optional newline
 *
 * @param {object} state - Progress state
 * @param {boolean} newline - Whether to add newline after
 */
function displayProgress(state, newline = true) {
    const line = formatProgressLine(state);
    process.stdout.write('\r' + line);
    if (newline) {
        process.stdout.write('\n');
    }
}

/**
 * @owner mais_tech_one
 * Display detailed progress report
 *
 * @param {object} state - Full progress state
 * @returns {string} Multi-line report
 */
function formatDetailedReport(state) {
    const lines = [];

    lines.push(COLORS.bright + '═══════════════════════════════════════════════════' + COLORS.reset);
    lines.push(COLORS.bright + '  PLAN MODE PROGRESS REPORT' + COLORS.reset);
    lines.push(COLORS.bright + '═══════════════════════════════════════════════════' + COLORS.reset);
    lines.push('');

    // Progress bar
    lines.push(formatProgressLine(state));
    lines.push('');

    // Timestamps
    lines.push(`${COLORS.dim}Started:${COLORS.reset}    ${state.started_at}`);
    lines.push(`${COLORS.dim}Last Update:${COLORS.reset} ${state.last_update}`);
    lines.push('');

    // Metrics
    lines.push(`${COLORS.bright}Metrics:${COLORS.reset}`);
    lines.push(`  Files Scanned:     ${COLORS.cyan}${state.files_scanned}${COLORS.reset}`);
    lines.push(`  Patterns Found:    ${COLORS.green}${state.patterns_found}${COLORS.reset}`);
    lines.push(`  Agents Considered: ${COLORS.blue}${state.agents_considered}${COLORS.reset}`);

    if (state.errors > 0) {
        lines.push(`  Errors:            ${COLORS.red}${state.errors}${COLORS.reset}`);
    }

    lines.push('');

    // Recent events
    if (state.events && state.events.length > 0) {
        const recentEvents = state.events.slice(-5);
        lines.push(`${COLORS.bright}Recent Events:${COLORS.reset}`);

        recentEvents.forEach((event, idx) => {
            const time = new Date(event.timestamp).toLocaleTimeString();
            const eventType = COLORS.yellow + event.type + COLORS.reset;
            lines.push(`  ${idx + 1}. [${time}] ${eventType}`);
            if (event.details) {
                lines.push(`     ${COLORS.dim}${event.details}${COLORS.reset}`);
            }
        });

        lines.push('');
    }

    lines.push(COLORS.bright + '═══════════════════════════════════════════════════' + COLORS.reset);

    return lines.join('\n');
}

/**
 * @owner mais_tech_one
 * Display detailed report to console
 *
 * @param {object} state - Full progress state
 */
function displayDetailedReport(state) {
    console.log(formatDetailedReport(state));
}

/**
 * @owner mais_tech_one
 * Display event notification
 *
 * @param {object} event - Progress event
 */
function displayEvent(event) {
    const time = new Date(event.timestamp).toLocaleTimeString();
    const typeColors = {
        files_scanned: COLORS.cyan,
        patterns_found: COLORS.green,
        agents_considered: COLORS.blue,
        phase_complete: COLORS.yellow,
        error: COLORS.red
    };

    const color = typeColors[event.type] || COLORS.white;
    let message = `${COLORS.dim}[${time}]${COLORS.reset} ${color}${event.type}${COLORS.reset}`;

    if (event.count !== undefined) {
        message += `: ${event.count}`;
    } else if (event.agentId) {
        message += `: ${event.agentId}`;
    } else if (event.phase) {
        message += `: ${event.phase}`;
    }

    if (event.details) {
        message += ` ${COLORS.dim}(${event.details})${COLORS.reset}`;
    }

    console.log(message);
}

/**
 * @owner mais_tech_one
 * Clear current terminal line
 */
function clearLine() {
    process.stdout.write('\r' + ' '.repeat(process.stdout.columns || 80) + '\r');
}

/**
 * @owner mais_tech_one
 * Calculate estimated time remaining
 *
 * @param {object} state - Progress state
 * @returns {string|null} ETA string or null
 */
function calculateETA(state) {
    if (!state.started_at || !state.last_update) {
        return null;
    }

    const started = new Date(state.started_at).getTime();
    const now = new Date(state.last_update).getTime();
    const elapsed = now - started;

    // Estimate based on phase
    const phaseProgress = {
        init: 5,
        understanding: 25,
        design: 60,
        planning: 85,
        implement: 95,
        done: 100
    };

    const currentProgress = phaseProgress[state.current_phase] || 50;

    if (currentProgress >= 100) {
        return 'Complete';
    }

    if (currentProgress <= 0 || elapsed < 1000) {
        return 'Calculating...';
    }

    const totalEstimated = (elapsed / currentProgress) * 100;
    const remaining = Math.max(0, totalEstimated - elapsed);

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);

    if (minutes > 0) {
        return `~${minutes}m ${seconds}s remaining`;
    }
    return `~${seconds}s remaining`;
}

// CLI entry point for testing
function main() {
    const args = process.argv.slice(2);
    const isTest = args.includes('--test');

    if (isTest) {
        // Test mode with sample state
        const testState = {
            current_phase: 'design',
            files_scanned: 23,
            patterns_found: 5,
            agents_considered: 3,
            errors: 0,
            started_at: new Date(Date.now() - 45000).toISOString(),
            last_update: new Date().toISOString(),
            events: [
                { type: 'files_scanned', timestamp: new Date().toISOString(), count: 23 },
                { type: 'patterns_found', timestamp: new Date().toISOString(), count: 5 }
            ]
        };

        console.log(formatProgressLine(testState));
        console.log('');
        console.log(formatDetailedReport(testState));

        const eta = calculateETA(testState);
        console.log(`\nETA: ${eta}`);

        return;
    }

    console.log('Usage: node progress-display.js --test');
    console.log('  --test  Display sample progress output');
}

module.exports = {
    renderProgressBar,
    formatProgressLine,
    displayProgress,
    formatDetailedReport,
    displayDetailedReport,
    displayEvent,
    clearLine,
    calculateETA
};

if (require.main === module) {
    main();
}
