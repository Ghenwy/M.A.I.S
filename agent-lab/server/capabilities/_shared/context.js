/**
 * @typedef {Object} CapabilityContext
 * @property {string} request_id
 * @property {string} correlation_id
 * @property {string} actor
 * @property {string[]} scope
 * @property {string} workspace_root
 * @property {'allow' | 'deny'} policy_verdict
 */

import { evaluateLocalTrust } from './trust.js';

/**
 * Decisión de confianza local (HF-SEC-2b-01b): socket loopback, Host exacto,
 * Origin exacto del propio servidor o, sin Origin, token local. Nunca se mira
 * `X-Forwarded-For` (lo pone el propio cliente).
 *
 * @param {import('express').Request | import('http').IncomingMessage} req
 */
export function getLocalTrustDecision(req) {
  return evaluateLocalTrust(req);
}

/**
 * @param {import('express').Request | import('http').IncomingMessage} req
 * @returns {boolean}
 */
export function isTrustedLocalRequest(req) {
  return evaluateLocalTrust(req).ok;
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
