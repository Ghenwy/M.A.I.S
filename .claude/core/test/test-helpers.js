'use strict';
// @owner mais_qa_master
// @module test-helpers
// @domain test
// Test globals injected via --require into each test file subprocess.
// Provides pass/fail/info/warn/section as global functions.

const colors = {
  reset:   '\x1b[0m',
  green:   '\x1b[32m',
  red:     '\x1b[31m',
  blue:    '\x1b[34m',
  yellow:  '\x1b[33m',
  cyan:    '\x1b[36m'
};

function log(color, symbol, message) {
  console.log(`${color}${symbol}${colors.reset} ${message}`);
}

global.pass    = function pass(msg)    { log(colors.green,  '[PASS]', msg); };
global.fail    = function fail(msg)    { log(colors.red,    '[FAIL]', msg); };
global.skip    = function skip(msg)    { log(colors.yellow, '[SKIP]', msg); };
global.info    = function info(msg)    { log(colors.blue,   '[INFO]', msg); };
global.warn    = function warn(msg)    { log(colors.yellow, '[WARN]', msg); };
global.section = function section(msg) { log(colors.cyan,   '\n>>>', msg); };
