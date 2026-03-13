import type { RequestContext } from '../_shared/context';

/**
 * Policy enforcement for user creation endpoint
 */
export function markUserCreationAccess(ctx: RequestContext): void {
  // In production, this would check RBAC, scopes, and apply policies
  // For now, mark the capability context as allowing access
  ctx.capability.policy_verdict = 'allow';
}
