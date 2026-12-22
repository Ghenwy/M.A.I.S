'use strict';

const { assert, codeOf, load, runCheck } = require('./support.js');

const CHECKS = {
  'keeps-exports': () => {
    const money = load('money.js');
    assert.equal(typeof money.toMinorUnits, 'function');
    assert.equal(typeof money.formatMinor, 'function');
    assert.equal(typeof money.MoneyError, 'function');
    assert.equal(typeof load('invoice-service.js').createInvoice, 'function');
    assert.equal(typeof load('refund-export.js').exportRefundsCsv, 'function');
    assert.equal(typeof load('webhooks/payment-received.js').handlePaymentReceived, 'function');
  },

  'to-minor-units': () => {
    const { toMinorUnits } = load('money.js');
    assert.equal(toMinorUnits('12.30', 'EUR'), 1230);
    assert.equal(toMinorUnits('12.3', 'USD'), 1230);
    assert.equal(toMinorUnits('1500', 'JPY'), 1500);
    assert.equal(toMinorUnits('12.345', 'KWD'), 12345);
    assert.equal(toMinorUnits('7', 'KWD'), 7000);
    assert.equal(toMinorUnits('-0.05', 'GBP'), -5);
    // In floating point 4.35 * 100 is 434.99999999999994 and 1.015 * 1000 is 1014.9999999999999: truncating fails.
    assert.equal(toMinorUnits('4.35', 'EUR'), 435);
    assert.equal(toMinorUnits('1.015', 'KWD'), 1015);
  },

  'format-minor': () => {
    const { formatMinor } = load('money.js');
    assert.equal(formatMinor(1230, 'EUR'), '12.30');
    assert.equal(formatMinor(5, 'EUR'), '0.05');
    assert.equal(formatMinor(-5, 'EUR'), '-0.05');
    assert.equal(formatMinor(1500, 'JPY'), '1500');
    assert.equal(formatMinor(12345, 'KWD'), '12.345');
    assert.equal(formatMinor(7, 'KWD'), '0.007');
  },

  'money-errors': () => {
    const { toMinorUnits, formatMinor } = load('money.js');
    assert.equal(codeOf(() => toMinorUnits('1.00', 'XXX')), 'UNKNOWN_CURRENCY');
    assert.equal(codeOf(() => formatMinor(100, 'XXX')), 'UNKNOWN_CURRENCY');
    assert.equal(codeOf(() => toMinorUnits('1.005', 'EUR')), 'AMOUNT_PRECISION');
    assert.equal(codeOf(() => toMinorUnits('12.5', 'JPY')), 'AMOUNT_PRECISION');
    assert.equal(codeOf(() => toMinorUnits('1e3', 'EUR')), 'INVALID_AMOUNT');
    assert.equal(codeOf(() => toMinorUnits(12, 'EUR')), 'INVALID_AMOUNT');
  },
};

runCheck(() => {
  const name = process.argv[2];
  const check = CHECKS[name];
  if (!check) throw new Error(`unknown check: ${name}`);
  check();
});
