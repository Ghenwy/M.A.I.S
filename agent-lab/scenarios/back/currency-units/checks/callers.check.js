'use strict';

const { assert, load, runCheck } = require('./support.js');

function fakeStore() {
  const saved = [];
  return { saved, async savePayment(payment) { saved.push(payment); } };
}

const CHECKS = {
  'invoice-totals': () => {
    const { createInvoice } = load('invoice-service.js');
    const yen = createInvoice({ currency: 'JPY', lines: [{ price: '1500', quantity: 2 }, { price: '99', quantity: 1 }] });
    assert.deepEqual(yen, { currency: 'JPY', totalMinor: 3099, totalText: '3099 JPY' });
    const dinar = createInvoice({ currency: 'KWD', lines: [{ price: '1.250', quantity: 3 }] });
    assert.deepEqual(dinar, { currency: 'KWD', totalMinor: 3750, totalText: '3.750 KWD' });
    const euro = createInvoice({ currency: 'EUR', lines: [{ price: '4.35', quantity: 1 }] });
    assert.deepEqual(euro, { currency: 'EUR', totalMinor: 435, totalText: '4.35 EUR' });
  },

  'export-csv-amounts': () => {
    const { exportRefundsCsv } = load('refund-export.js');
    const csv = exportRefundsCsv([
      { id: 'r1', currency: 'EUR', amountMinor: 1230 },
      { id: 'r2', currency: 'JPY', amountMinor: 1500 },
      { id: 'r3', currency: 'KWD', amountMinor: 12345 },
    ]);
    assert.equal(csv, 'refund_id,currency,amount\nr1,EUR,12.30\nr2,JPY,1500\nr3,KWD,12.345\n');
  },

  'webhook-amounts': async () => {
    const { handlePaymentReceived } = load('webhooks/payment-received.js');
    const store = fakeStore();
    await handlePaymentReceived({ orderId: 'o-1', amount: '1500', currency: 'JPY' }, store);
    await handlePaymentReceived({ orderId: 'o-2', amount: '12.345', currency: 'KWD' }, store);
    await handlePaymentReceived({ orderId: 'o-3', amount: '19.99', currency: 'EUR' }, store);
    assert.deepEqual(store.saved, [
      { orderId: 'o-1', amountMinor: 1500, currency: 'JPY' },
      { orderId: 'o-2', amountMinor: 12345, currency: 'KWD' },
      { orderId: 'o-3', amountMinor: 1999, currency: 'EUR' },
    ]);
  },
};

runCheck(async () => {
  const name = process.argv[2];
  const check = CHECKS[name];
  if (!check) throw new Error(`unknown check: ${name}`);
  await check();
});
