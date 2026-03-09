'use strict';
// @owner mais_back_master
// @module webhook-router
// @domain github
/**
 * webhook-router.js -- MAIS+ Webhook Event Routing Table.
 *
 * Pure routing logic. NO I/O, NO side effects.
 * Maps GitHub webhook event.action pairs to MAIS+ agent handlers.
 *
 * Exports:
 *   ROUTE_TABLE         - static event -> agent/action map
 *   routeEvent(type, action) -> { agent, action } | null
 *   deduplicateDelivery(deliveryId, seenSet) -> boolean
 */

// ============================================================
// ROUTE TABLE
// ============================================================

/**
 * Maps composite event keys ("eventType.action") to MAIS+ agent descriptors.
 *
 * @type {Object.<string, {agent: string, action: string}>}
 */
const ROUTE_TABLE = {
  'issues.opened': { agent: 'ci-triage', action: 'triage' },
  'issues.labeled': { agent: 'label-sync', action: 'sync' },
  'pull_request.opened': { agent: 'pr-reviewer', action: 'review' },
  'pull_request.synchronize': { agent: 'pr-reviewer', action: 'review' },
  'workflow_run.completed': { agent: 'ci-intelligence', action: 'triage' },
  'workflow_run.requested': { agent: 'ci-intelligence', action: 'monitor' },
  'push': { agent: 'commit-link', action: 'link' },
  'release.published': { agent: 'release-utils', action: 'update-readme' }
};

// ============================================================
// PURE FUNCTIONS
// ============================================================

/**
 * Look up the handler entry for a given event type and action.
 *
 * For events that have no sub-action (e.g. "push"), the lookup key
 * is just the eventType; for events with sub-actions the key is
 * "eventType.action".
 *
 * @param {string} eventType - GitHub X-GitHub-Event header value
 * @param {string} [action]  - payload.action field (optional)
 * @returns {{ agent: string, action: string } | null}
 */
function routeEvent(eventType, action) {
  if (typeof eventType !== 'string') return null;

  // Try composite key first
  if (action) {
    const compositeKey = eventType + '.' + action;
    if (Object.prototype.hasOwnProperty.call(ROUTE_TABLE, compositeKey)) {
      return ROUTE_TABLE[compositeKey];
    }
  }

  // Fall back to bare event key (e.g. "push")
  if (Object.prototype.hasOwnProperty.call(ROUTE_TABLE, eventType)) {
    return ROUTE_TABLE[eventType];
  }

  return null;
}

/**
 * Detect and register duplicate webhook deliveries.
 *
 * Pure function: mutates the provided seenSet in place (caller owns the Set).
 * Returns true when the deliveryId is already known (duplicate).
 *
 * @param {string} deliveryId - X-GitHub-Delivery header value
 * @param {Set<string>} seenSet - Caller-managed in-memory set
 * @returns {boolean} true if duplicate, false if first-time delivery
 */
function deduplicateDelivery(deliveryId, seenSet) {
  if (seenSet.has(deliveryId)) return true;
  seenSet.add(deliveryId);
  return false;
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  ROUTE_TABLE,
  routeEvent,
  deduplicateDelivery
};
