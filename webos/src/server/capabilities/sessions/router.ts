import type { RouteHandler } from '../_shared/context.ts';
import { sendJSON } from '../_shared/http.ts';
import { markSessionRead } from './policy.ts';
import { getSessionIntelligence } from './service.ts';

export const handleSessionIntelligence: RouteHandler = async (ctx) => {
  markSessionRead(ctx);
  const result = await getSessionIntelligence();
  if (!result.ok) {
    sendJSON(ctx.res, { ok: false, error: 'Session intelligence unavailable' }, 500);
    return;
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};
