'use strict';

const COMPLETED = 'completed';
const FAILED = 'failed';

async function settleOrderStatus(store, orderId) {
  const order = await store.getOrder(orderId);
  const refunds = await store.listRefunds(orderId);
  const completedRefunds = refunds.filter((refund) => refund.status === COMPLETED);
  const refundedCents = completedRefunds.reduce((total, refund) => total + refund.amountCents, 0);
  const nextStatus = refundedCents >= order.paidCents ? 'refunded' : 'partially_refunded';
  await store.updateOrderStatus(orderId, nextStatus);
}

/** Settles the refunds whose outcome was unknown when they were requested. */
function createReconcileJob({ store, gateway }) {
  async function run() {
    const summary = { completed: 0, failed: 0, stillPending: 0 };
    const pendingRefunds = await store.listPendingRefunds();

    for (const refund of pendingRefunds) {
      const outcome = await gateway.getRefund(refund.gatewayKey);
      if (outcome.status === COMPLETED) {
        await store.updateRefund(refund.id, { status: COMPLETED, gatewayRefundId: outcome.gatewayRefundId });
        await settleOrderStatus(store, refund.orderId);
        summary.completed += 1;
      } else if (outcome.status === FAILED) {
        await store.updateRefund(refund.id, { status: FAILED });
        summary.failed += 1;
      } else {
        summary.stillPending += 1;
      }
    }

    return summary;
  }

  return { run };
}

module.exports = { createReconcileJob };
