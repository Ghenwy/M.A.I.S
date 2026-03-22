import type { RouteHandler } from '../_shared/context';
import { capabilityError } from '../_shared/errors';
import { sendCapabilityError } from '../_shared/http';
import { validateShellRequest } from '../shell-exec/policy';
import { streamShell } from './service';

export function createShellStreamHandler(
  validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean
) {
  const handleShellStream: RouteHandler = async (ctx) => {
    if (!validateCsrf(ctx.req)) {
      return sendCapabilityError(ctx.res, capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token'));
    }

    const validated = await validateShellRequest(ctx);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error!);
    }

    await streamShell(
      validated.data.cmd,
      validated.data.rawArgs,
      validated.data.cwd,
      ctx.res,
      ctx.req
    );
  };

  return { handleShellStream };
}
