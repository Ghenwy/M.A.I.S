import type { RequestContext } from '../_shared/context';

export function markPlanAccess(ctx: RequestContext): void {
  ctx.capability.policy_verdict = 'allow';
}
