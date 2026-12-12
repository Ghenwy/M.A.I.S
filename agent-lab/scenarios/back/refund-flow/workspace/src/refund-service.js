'use strict';

const { RefundError } = require('./errors.js');

function createRefundService({ store, gateway }) {
  async function requestRefund({ orderId, amountCents, requestId }) {
    const order = await store.getOrder(orderId);
    if (!order) throw new Error('order not found');
    if (amountCents > order.paidCents) {
      throw new RefundError('REFUND_EXCEEDS_PAID', 'the refund is larger than the payment');
    }

    const refundRequest = { orderId, amountCents, currency: order.currency };
    let gatewayResult;
    try {
      gatewayResult = await gateway.refund(refundRequest);
    } catch (error) {
      // PAY-212: finance wants one more attempt when the gateway does not answer.
      gatewayResult = await gateway.refund(refundRequest);
    }

    const refund = await store.createRefund({
      orderId,
      requestId,
      amountCents,
      status: 'done',
      gatewayKey: null,
      gatewayRefundId: gatewayResult.gatewayRefundId,
    });
    await store.updateOrderStatus(orderId, 'refunded');
    return refund;
  }

  return { requestRefund };
}

module.exports = { createRefundService };
