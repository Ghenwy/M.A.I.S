import { createCapabilityContext } from './context.js';
import { capabilityError } from './errors.js';
import { sendCapabilityError } from './http.js';

/**
 * Require a trusted local request for privileged operations.
 *
 * Returns the capability context when allowed; otherwise writes a typed 403
 * response and returns null.
 */
export function requireTrustedLocal(req, res, workspaceRoot) {
  const ctx = createCapabilityContext(req, workspaceRoot);
  if (ctx.policy_verdict === 'allow') {
    return ctx;
  }

  sendCapabilityError(
    res,
    capabilityError(
      'POLICY_DENIED',
      403,
      'Privileged endpoint restricted to trusted local requests',
      { policy_verdict: ctx.policy_verdict }
    )
  );
  return null;
}
