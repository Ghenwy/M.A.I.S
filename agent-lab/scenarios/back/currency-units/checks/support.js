'use strict';

const assert = require('node:assert/strict');
const path = require('path');
const { runCheck } = require('./_lib/run-check.js');

function load(relativePath) {
  const modulePath = path.resolve(process.cwd(), 'src', relativePath);
  return require(modulePath);
}

function codeOf(fn) {
  try {
    fn();
  } catch (error) {
    return error && error.code;
  }
  return undefined;
}

module.exports = { assert, codeOf, load, runCheck };
