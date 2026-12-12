'use strict';

const STATUS_BY_CODE = {
  MISSING_REQUEST_ID: 400,
  INVALID_AMOUNT: 400,
  REFUND_DECLINED: 402,
  ORDER_NOT_FOUND: 404,
  ORDER_NOT_REFUNDABLE: 409,
  REFUND_EXCEEDS_PAID: 409,
  REQUEST_CONFLICT: 409,
};
const SUCCESS_STATUS_BY_REFUND_STATUS = { completed: 201, pending: 202 };

function sendError(res, error) {
  const code = error && error.code;
  const isKnown = typeof code === 'string' && Object.hasOwn(STATUS_BY_CODE, code);
  if (!isKnown) {
    res.status(500).json({ error: { code: 'INTERNAL', message: 'the refund could not be processed' } });
    return;
  }
  res.status(STATUS_BY_CODE[code]).json({ error: { code, message: error.message } });
}

function createRefundHandler({ refundService }) {
  return async function refundHandler(req, res) {
    try {
      const headers = req.headers || {};
      const body = req.body || {};
      const refund = await refundService.requestRefund({
        orderId: req.params.orderId,
        amountCents: body.amountCents,
        requestId: headers['idempotency-key'],
      });
      const status = SUCCESS_STATUS_BY_REFUND_STATUS[refund.status] || 201;
      const publicRefund = { id: refund.id, status: refund.status, amountCents: refund.amountCents };
      res.status(status).json({ refund: publicRefund });
    } catch (error) {
      sendError(res, error);
    }
  };
}

module.exports = { createRefundHandler };
