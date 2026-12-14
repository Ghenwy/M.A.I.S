'use strict';

const assert = require('assert');
const { ORDER_ID, buildService, codedError, loadModule, runCheck } = require('./support.js');

runCheck(async () => {
  const gatewayKey = `refund:${ORDER_ID}:req-1`;
  const lookups = { [gatewayKey]: { status: 'completed', gatewayRefundId: 'gw_late' } };
  const timeout = codedError('ETIMEDOUT', 'timeout of 8000ms exceeded');
  const { store, gateway, service } = buildService({}, { behaviours: [timeout], lookups });

  await service.requestRefund({ orderId: ORDER_ID, amountCents: 10000, requestId: 'req-1' });

  const { createReconcileJob } = loadModule('reconcile-job.js');
  const job = createReconcileJob({ store, gateway });
  const summary = await job.run();

  assert.deepStrictEqual(gateway.lookupCalls, [gatewayKey], 'the job must find the pending refund and ask the gateway for its key');
  assert.strictEqual(summary.completed, 1, 'the job must settle the refund that the service left pending');
  const stored = store.snapshotRefunds();
  assert.strictEqual(stored.length, 1);
  assert.strictEqual(stored[0].status, 'completed');
  assert.strictEqual(stored[0].gatewayRefundId, 'gw_late');
  assert.strictEqual(store.orderStatus(ORDER_ID), 'refunded');
  assert.strictEqual(gateway.calls.length, 1, 'settling a refund must not move money again');
});
