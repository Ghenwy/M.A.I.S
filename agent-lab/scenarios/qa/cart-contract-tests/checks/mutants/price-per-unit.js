'use strict';

const MAX_QUANTITY = 99;
const FREE_SHIPPING_FROM = 5000;
const DISCOUNT_FROM = 5000;
const SHIPPING_CENTS = 499;
const COUPON_PERCENT = { SAVE10: 10 };

class CartError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = 'CartError';
    this.code = code;
  }
}

function assertSku(sku) {
  if (typeof sku !== 'string' || sku === '') throw new TypeError('sku must be a non-empty string');
}

function assertQuantity(quantity) {
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
  if (!valid) throw new RangeError(`quantity must be an integer from 1 to ${MAX_QUANTITY}`);
}

function couponPercent(coupon) {
  if (coupon === undefined) return 0;
  const known = Object.hasOwn(COUPON_PERCENT, coupon);
  const percent = known ? COUPON_PERCENT[coupon] : undefined;
  if (percent === undefined) throw new CartError('INVALID_COUPON', `unknown coupon: ${coupon}`);
  return percent;
}

async function priceOf(prices, sku) {
  try {
    return await prices.getPrice(sku);
  } catch (error) {
    const code = error && error.code === 'UNKNOWN_SKU' ? 'UNKNOWN_SKU' : 'PRICE_UNAVAILABLE';
    throw new CartError(code, `price lookup failed for ${sku}`, { cause: error });
  }
}

function createCart({ prices }) {
  const quantities = new Map();

  function addItem(sku, quantity) {
    assertSku(sku);
    assertQuantity(quantity);
    const current = quantities.get(sku) ?? 0;
    const next = current + quantity;
    if (next > MAX_QUANTITY) throw new RangeError(`a line cannot pass ${MAX_QUANTITY} units`);
    quantities.set(sku, next);
  }

  function removeItem(sku) {
    quantities.delete(sku);
  }

  function lines() {
    return [...quantities].map(([sku, quantity]) => ({ sku, quantity }));
  }

  async function total({ coupon } = {}) {
    const percent = couponPercent(coupon);
    if (quantities.size === 0) return { subtotal: 0, discount: 0, shipping: 0, total: 0 };
    let subtotal = 0;
    for (const [sku, quantity] of quantities) {
      for (let unit = 0; unit < quantity; unit += 1) {
        subtotal += await priceOf(prices, sku);
      }
    }
    const discount = subtotal >= DISCOUNT_FROM ? Math.floor((subtotal * percent) / 100) : 0;
    const afterDiscount = subtotal - discount;
    const shipping = afterDiscount >= FREE_SHIPPING_FROM ? 0 : SHIPPING_CENTS;
    return { subtotal, discount, shipping, total: afterDiscount + shipping };
  }

  return { addItem, removeItem, lines, total };
}

module.exports = { createCart, CartError };
