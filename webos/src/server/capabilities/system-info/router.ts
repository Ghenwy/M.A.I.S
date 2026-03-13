import type { RouteHandler } from '../_shared/context';
import { sendJSON } from '../_shared/http';
import { markSystemAccess } from './policy';
import { getMaisRoot, getSystemInfo, getSystemMetrics } from './service';

export const handleSystemMetrics: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = await getSystemMetrics();
  if (!result.ok) {
    sendJSON(ctx.res, { ok: false, error: 'System metrics unavailable' }, 500);
    return;
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleSystemInfo: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = getSystemInfo();
  if (!result.ok) {
    sendJSON(ctx.res, { ok: false, error: 'System info unavailable' }, 500);
    return;
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};

export const handleMaisRoot: RouteHandler = async (ctx) => {
  markSystemAccess(ctx);
  const result = getMaisRoot();
  if (!result.ok) {
    sendJSON(ctx.res, { ok: false, error: 'MAIS root unavailable' }, 500);
    return;
  }
  sendJSON(ctx.res, { ok: true, data: result.value });
};
