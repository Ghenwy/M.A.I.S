'use strict';
// Fixture for suites/runner-strict.js: reports one failed check and still exits 0.
pass('first check is fine');
fail('second check is broken');
