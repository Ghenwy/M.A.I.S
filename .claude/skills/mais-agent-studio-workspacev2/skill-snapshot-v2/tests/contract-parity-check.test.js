'use strict';

const { runContractParityCheck } = require('../runtime/contract-parity-check');

const result = runContractParityCheck();

if (!result.valid) {
  console.error('[FAIL] contract parity check should be valid');
  console.error(JSON.stringify(result, null, 2));
  process.exit(1);
}

console.log('[PASS] contract parity check is valid');
process.exit(0);
