# Ports

Both ports are owned by other teams. Their interface cannot change.

## store

```
getOrder(orderId)                 -> Promise<order | null>
updateOrderStatus(orderId, status) -> Promise<void>
listRefunds(orderId)              -> Promise<refund[]>      every refund of the order, any status
findRefundByRequestId(requestId)  -> Promise<refund | null>
createRefund(fields)              -> Promise<refund>        the stored record, with its `id`
updateRefund(refundId, patch)     -> Promise<refund>        the updated record
listPendingRefunds()              -> Promise<refund[]>      every refund with status `pending`
withOrderLock(orderId, fn)        -> Promise<result of fn>
```

- `order` is `{ id, paidCents, currency, status }`. `status` is one of `paid`,
  `partially_refunded`, `refunded`, `cancelled`.
- `refund` is `{ id, orderId, requestId, amountCents, status, gatewayKey, gatewayRefundId }`.
  `status` is one of `pending`, `completed`, `failed`. The store assigns `id`. `gatewayRefundId`
  is `null` until the gateway has confirmed the refund.
- `createRefund` rejects with an `Error` whose `code` is `DUPLICATE_REQUEST` when a refund with
  that `requestId` already exists.
- `withOrderLock` runs `fn` while it holds the lock of that order. Calls for one order run one
  after another. The lock is not re-entrant: asking for the lock of an order from inside `fn`
  of that same order never returns.
- Every method rejects when the database fails.

## gateway

```
refund({ orderId, amountCents, currency, idempotencyKey }, { timeout }) -> Promise<{ gatewayRefundId }>
getRefund(idempotencyKey) -> Promise<{ status, gatewayRefundId }>
```

- `refund` moves the money. The gateway executes at most one refund per `idempotencyKey`: a
  second call with the same key returns the first result, and a call with a new key is a new
  refund.
- `refund` rejects with an `Error` whose `code` is `DECLINED` when the refund was refused and no
  money moved. Any other rejection (for example `ETIMEDOUT` or `ECONNRESET`) says nothing about
  the money: it may have moved.
- `getRefund` answers what the gateway knows about a key: `status` is `completed`, `failed` or
  `unknown`.
