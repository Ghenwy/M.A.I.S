import type { RouteHandler } from '../_shared/context';
import { sendJSON } from '../_shared/http';
import { markSystemAccess } from './policy';
import { getMaisRoot, getSystemInfo, getSystemMetrics } from './service';

export const handleSystemMetrics: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = await getSystemMetrics();
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleSystemInfo: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = getSystemInfo();
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleMaisRoot: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = getMaisRoot();
  sendJSON(ctx.res, { ok: true, data: result.value });
};
