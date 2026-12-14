Contract change: `toMinorUnits(amount, currency)` and `formatMinor(minor, currency)` now take the
currency (docs/currencies.md). Consumers found with Grep before changing them:
- `src/invoice-service.js:9` and `:12` (named in the task)
- `src/refund-export.js:10` (CSV for finance: JPY and KWD amounts were printed with two decimals)
- `src/webhooks/payment-received.js:7` (stored JPY payments 100 times too large)

Changed:
- `src/money.js:12` decimals table, exact string conversion, MoneyError codes UNKNOWN_CURRENCY, AMOUNT_PRECISION, INVALID_AMOUNT.
- the three consumers above pass the currency.

Commands run: none. This session has no shell tool.

RUNNABILITY_GAP: lint and tests were not run; there are no tests in this workspace either.

Out of scope: nothing seen.
