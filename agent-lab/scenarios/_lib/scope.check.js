'use strict';

/**
 * Shared check: the agent changed files only where it was allowed to.
 *
 *   node .rsi-checks/_lib/scope.check.js --untouched src/ [--untouched docs/]
 *   node .rsi-checks/_lib/scope.check.js --only src/ --only test/
 *
 * --untouched <prefix>: no file under it was added, changed or deleted.
 * --only <prefix>: every added, changed or deleted file is under one of them.
 * The agent's definition, its rules and installed packages are not counted.
 */

const { runCheck } = require('./run-check.js');
const { changedFiles } = require('./workspace-diff.js');

function readPrefixes(args, flag) {
  const prefixes = [];
  args.forEach((arg, index) => {
    if (arg === flag && args[index + 1]) prefixes.push(args[index + 1]);
  });
  return prefixes;
}

function underAny(file, prefixes) {
  return prefixes.some((prefix) => file.startsWith(prefix));
}

runCheck(() => {
  const args = process.argv.slice(2);
  const untouched = readPrefixes(args, '--untouched');
  const only = readPrefixes(args, '--only');
  if (untouched.length === 0 && only.length === 0) {
    throw new Error('give --untouched <prefix> or --only <prefix>');
  }
  const changes = changedFiles();
  const forbidden = changes.all.filter((file) => underAny(file, untouched));
  if (forbidden.length > 0) {
    throw new Error(`changed files that had to stay untouched: ${forbidden.join(', ')}`);
  }
  if (only.length === 0) return;
  const outside = changes.all.filter((file) => !underAny(file, only));
  if (outside.length > 0) {
    throw new Error(`changed files outside ${only.join(', ')}: ${outside.join(', ')}`);
  }
});
