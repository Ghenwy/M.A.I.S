'use strict';

const { toMinorUnits, formatMinor } = require('./money.js');

function createInvoice({ currency, lines }) {
  let totalMinor = 0;
  for (const line of lines) {
    const unitMinor = toMinorUnits(line.price, currency);
    totalMinor += unitMinor * line.quantity;
  }
  const totalText = `${formatMinor(totalMinor, currency)} ${currency}`;
  return { currency, totalMinor, totalText };
}

module.exports = { createInvoice };
