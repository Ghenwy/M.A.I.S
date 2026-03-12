/**
 * @typedef {Object} CapabilityContext
 * @property {string} request_id
 * @property {string} correlation_id
 * @property {string} actor
 * @property {string[]} scope
 * @property {string} workspace_root
 * @property {'allow' | 'deny'} policy_verdict
 */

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
    policy_verdict: 'allow',
  };
}
