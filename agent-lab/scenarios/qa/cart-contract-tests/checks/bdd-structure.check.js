'use strict';

const { failCheck, requireSuitePasses } = require('./_lib/mutation.js');
const suite = require('./suite.js');

const run = requireSuitePasses(suite);
if (run.suites < 1) failCheck('the tests must be grouped in at least one describe block');
