#!/usr/bin/env node
/**
 * CASCADE LOGGER - Centralized logging for Cascade v2.0
 *
 * Usage:
 *   const logger = require('./cascade-logger.js');
 *   logger.debug('Scenario detected: session_start');
 *   logger.info('Cache hit for key: xxx');
 *   logger.warn('Module not found: xxx');
 *   logger.error('Failed to load cache');
 *
 * Environment Variables:
 *   CASCADE_VERBOSE: 0=ERROR, 1=WARN, 2=INFO, 3=DEBUG
 *   CASCADE_LOG_FILE: Path to log file (default: .claude/Framework/temp/logs/cascade.log)
 */

const fs = require('fs');
const path = require('path');

// Log levels
const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};

// Current verbosity from environment or default to INFO
let verbosity = parseInt(process.env.CASCADE_VERBOSE) || 2;

// Log file path
const LOG_FILE = process.env.CASCADE_LOG_FILE ||
    path.join(process.cwd(), '.claude/Framework/temp/logs/cascade.log');

// Ensure log directory exists
const logDir = path.dirname(LOG_FILE);
if (!fs.existsSync(logDir)) {
    try {
        fs.mkdirSync(logDir, { recursive: true });
    } catch (e) {
        // Silent fail if cannot create log directory
    }
}

/**
 * Log message if level is enabled
 */
function log(level, message, data = null) {
    const levelValue = LOG_LEVELS[level];

    if (levelValue < verbosity) {
        return; // Skip if level is below verbosity
    }

    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] [${level}] ${message}`;

    // Console output
    if (level === 'ERROR') {
        console.error(logLine);
    } else if (level === 'WARN') {
        console.warn(logLine);
    } else {
        console.log(logLine);
    }

    // File output (always append if log dir exists)
    if (fs.existsSync(logDir)) {
        try {
            const fileLine = data ? `${logLine} ${JSON.stringify(data)}\n` : `${logLine}\n`;
            fs.appendFileSync(LOG_FILE, fileLine);
        } catch (e) {
            // Silent fail if cannot write to log
        }
    }
}

// Export logger functions
module.exports = {
    debug: (msg, data) => log('DEBUG', msg, data),
    info: (msg, data) => log('INFO', msg, data),
    warn: (msg, data) => log('WARN', msg, data),
    error: (msg, data) => log('ERROR', msg, data),

    // Utility functions
    setVerbosity: (level) => { verbosity = level; },
    getVerbosity: () => verbosity,
    getLogFile: () => LOG_FILE
};
