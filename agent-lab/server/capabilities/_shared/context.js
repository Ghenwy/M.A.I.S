/**
 * @typedef {Object} CapabilityContext
 * @property {string} request_id
 * @property {string} correlation_id
 * @property {string} actor
 * @property {string[]} scope
 * @property {string} workspace_root
 * @property {'allow' | 'deny'} policy_verdict
 */

function normalizeRemoteAddress(req) {
  const forwardedFor = typeof req.get === 'function'
    ? req.get('x-forwarded-for')
    : req.headers?.['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return (
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress ||
    req.ip ||
    ''
  );
}

function isLoopbackAddress(address) {
  if (!address) return false;
  const normalized = String(address).trim().toLowerCase();
  return (
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized === 'localhost' ||
    normalized.startsWith('127.') ||
    normalized.startsWith('::ffff:127.') ||
    normalized === '::ffff:7f00:1'
  );
}

/**
 * @param {import('express').Request} req
 * @returns {boolean}
 */
export function isTrustedLocalRequest(req) {
  return isLoopbackAddress(normalizeRemoteAddress(req));
}

/**
 * @param {import('express').Request} req
 * @param {string} workspaceRoot
 * @returns {CapabilityContext}
 */
export function createCapabilityContext(req, workspaceRoot) {
  const correlationId =
    req.get('x-correlation-id') ||
    `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const requestId =
    req.get('x-request-id') ||
    `${correlationId}-req`;
  const actor = req.get('x-mais-actor') || 'agent-lab-ui';
  const rawScope = req.get('x-mais-scope') || 'dev';

  return {
    request_id: requestId,
    correlation_id: correlationId,
    actor,
    scope: rawScope.split(',').map((item) => item.trim()).filter(Boolean),
    workspace_root: workspaceRoot,
    policy_verdict: isTrustedLocalRequest(req) ? 'allow' : 'deny',
  };
}
