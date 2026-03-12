#!/usr/bin/env node
'use strict';
/**
 * @owner mais_qa_one
 * Compatibility wrapper for the token-audit CLI.
 */

const path = require('path');
const { spawnSync } = require('child_process');

const target = path.join(__dirname, '..', 'token-audit', 'token-audit.js');
const result = spawnSync(process.execPath, [target, ...process.argv.slice(2)], {
  cwd: process.cwd(),
  stdio: 'inherit'
});

if (result.error) {
  console.error(`TOKEN-AUDIT-WRAPPER-FAILED: ${result.error.message}`);
  process.exit(3);
}

process.exit(result.status === null ? 3 : result.status);
