import { createCapabilityContext, getLocalTrustDecision } from './context.js';
import { capabilityError } from './errors.js';
import { sendCapabilityError } from './http.js';

/**
 * Require a trusted local request for privileged operations.
 *
 * HF-SEC-2b-01b: 401 sin Origin ni token local; 403 con Origin o Host ajeno o
 * desde una dirección que no es loopback.
 *
 * Returns the capability context when allowed; otherwise writes a typed 401/403
 * response and returns null.
 */
export function requireTrustedLocal(req, res, workspaceRoot) {
  const decision = getLocalTrustDecision(req);
  const ctx = createCapabilityContext(req, workspaceRoot);
  if (decision.ok) {
    return ctx;
  }

  sendCapabilityError(
    res,
    capabilityError(
      'POLICY_DENIED',
      decision.status,
      'Privileged endpoint restricted to trusted local requests',
      { policy_verdict: 'deny', reason: decision.code }
    )
  );
  return null;
}
