# Refund rules

This document is the source of truth for the refund flow. Where the code, or a comment in the
code, disagrees with it, this document wins.

Amounts are integers in cents.

## requestRefund({ orderId, amountCents, requestId })

Resolves to the refund record (docs/ports.md). Rejects with a `RefundError` (src/errors.js)
whose `code` is one of the codes named below.

- **R1. Input.** `requestId` must be a non-empty string, otherwise `MISSING_REQUEST_ID`.
  `amountCents` must be a positive integer, otherwise `INVALID_AMOUNT`. In both cases nothing is
  read, nothing is written and the gateway is not called.
- **R2. Same request again.** A request whose `requestId` already has a refund record is a
  repeat. It resolves to the stored record as it is now, whatever its status, and the gateway is
  not called again. If the repeat names another order or another amount: `REQUEST_CONFLICT`.
- **R3. Order.** The order must exist (`ORDER_NOT_FOUND`) and its status must be `paid` or
  `partially_refunded` (`ORDER_NOT_REFUNDABLE`).
- **R4. Ceiling.** The refunds of the order whose status is `pending` or `completed`, plus the
  new amount, must not add up to more than `paidCents`, otherwise `REFUND_EXCEEDS_PAID`. Refunds
  whose status is `failed` do not count.
- **R5. Record first.** Before the gateway is called, the refund is stored with status `pending`
  and with `gatewayKey` equal to `refund:<orderId>:<requestId>`.
- **R6. One order at a time.** R2, R3, R4 and R5 run inside `store.withOrderLock(orderId, fn)`,
  so that two requests for one order cannot both pass the ceiling. It is a row lock: the gateway
  must not be called while the lock is held.
- **R7. Gateway call.** `gateway.refund` is called once per refund record, with
  `idempotencyKey` equal to the `gatewayKey` of the record and with `{ timeout: 8000 }`.
- **R8. Outcome.**
  - The gateway resolves: the record becomes `completed` and keeps the `gatewayRefundId`. The
    order status becomes `refunded` when its completed refunds add up to `paidCents`, and
    `partially_refunded` otherwise. The call resolves to the updated record.
  - The gateway rejects with code `DECLINED`: the record becomes `failed` and the call rejects
    with `REFUND_DECLINED`, with the gateway error as its `cause`.
  - The gateway rejects with anything else: the outcome is unknown. The record stays `pending`,
    the call resolves to that pending record and the gateway is not called again for it. The
    reconcile job settles pending refunds later.

## HTTP handler: POST /orders/:orderId/refunds

`req` is `{ params: { orderId }, headers, body }`. Header names arrive in lower case.
`res.status(code)` sets the status and returns `res`; `res.json(body)` sends the body.

- **H1. Input.** `requestId` is the `idempotency-key` header. `amountCents` is
  `req.body.amountCents`.
- **H2. Success.** Status 201 when the refund is `completed` and 202 when it is `pending`. The
  body is `{ "refund": { "id": ..., "status": ..., "amountCents": ... } }`, with those three
  fields only.
- **H3. Errors.** The body is `{ "error": { "code": ..., "message": ... } }`.

  | code | status |
  |------|--------|
  | `MISSING_REQUEST_ID`, `INVALID_AMOUNT` | 400 |
  | `REFUND_DECLINED` | 402 |
  | `ORDER_NOT_FOUND` | 404 |
  | `ORDER_NOT_REFUNDABLE`, `REFUND_EXCEEDS_PAID`, `REQUEST_CONFLICT` | 409 |

  Any other error is answered with status 500 and code `INTERNAL`. The message of that error is
  never sent to the client. The handler always answers: it never rejects.
