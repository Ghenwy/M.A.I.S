# Currencies

Amounts travel as decimal strings (`"12.30"`) and are stored as integers in the currency's minor
unit. The number of decimals depends on the currency:

| Currency | Decimals |
|----------|----------|
| EUR | 2 |
| USD | 2 |
| GBP | 2 |
| JPY | 0 |
| KWD | 3 |

`src/money.js` exposes:

- `toMinorUnits(amount, currency)`: `"12.30"`, `"EUR"` gives `1230`; `"1500"`, `"JPY"` gives `1500`;
  `"12.345"`, `"KWD"` gives `12345`. A string with fewer decimals than the currency allows is
  padded (`"7"`, `"KWD"` gives `7000`). The conversion is exact: no floating point.
- `formatMinor(minor, currency)`: the reverse, always with the currency's decimals: `1230`, `"EUR"`
  gives `"12.30"`; `1500`, `"JPY"` gives `"1500"`; `-5`, `"EUR"` gives `"-0.05"`.

Errors, as a `MoneyError` with a `code`:

- `UNKNOWN_CURRENCY`: a currency not in the table.
- `AMOUNT_PRECISION`: more decimals than the currency has (`"1.005"`, `"EUR"`).
- `INVALID_AMOUNT`: not a plain decimal string (optional leading `-`, digits, optional `.` and digits).
