import type { RouteHandler } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';
import { sendCapabilityError } from '../_shared/http.ts';
import { validateShellRequest } from '../shell-exec/policy.ts';
import { streamShell } from './service.ts';
import { acquire, release } from './concurrency-limiter.ts';

export function createShellStreamHandler(
  validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean
) {
  const handleShellStream: RouteHandler = async (ctx) => {
    if (!validateCsrf(ctx.req)) {
      return sendCapabilityError(ctx.res, capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token'));
    }

    const validated = await validateShellRequest(ctx);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }

    const ip = ctx.req.socket.remoteAddress || 'unknown';
    const sessionId = validated.data.sessionId;
    const slot = acquire(sessionId, ip);
    if (!slot.allowed) {
      return sendCapabilityError(
        ctx.res,
        capabilityError('SHELL_RATE_LIMITED', 429, slot.reason ?? 'Too many concurrent streams')
      );
    }

    try {
      await streamShell(
        validated.data.cmd,
        validated.data.args,
        validated.data.cwd,
        ctx.res,
        ctx.req
      );
    } finally {
      release(sessionId, ip);
    }
  };

  return { handleShellStream };
}
