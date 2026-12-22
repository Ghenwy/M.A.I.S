import type { RouteHandler } from '../_shared/context.ts';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { capabilityError } from '../_shared/errors.ts';
import { sendCapabilityError, sendJSON } from '../_shared/http.ts';
import { markSystemAccess } from './policy.ts';
import { getMaisRoot, getSystemInfo, getSystemMetrics } from './service.ts';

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

export function createTelegramDaemonStartHandler(
  validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean
) {
  const handleTelegramDaemonStart: RouteHandler = async (ctx) => {
    markSystemAccess(ctx);

    if (!validateCsrf(ctx.req)) {
      return sendCapabilityError(ctx.res, capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token'));
    }

    const scriptPath = path.join(path.resolve('..'), '.claude/core/scripts/notifications/bot-daemon.js');
    if (!fs.existsSync(scriptPath)) {
      sendJSON(ctx.res, {
        ok: false,
        error: 'Telegram daemon script not found',
      }, 404);
      return;
    }

    const { spawn } = await import('node:child_process');
    const { CLAUDECODE: _stripped, ...cleanEnv } = process.env;
    const child = spawn('node', [scriptPath], {
      cwd: path.resolve('..'),
      detached: true,
      stdio: 'ignore',
      env: { ...cleanEnv, TERM: 'dumb' },
    });
    child.unref();

    sendJSON(ctx.res, { ok: true, started: true }, 202);
  };

  return { handleTelegramDaemonStart };
}
