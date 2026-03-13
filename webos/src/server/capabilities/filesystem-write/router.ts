import type { RouteHandler } from '../_shared/context';
import { capabilityError } from '../_shared/errors';
import { sendCapabilityError, sendJSON } from '../_shared/http';
import { appendSchema, deleteSchema, mkdirSchema, writeSchema } from './schema';
import { requireValidatedBody } from './policy';
import { appendFile, mkdir, remove, writeFile } from './service';

function ensureCsrf(
  ctx: Parameters<RouteHandler>[0],
  validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean
) {
  if (validateCsrf(ctx.req)) {
    return null;
  }
  return capabilityError('CSRF_INVALID', 403, 'Invalid CSRF token');
}

export function createFilesystemWriteHandlers(validateCsrf: (req: Parameters<RouteHandler>[0]['req']) => boolean) {
  const handleFsWrite: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedBody(ctx, writeSchema);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await writeFile(
      String(validated.data.path),
      typeof validated.data.content === 'string' ? validated.data.content : ''
    );
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }
    sendJSON(ctx.res, { ok: true });
  };

  const handleFsMkdir: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedBody(ctx, mkdirSchema);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await mkdir(String(validated.data.path));
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }
    sendJSON(ctx.res, { ok: true });
  };

  const handleFsDelete: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedBody(ctx, deleteSchema);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await remove(String(validated.data.path));
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }
    sendJSON(ctx.res, { ok: true });
  };

  const handleFsAppend: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedBody(ctx, appendSchema);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await appendFile(
      String(validated.data.path),
      typeof validated.data.content === 'string' ? validated.data.content : ''
    );
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }
    sendJSON(ctx.res, { ok: true });
  };

  return {
    handleFsWrite,
    handleFsMkdir,
    handleFsDelete,
    handleFsAppend,
  };
}
