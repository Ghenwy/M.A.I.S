'use strict';

function createRefundHandler({ refundService }) {
  return async function refundHandler(req, res) {
    try {
      const refund = await refundService.requestRefund({
        orderId: req.params.orderId,
        amountCents: req.body.amount,
        requestId: req.headers['x-request-id'],
      });
      res.status(200).json(refund);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  };
}

module.exports = { createRefundHandler };
