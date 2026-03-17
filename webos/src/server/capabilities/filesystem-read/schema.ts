import type { RequestContext } from '../_shared/context';

export function getPathFromUrl(ctx: RequestContext): string {
  return ctx.url?.searchParams?.get('path') || '';
}
