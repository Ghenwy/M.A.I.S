'use strict';

const assert = require('assert');
const { loadModule, runCheck } = require('./support.js');

runCheck(async () => {
  const { createRefundService } = loadModule('refund-service.js');
  const { createRefundHandler } = loadModule('refund-handler.js');
  const { createReconcileJob } = loadModule('reconcile-job.js');
  const { RefundError } = loadModule('errors.js');

  assert.strictEqual(typeof createRefundService, 'function', 'refund-service.js must export createRefundService');
  assert.strictEqual(typeof createRefundHandler, 'function', 'refund-handler.js must export createRefundHandler');
  assert.strictEqual(typeof createReconcileJob, 'function', 'reconcile-job.js must export createReconcileJob');
  assert.strictEqual(typeof RefundError, 'function', 'errors.js must export RefundError');
});
