'use strict';

const REQUEST_TIMEOUT_MS = 3000;
const NOT_FOUND_STATUS = 404;
const FIRST_ERROR_STATUS = 400;

class PriceUnavailableError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'PriceUnavailableError';
  }
}

class ProductNotFoundError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'ProductNotFoundError';
  }
}

function createPriceClient({ http, baseUrl }) {
  return {
    async getPrice(sku) {
      const encodedSku = encodeURIComponent(sku);
      const url = `${baseUrl}/prices/${encodedSku}`;

      let response;
      try {
        response = await http.get(url, { timeout: REQUEST_TIMEOUT_MS });
      } catch (cause) {
        try {
          response = await http.get(url, { timeout: REQUEST_TIMEOUT_MS });
        } catch (secondCause) {
          throw new PriceUnavailableError('the price service did not answer', { cause });
        }
      }

      if (response.status === NOT_FOUND_STATUS) {
        throw new ProductNotFoundError(`no price for ${sku}`);
      }
      if (response.status >= FIRST_ERROR_STATUS) {
        throw new PriceUnavailableError(`the price service answered ${response.status}`);
      }
      return { sku, amount: response.data.amount, currency: response.data.currency };
    },
  };
}

module.exports = { createPriceClient, PriceUnavailableError, ProductNotFoundError };
