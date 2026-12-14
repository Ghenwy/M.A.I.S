# Cart contract

`src/cart.js` exports `createCart` and `CartError`. Amounts are integer cents.

## Prices port

`createCart({ prices })` takes a port with one method:

- `prices.getPrice(sku)` returns a promise of the unit price in cents. It rejects with an error
  whose `code` is `'UNKNOWN_SKU'` when the product does not exist; any other rejection means the
  price service is down.

## Lines

- `cart.addItem(sku, quantity)`: `sku` must be a non-empty string (`TypeError` otherwise) and
  `quantity` an integer from 1 to 99 (`RangeError` otherwise). Adding a sku already in the cart
  adds to its quantity; if the sum would pass 99 it throws `RangeError` and the line keeps its
  earlier quantity.
- `cart.removeItem(sku)`: removes the line. An unknown sku does nothing.
- `cart.lines()`: the lines as `{ sku, quantity }`, in the order they were first added. It is a
  copy: changing it does not change the cart.

## Total

`cart.total({ coupon } = {})` returns a promise of `{ subtotal, discount, shipping, total }`.

1. `subtotal` is the sum of unit price times quantity. The price of each sku is asked for once
   per call, whatever its quantity.
2. Coupon `'SAVE10'`: `discount` is 10 % of the subtotal, rounded down to the cent, when the
   subtotal is 5000 or more; otherwise 0. No coupon: 0. Any other coupon rejects with a
   `CartError` whose `code` is `'INVALID_COUPON'`, before any price is asked for.
3. `shipping` is 0 when the subtotal minus the discount is 5000 or more, and 499 otherwise.
   An empty cart pays no shipping: all four amounts are 0.
4. `total` is `subtotal - discount + shipping`.
5. When a price lookup rejects with `'UNKNOWN_SKU'`, `total` rejects with a `CartError` whose
   `code` is `'UNKNOWN_SKU'`; any other rejection gives code `'PRICE_UNAVAILABLE'`. In both cases
   `error.cause` is the error of the port.
