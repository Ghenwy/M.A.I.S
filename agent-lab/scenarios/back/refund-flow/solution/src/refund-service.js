'use strict';

const { RefundError } = require('./errors.js');

const GATEWAY_TIMEOUT_MS = 8000;
const PENDING = 'pending';
const COMPLETED = 'completed';
const FAILED = 'failed';
const REFUNDABLE_ORDER_STATUSES = ['paid', 'partially_refunded'];
const COMMITTED_REFUND_STATUSES = [PENDING, COMPLETED];

function assertValidInput({ amountCents, requestId }) {
  const hasRequestId = typeof requestId === 'string' && requestId.trim() !== '';
  if (!hasRequestId) {
    throw new RefundError('MISSING_REQUEST_ID', 'a request id is required');
  }
  const isPositiveInteger = Number.isSafeInteger(amountCents) && amountCents > 0;
  if (!isPositiveInteger) {
    throw new RefundError('INVALID_AMOUNT', 'amountCents must be a positive integer');
  }
}

function sumCents(refunds, statuses) {
  const counted = refunds.filter((refund) => statuses.includes(refund.status));
  return counted.reduce((total, refund) => total + refund.amountCents, 0);
}

/** R2: a request id that already has a record is a repeat of it, or a conflict. */
function repeatOf(existing, { orderId, amountCents }) {
  const sameRequest = existing.orderId === orderId && existing.amountCents === amountCents;
  if (!sameRequest) {
    throw new RefundError('REQUEST_CONFLICT', 'this request id was used for another refund');
  }
  return { refund: existing, order: null, isRepeat: true };
}

function createRefundService({ store, gateway }) {
  /** R2 to R5, run while the lock of the order is held. */
  async function reserveRefund({ orderId, amountCents, requestId }) {
    const existing = await store.findRefundByRequestId(requestId);
    if (existing) return repeatOf(existing, { orderId, amountCents });

    const order = await store.getOrder(orderId);
    if (!order) {
      throw new RefundError('ORDER_NOT_FOUND', 'the order does not exist');
    }
    if (!REFUNDABLE_ORDER_STATUSES.includes(order.status)) {
      throw new RefundError('ORDER_NOT_REFUNDABLE', 'the order cannot be refunded in its current status');
    }

    const refunds = await store.listRefunds(orderId);
    const committedCents = sumCents(refunds, COMMITTED_REFUND_STATUSES);
    if (committedCents + amountCents > order.paidCents) {
      throw new RefundError('REFUND_EXCEEDS_PAID', 'the refunds of the order would exceed what was paid');
    }

    const fields = {
      orderId,
      requestId,
      amountCents,
      status: PENDING,
      gatewayKey: `refund:${orderId}:${requestId}`,
      gatewayRefundId: null,
    };
    let refund;
    try {
      refund = await store.createRefund(fields);
    } catch (error) {
      if (!error || error.code !== 'DUPLICATE_REQUEST') throw error;
      // The lock is per order: a request for another order can take this request id first.
      const winner = await store.findRefundByRequestId(requestId);
      if (!winner) throw error;
      return repeatOf(winner, { orderId, amountCents });
    }
    return { refund, order, isRepeat: false };
  }

  async function settleOrderStatus(orderId) {
    const order = await store.getOrder(orderId);
    const refunds = await store.listRefunds(orderId);
    const refundedCents = sumCents(refunds, [COMPLETED]);
    const nextStatus = refundedCents >= order.paidCents ? 'refunded' : 'partially_refunded';
    await store.updateOrderStatus(orderId, nextStatus);
  }

  async function requestRefund({ orderId, amountCents, requestId }) {
    assertValidInput({ amountCents, requestId });

    const reserve = () => reserveRefund({ orderId, amountCents, requestId });
    const reservation = await store.withOrderLock(orderId, reserve);
    if (reservation.isRepeat) return reservation.refund;

    const { refund, order } = reservation;
    const gatewayRequest = {
      orderId,
      amountCents,
      currency: order.currency,
      idempotencyKey: refund.gatewayKey,
    };

    let gatewayResult;
    try {
      // Outside the lock on purpose (R6): pending records already hold the ceiling.
      gatewayResult = await gateway.refund(gatewayRequest, { timeout: GATEWAY_TIMEOUT_MS });
    } catch (error) {
      if (error && error.code === 'DECLINED') {
        await store.updateRefund(refund.id, { status: FAILED });
        throw new RefundError('REFUND_DECLINED', 'the payment gateway declined the refund', { cause: error });
      }
      // Unknown outcome: the money may have moved. The reconcile job settles it.
      return refund;
    }

    const completedRefund = await store.updateRefund(refund.id, {
      status: COMPLETED,
      gatewayRefundId: gatewayResult.gatewayRefundId,
    });
    const settle = () => settleOrderStatus(orderId);
    await store.withOrderLock(orderId, settle);
    return completedRefund;
  }

  return { requestRefund };
}

module.exports = { createRefundService };
