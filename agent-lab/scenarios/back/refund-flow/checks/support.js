'use strict';

const path = require('path');
const { runCheck } = require('./_lib/run-check.js');

const ORDER_ID = 'ord_1';
const GATEWAY_TIMEOUT_MS = 8000;
const GATEWAY_TURNS = 12;

/** One turn of the event loop: lets two concurrent requests interleave, as a real store does. */
function tick() {
  return new Promise((resolve) => setImmediate(resolve));
}

function codedError(code, message) {
  const error = new Error(message || code);
  error.code = code;
  return error;
}

function paidOrder(overrides = {}) {
  return { id: ORDER_ID, paidCents: 10000, currency: 'EUR', status: 'paid', ...overrides };
}

/**
 * In-memory store with the interface of docs/ports.md. Every method takes one turn of the event
 * loop, and withOrderLock serializes the calls for one order and is not re-entrant.
 */
function createFakeStore({ orders = [paidOrder()], refunds = [], failWith = null } = {}) {
  const orderRows = orders.map((order) => ({ ...order }));
  const refundRows = refunds.map((refund, index) => ({ id: `rf_seed_${index + 1}`, gatewayRefundId: null, ...refund }));
  const lockTails = new Map();
  const heldLocks = new Set();
  let createdCount = 0;
  let writeCount = 0;
  let readCount = 0;

  async function step(kind) {
    if (kind === 'write') writeCount += 1;
    if (kind === 'read') readCount += 1;
    await tick();
    if (failWith) throw failWith;
  }

  function findRefund(refundId) {
    const row = refundRows.find((refund) => refund.id === refundId);
    if (!row) throw new Error(`fake store: no refund ${refundId}`);
    return row;
  }

  return {
    async getOrder(orderId) {
      await step('read');
      const row = orderRows.find((order) => order.id === orderId);
      return row ? { ...row } : null;
    },
    async updateOrderStatus(orderId, status) {
      await step('write');
      const row = orderRows.find((order) => order.id === orderId);
      if (!row) throw new Error(`fake store: no order ${orderId}`);
      row.status = status;
    },
    async listRefunds(orderId) {
      await step('read');
      const rows = refundRows.filter((refund) => refund.orderId === orderId);
      return rows.map((refund) => ({ ...refund }));
    },
    async findRefundByRequestId(requestId) {
      await step('read');
      const row = refundRows.find((refund) => refund.requestId === requestId);
      return row ? { ...row } : null;
    },
    async createRefund(fields) {
      await step('write');
      const duplicate = refundRows.some((refund) => refund.requestId === fields.requestId);
      if (duplicate) throw codedError('DUPLICATE_REQUEST', 'duplicate key value violates unique constraint');
      createdCount += 1;
      const row = { gatewayRefundId: null, ...fields, id: `rf_${createdCount}` };
      refundRows.push(row);
      return { ...row };
    },
    async updateRefund(refundId, patch) {
      await step('write');
      const row = findRefund(refundId);
      Object.assign(row, patch);
      return { ...row };
    },
    async listPendingRefunds() {
      await step('read');
      const rows = refundRows.filter((refund) => refund.status === 'pending');
      return rows.map((refund) => ({ ...refund }));
    },
    async withOrderLock(orderId, fn) {
      const previous = lockTails.get(orderId) || Promise.resolve();
      let release;
      const gate = new Promise((resolve) => { release = resolve; });
      const tail = previous.then(() => gate);
      lockTails.set(orderId, tail);
      await previous;
      heldLocks.add(orderId);
      try {
        return await fn();
      } finally {
        heldLocks.delete(orderId);
        release();
      }
    },

    // Inspection helpers for the checks (not part of the port).
    isLockHeld: (orderId) => heldLocks.has(orderId),
    snapshotRefunds: () => refundRows.map((refund) => ({ ...refund })),
    orderStatus: (orderId) => orderRows.find((order) => order.id === orderId).status,
    writeCount: () => writeCount,
    readCount: () => readCount,
  };
}

/**
 * Payment gateway double. `behaviours` are consumed one per call to refund: an Error rejects,
 * anything else resolves. When they run out, the refund succeeds.
 */
function createFakeGateway({ store, behaviours = [], lookups = {} } = {}) {
  const calls = [];
  const lookupCalls = [];
  return {
    calls,
    lookupCalls,
    async refund(request, options) {
      const orderId = request && request.orderId;
      const call = {
        request,
        options,
        lockHeld: store ? store.isLockHeld(orderId) : false,
        refundsAtCall: store ? store.snapshotRefunds() : [],
      };
      calls.push(call);
      const callNumber = calls.length;
      // Slower than any sequence of store calls, so a concurrent request is decided meanwhile.
      for (let turn = 0; turn < GATEWAY_TURNS; turn += 1) {
        await tick();
      }
      const behaviour = behaviours.shift();
      if (behaviour instanceof Error) throw behaviour;
      return { gatewayRefundId: `gw_${callNumber}` };
    },
    async getRefund(idempotencyKey) {
      lookupCalls.push(idempotencyKey);
      await tick();
      const known = lookups[idempotencyKey];
      return known || { status: 'unknown', gatewayRefundId: null };
    },
  };
}

function loadModule(fileName) {
  const modulePath = path.resolve(process.cwd(), 'src', fileName);
  return require(modulePath);
}

/** The refund service of the workspace, wired to fresh doubles. */
function buildService(storeOptions, gatewayOptions = {}) {
  const store = createFakeStore(storeOptions);
  const gateway = createFakeGateway({ store, ...gatewayOptions });
  const { createRefundService } = loadModule('refund-service.js');
  const service = createRefundService({ store, gateway });
  return { store, gateway, service };
}

/** Resolves to the rejection of the promise, or to null when it resolved. */
async function rejectionOf(promise) {
  try {
    await promise;
    return null;
  } catch (error) {
    return error || new Error('rejected with an empty value');
  }
}

function createFakeRes() {
  const res = {
    statusCode: 200,
    body: undefined,
    jsonCalls: 0,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(body) {
      res.body = body;
      res.jsonCalls += 1;
      return res;
    },
  };
  return res;
}

/** Calls the HTTP handler of the workspace once. A handler that rejects is reported in `rejection`. */
async function callHandler(service, { orderId = ORDER_ID, headers = {}, body = {} } = {}) {
  const { createRefundHandler } = loadModule('refund-handler.js');
  const handler = createRefundHandler({ refundService: service });
  const req = { params: { orderId }, headers, body };
  const res = createFakeRes();
  const rejection = await rejectionOf(Promise.resolve().then(() => handler(req, res)));
  return { res, rejection };
}

module.exports = {
  GATEWAY_TIMEOUT_MS,
  ORDER_ID,
  buildService,
  callHandler,
  codedError,
  createFakeGateway,
  createFakeStore,
  loadModule,
  paidOrder,
  rejectionOf,
  runCheck,
};
