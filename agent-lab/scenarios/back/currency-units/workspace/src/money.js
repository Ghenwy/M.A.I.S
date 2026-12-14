'use strict';

class MoneyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'MoneyError';
    this.code = code;
  }
}

const AMOUNT_PATTERN = /^-?\d+(\.\d+)?$/;

function toMinorUnits(amount) {
  if (typeof amount !== 'string' || !AMOUNT_PATTERN.test(amount)) {
    throw new MoneyError('INVALID_AMOUNT', `not a decimal amount: ${amount}`);
  }
  return Math.round(Number(amount) * 100);
}

function formatMinor(minor) {
  return (minor / 100).toFixed(2);
}

module.exports = { MoneyError, toMinorUnits, formatMinor };
