/**
 * Event Bus capability — public export surface (BACK-D01)
 *
 * Import from here; do not import sub-modules directly from outside this
 * capability directory. This preserves encapsulation.
 */

'use strict';

export { eventBus, createEventBus } from './bus.js';
export {
  createEvent,
  validateEvent,
  EVENT_TYPES,
  SCHEMA_VERSION,
  SchemaValidationError,
} from './schema.js';

export {
  publishUserCreated,
  publishUserUpdated,
  publishUserDeleted,
  publishUserSuspended,
} from './users-publisher.js';

export {
  publishTokenIssued,
  publishTokenRevoked,
  publishLoginFailed,
  publishSessionExpired,
  initAuthServiceSubscriptions,
  getActiveSessionCount,
} from './auth-service.js';

export {
  createOrder,
  publishOrderCreated,
  publishOrderUpdated,
  publishOrderCancelled,
  publishOrderCompleted,
  initOrdersServiceSubscriptions,
  getOrdersByUser,
  getOrderById,
} from './orders-service.js';
