'use strict';

const { toMinorUnits } = require('../money.js');

// The payment provider posts { orderId, amount: "<decimal string>", currency }.
async function handlePaymentReceived(payload, store) {
  const amountMinor = toMinorUnits(payload.amount, payload.currency);
  await store.savePayment({ orderId: payload.orderId, amountMinor, currency: payload.currency });
  return { status: 'recorded', amountMinor };
}

module.exports = { handlePaymentReceived };
