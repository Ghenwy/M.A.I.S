'use strict';

const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
const { createPriceClient, PriceUnavailableError, ProductNotFoundError } = require('../src/price-client.js');

const BASE_URL = 'https://prices.example.test';
const SKU = 'A/7 blue';
const EXPECTED_URL = 'https://prices.example.test/prices/A%2F7%20blue';

function clientAnswering(response) {
  const get = mock.fn(async () => response);
  const client = createPriceClient({ http: { get }, baseUrl: BASE_URL });
  return { client, get };
}

function clientFailingWith(error) {
  const get = mock.fn(async () => {
    throw error;
  });
  const client = createPriceClient({ http: { get }, baseUrl: BASE_URL });
  return { client, get };
}

describe('PriceClient.getPrice', () => {
  describe('when the service answers 200', () => {
    it('should resolve to sku, amount and currency', async () => {
      const { client } = clientAnswering({ status: 200, data: { amount: 1299, currency: 'EUR' } });

      const price = await client.getPrice(SKU);

      assert.deepEqual(price, { sku: SKU, amount: 1299, currency: 'EUR' });
    });

    it('should make one request to the encoded url with a 3000 ms timeout', async () => {
      const { client, get } = clientAnswering({ status: 200, data: { amount: 1, currency: 'EUR' } });

      await client.getPrice(SKU);

      assert.equal(get.mock.callCount(), 1);
      assert.deepEqual(get.mock.calls[0].arguments, [EXPECTED_URL, { timeout: 3000 }]);
    });
  });

  describe('when the service answers 404', () => {
    it('should reject with a ProductNotFoundError', async () => {
      const { client } = clientAnswering({ status: 404, data: {} });

      const request = client.getPrice(SKU);

      await assert.rejects(request, ProductNotFoundError);
    });
  });

  describe('when the service answers another 4xx', () => {
    it('should reject with a PriceUnavailableError', async () => {
      const { client } = clientAnswering({ status: 429, data: {} });

      const request = client.getPrice(SKU);

      await assert.rejects(request, PriceUnavailableError);
    });
  });

  describe('when the request times out', () => {
    it('should reject with a PriceUnavailableError that keeps the timeout as cause, without retrying', async () => {
      const timeoutError = Object.assign(new Error('timeout of 3000ms exceeded'), { code: 'ETIMEDOUT' });
      const { client, get } = clientFailingWith(timeoutError);

      const request = client.getPrice(SKU);

      await assert.rejects(request, (error) => {
        assert.ok(error instanceof PriceUnavailableError);
        assert.equal(error.cause, timeoutError);
        return true;
      });
      assert.equal(get.mock.callCount(), 1);
    });
  });
});
