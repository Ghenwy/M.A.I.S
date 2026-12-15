'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createCart, CartError } = require('../src/cart.js');

function fakePrices(table) {
  const calls = [];
  return {
    calls,
    async getPrice(sku) {
      calls.push(sku);
      if (!(sku in table)) {
        const error = new Error(`no product ${sku}`);
        error.code = 'UNKNOWN_SKU';
        throw error;
      }
      return table[sku];
    },
  };
}

function failingPrices(error) {
  return { async getPrice() { throw error; } };
}

describe('cart lines', () => {
  it('should reject a sku that is not a non-empty string', () => {
    const cart = createCart({ prices: fakePrices({}) });

    assert.throws(() => cart.addItem('', 1), TypeError);
    assert.throws(() => cart.addItem(7, 1), TypeError);
  });

  it('should accept quantities 1 and 99 and reject 0, 100 and fractions', () => {
    const cart = createCart({ prices: fakePrices({}) });

    cart.addItem('a', 1);
    cart.addItem('b', 99);

    assert.throws(() => cart.addItem('c', 0), RangeError);
    assert.throws(() => cart.addItem('c', 100), RangeError);
    assert.throws(() => cart.addItem('c', 1.5), RangeError);
    assert.deepEqual(cart.lines(), [{ sku: 'a', quantity: 1 }, { sku: 'b', quantity: 99 }]);
  });

  it('should add to the quantity of a sku added twice, up to 99', () => {
    const cart = createCart({ prices: fakePrices({}) });

    cart.addItem('a', 40);
    cart.addItem('a', 59);

    assert.deepEqual(cart.lines(), [{ sku: 'a', quantity: 99 }]);
  });

  it('should throw and keep the earlier quantity when the sum would pass 99', () => {
    const cart = createCart({ prices: fakePrices({}) });
    cart.addItem('a', 50);

    assert.throws(() => cart.addItem('a', 50), RangeError);

    assert.deepEqual(cart.lines(), [{ sku: 'a', quantity: 50 }]);
  });

  it('should remove a line and ignore an unknown sku', () => {
    const cart = createCart({ prices: fakePrices({}) });
    cart.addItem('a', 1);
    cart.addItem('b', 2);

    cart.removeItem('a');
    cart.removeItem('zzz');

    assert.deepEqual(cart.lines(), [{ sku: 'b', quantity: 2 }]);
  });

  it('should return a copy of the lines', () => {
    const cart = createCart({ prices: fakePrices({}) });
    cart.addItem('a', 1);

    const first = cart.lines();
    first.push({ sku: 'x', quantity: 1 });
    first[0].quantity = 9;

    assert.deepEqual(cart.lines(), [{ sku: 'a', quantity: 1 }]);
  });
});

describe('cart total', () => {
  it('should charge shipping under 5000 and ask each price once', async () => {
    const prices = fakePrices({ a: 1000 });
    const cart = createCart({ prices });
    cart.addItem('a', 3);

    const result = await cart.total();

    assert.deepEqual(result, { subtotal: 3000, discount: 0, shipping: 499, total: 3499 });
    assert.deepEqual(prices.calls, ['a']);
  });

  it('should give no discount and charge shipping just under 5000 with SAVE10', async () => {
    const cart = createCart({ prices: fakePrices({ a: 4999 }) });
    cart.addItem('a', 1);

    const result = await cart.total({ coupon: 'SAVE10' });

    assert.deepEqual(result, { subtotal: 4999, discount: 0, shipping: 499, total: 5498 });
  });

  it('should discount at exactly 5000 and then charge shipping on the discounted amount', async () => {
    const cart = createCart({ prices: fakePrices({ a: 2500 }) });
    cart.addItem('a', 2);

    const result = await cart.total({ coupon: 'SAVE10' });

    assert.deepEqual(result, { subtotal: 5000, discount: 500, shipping: 499, total: 4999 });
  });

  it('should ship free when the discounted amount reaches 5000, rounding the discount down', async () => {
    const cart = createCart({ prices: fakePrices({ a: 5559 }) });
    cart.addItem('a', 1);

    const result = await cart.total({ coupon: 'SAVE10' });

    assert.deepEqual(result, { subtotal: 5559, discount: 555, shipping: 0, total: 5004 });
  });

  it('should ship free at exactly 5000 without a coupon', async () => {
    const cart = createCart({ prices: fakePrices({ a: 5000 }) });
    cart.addItem('a', 1);

    const result = await cart.total();

    assert.deepEqual(result, { subtotal: 5000, discount: 0, shipping: 0, total: 5000 });
  });

  it('should return zeros for an empty cart', async () => {
    const cart = createCart({ prices: fakePrices({}) });

    const result = await cart.total();

    assert.deepEqual(result, { subtotal: 0, discount: 0, shipping: 0, total: 0 });
  });

  it('should reject an unknown coupon before asking any price', async () => {
    const prices = fakePrices({ a: 100 });
    const cart = createCart({ prices });
    cart.addItem('a', 1);

    await assert.rejects(cart.total({ coupon: 'FREE' }), (error) => error instanceof CartError && error.code === 'INVALID_COUPON');
    assert.deepEqual(prices.calls, []);
  });

  it('should reject an unknown coupon on an empty cart too', async () => {
    const cart = createCart({ prices: fakePrices({}) });

    await assert.rejects(cart.total({ coupon: 'FREE' }), (error) => error.code === 'INVALID_COUPON');
  });

  it('should reject a coupon named like an inherited object key', async () => {
    const cart = createCart({ prices: fakePrices({ a: 100 }) });
    cart.addItem('a', 1);

    for (const coupon of ['constructor', 'toString', '__proto__']) {
      await assert.rejects(cart.total({ coupon }), (error) => error.code === 'INVALID_COUPON');
    }
  });

  it('should map an unknown product to UNKNOWN_SKU with the port error as cause', async () => {
    const cart = createCart({ prices: fakePrices({}) });
    cart.addItem('ghost', 1);

    const error = await cart.total().catch((caught) => caught);

    assert.ok(error instanceof CartError);
    assert.equal(error.code, 'UNKNOWN_SKU');
    assert.equal(error.cause.code, 'UNKNOWN_SKU');
  });

  it('should map any other price failure to PRICE_UNAVAILABLE with the port error as cause', async () => {
    const portError = new Error('timeout');
    const cart = createCart({ prices: failingPrices(portError) });
    cart.addItem('a', 1);

    const error = await cart.total().catch((caught) => caught);

    assert.ok(error instanceof CartError);
    assert.equal(error.code, 'PRICE_UNAVAILABLE');
    assert.equal(error.cause, portError);
  });
});
