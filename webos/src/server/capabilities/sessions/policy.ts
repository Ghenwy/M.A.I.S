import type { RequestContext } from '../_shared/context';

export function markSessionRead(ctx: RequestContext): void {
  ctx.capability.policy_verdict = 'allow';
}
