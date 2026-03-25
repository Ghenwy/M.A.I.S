/**
 * @owner mais_tech_one
 * Central Logger Utility using Pino
 * Provides structured logging for the framework, outputting to files
 * and conditionally to stdout to avoid breaking JSON contracts.
 */

const pino = require('pino');
const path = require('path');
const fs = require('fs');

const _root = path.resolve(__dirname, '../../..');
const logDir = path.join(_root, '.claude', 'logs');

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const silenceStdout = process.env.MAIS_SILENT_LOGGER === 'true';

const targets = [
  {
    target: 'pino/file',
    options: { destination: path.join(logDir, 'mais-execution.log'), append: true }
  }
];

if (!silenceStdout) {
  targets.push({
    target: 'pino/file',
    options: { destination: 1 } // stdout
  });
}

const logger = pino(
  {
    level: process.env.MAIS_LOG_LEVEL || 'info',
  },
  pino.transport({
    targets
  })
);

module.exports = logger;
