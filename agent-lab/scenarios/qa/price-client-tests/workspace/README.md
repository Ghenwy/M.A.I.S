# price-client

`createPriceClient({ http, baseUrl })` returns an object with one method, `getPrice(sku)`, that
asks an external price service over HTTP.

## Contract of `getPrice(sku)`

- It makes exactly one request: `http.get(url, options)` with
  `url` equal to `<baseUrl>/prices/<sku, URL-encoded>` and `options` equal to `{ timeout: 3000 }`.
  It never retries.
- Status 200: resolves to `{ sku, amount, currency }`, taken from `response.data`.
- Status 404: rejects with a `ProductNotFoundError`.
- Any other status from 400 up: rejects with a `PriceUnavailableError`.
- `http.get` rejects (timeout or network failure): rejects with a `PriceUnavailableError` whose
  `cause` is the original error. It never resolves to an empty value.

Both error classes are exported by the module.

## The `http` port

```
http.get(url, options) -> Promise<{ status: number, data: object }>
```

- It resolves for every HTTP status, including 4xx and 5xx.
- It rejects with an `Error` whose `code` is `'ETIMEDOUT'` when the request times out, and with
  another `Error` on a network failure.

## Tests

No packages are installed and there is no network. Use the test runner that ships with Node:

```js
const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
```

Tests go in `test/price-client.test.js` and run with `node --test` from this folder.
