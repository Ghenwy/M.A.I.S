'use strict';

const { failCheck, requireSuiteKills } = require('./_lib/mutation.js');
const suite = require('./suite.js');

const mutant = process.argv[2];
if (!mutant) failCheck('usage: kills.check.js <mutant>');

requireSuiteKills({ ...suite, mutant });
