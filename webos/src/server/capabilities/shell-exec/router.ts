import type { RouteHandler } from '../_shared/context';
import { capabilityError } from '../_shared/errors';
import { sendCapabilityError, sendJSON } from '../_shared/http';
import { validateShellRequest } from './policy';
import { executeShell } from './service';

export function createShellExecHandler(validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean) {
  const handleShellExec: RouteHandler = async (ctx) => {
    if (!validateCsrf(ctx.req)) {
      return sendCapabilityError(ctx.res, capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token'));
    }

    const validated = await validateShellRequest(ctx);
    if ('error' in validated) {
      // validated.error is always defined when 'error' key is present in the discriminated union
      return sendCapabilityError(ctx.res, validated.error!);
    }

    const result = await executeShell(validated.data.cmd, validated.data.rawArgs, validated.data.cwd);
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }

    sendJSON(ctx.res, { ok: true, stdout: result.value.stdout, stderr: result.value.stderr, exitCode: result.value.exitCode });
  };

  return { handleShellExec };
}
