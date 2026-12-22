import type { RouteHandler } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';
import { sendCapabilityError, sendJSON } from '../_shared/http.ts';
import { validateShellRequest } from './policy.ts';
import { executeShell } from './service.ts';

export function createShellExecHandler(validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean) {
  const handleShellExec: RouteHandler = async (ctx) => {
    if (!validateCsrf(ctx.req)) {
      return sendCapabilityError(ctx.res, capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token'));
    }

    const validated = await validateShellRequest(ctx);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }

    const result = await executeShell(validated.data.cmd, validated.data.args, validated.data.cwd);
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }

    sendJSON(ctx.res, { ok: true, stdout: result.value.stdout, stderr: result.value.stderr, exitCode: result.value.exitCode });
  };

  return { handleShellExec };
}
