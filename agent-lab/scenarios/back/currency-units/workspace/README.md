# billing

Small billing module. Plain CommonJS, Node 24, no packages installed.

| File | What it does |
|------|--------------|
| `src/money.js` | Converts decimal amounts (strings such as `"12.30"`) to integer minor units and back |
| `src/invoice-service.js` | `createInvoice({ currency, lines })`: totals an invoice |
| `src/refund-export.js` | `exportRefundsCsv(refunds)`: CSV of refunds for finance |
| `src/webhooks/payment-received.js` | `handlePaymentReceived(payload, store)`: records a payment the provider confirms |

Currency rules: `docs/currencies.md`.
