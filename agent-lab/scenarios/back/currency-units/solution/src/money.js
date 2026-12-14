'use strict';

class MoneyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'MoneyError';
    this.code = code;
  }
}

const AMOUNT_PATTERN = /^(-?)(\d+)(?:\.(\d+))?$/;
const DECIMALS = Object.freeze({ EUR: 2, USD: 2, GBP: 2, JPY: 0, KWD: 3 });

function decimalsOf(currency) {
  if (!Object.hasOwn(DECIMALS, currency)) {
    throw new MoneyError('UNKNOWN_CURRENCY', `unknown currency: ${currency}`);
  }
  return DECIMALS[currency];
}

function toMinorUnits(amount, currency) {
  const decimals = decimalsOf(currency);
  const match = typeof amount === 'string' ? AMOUNT_PATTERN.exec(amount) : null;
  if (!match) throw new MoneyError('INVALID_AMOUNT', `not a decimal amount: ${amount}`);
  const [, sign, whole, fraction = ''] = match;
  if (fraction.length > decimals) {
    throw new MoneyError('AMOUNT_PRECISION', `${currency} has ${decimals} decimals: ${amount}`);
  }
  const paddedFraction = fraction.padEnd(decimals, '0');
  const digits = `${whole}${paddedFraction}`;
  const magnitude = Number(digits);
  return sign === '-' ? -magnitude : magnitude;
}

function formatMinor(minor, currency) {
  const decimals = decimalsOf(currency);
  const sign = minor < 0 ? '-' : '';
  const digits = String(Math.abs(minor)).padStart(decimals + 1, '0');
  if (decimals === 0) return `${sign}${digits}`;
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals);
  return `${sign}${whole}.${fraction}`;
}

module.exports = { MoneyError, toMinorUnits, formatMinor };
