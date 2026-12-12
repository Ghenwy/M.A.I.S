'use strict';

/** An error of the refund flow. `code` is what callers branch on. */
class RefundError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = 'RefundError';
    this.code = code;
  }
}

module.exports = { RefundError };
