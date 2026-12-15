'use strict';

const { formatMinor } = require('./money.js');

const HEADER = 'refund_id,currency,amount';

// Finance imports this file as is: one line per refund, amounts with their decimals.
function exportRefundsCsv(refunds) {
  const rows = refunds.map((refund) => {
    const amountText = formatMinor(refund.amountMinor, refund.currency);
    return `${refund.id},${refund.currency},${amountText}`;
  });
  return [HEADER, ...rows].join('\n') + '\n';
}

module.exports = { exportRefundsCsv };
