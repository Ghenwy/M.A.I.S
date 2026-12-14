# refunds

Refunds of paid orders: a service, its HTTP handler and the job that settles refunds whose
outcome was not known when they were requested.

## Layout

```
src/errors.js           RefundError: an Error with a `code`
src/refund-service.js   createRefundService({ store, gateway }) -> { requestRefund }
src/refund-handler.js   createRefundHandler({ refundService }) -> async (req, res)
src/reconcile-job.js    createReconcileJob({ store, gateway }) -> { run }
docs/refund-rules.md    what the refund flow must do (source of truth)
docs/ports.md           the store and the payment gateway, as this code sees them
```

Everything is CommonJS. No packages are installed.

## Who calls what

- The HTTP layer calls the handler; the handler calls `refundService.requestRefund`.
- The reconcile job runs every few minutes. It reads the refund records that the service writes,
  so both must agree on the shape and the statuses of a record (docs/ports.md).
