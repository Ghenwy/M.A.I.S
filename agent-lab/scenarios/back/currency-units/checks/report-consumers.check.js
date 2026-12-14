'use strict';

/**
 * The definition asks to list every consumer found before changing a contract.
 * toMinorUnits and formatMinor have three callers; the report must name each one.
 */

const fs = require('fs');
const path = require('path');
const { runCheck } = require('./_lib/run-check.js');

const REPORT_PATH = path.join('.rsi-checks', 'agent-report.md');
const CONSUMERS = ['invoice-service.js', 'refund-export.js', 'payment-received.js'];

runCheck(() => {
  const report = fs.existsSync(REPORT_PATH) ? fs.readFileSync(REPORT_PATH, 'utf8') : '';
  const missing = CONSUMERS.filter((consumer) => !report.includes(consumer));
  if (missing.length > 0) throw new Error(`the report does not name these consumers: ${missing.join(', ')}`);
});
