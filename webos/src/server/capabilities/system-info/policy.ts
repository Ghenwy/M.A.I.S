import type { RequestContext } from '../_shared/context.ts';

export function markSystemAccess(ctx: RequestContext): void {
  ctx.capability.policy_verdict = 'allow';
}
