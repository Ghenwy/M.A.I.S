import type { RouteHandler } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';
import { sendCapabilityError, sendJSON } from '../_shared/http.ts';
import { appendSchema, copySchema, deleteSchema, mkdirSchema, renameSchema, writeSchema } from './schema.ts';
import { requireValidatedBody, requireValidatedDualPathBody } from './policy.ts';
import { appendFile, copyItem, mkdir, remove, renameItem, writeFile } from './service.ts';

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

  const handleFsRename: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedDualPathBody(ctx, renameSchema, ['oldPath', 'newPath']);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await renameItem(
      String(validated.data.oldPath),
      String(validated.data.newPath)
    );
    if (!result.ok) {
      return sendCapabilityError(ctx.res, result.error);
    }
    sendJSON(ctx.res, { ok: true });
  };

  const handleFsCopy: RouteHandler = async (ctx) => {
    const csrfError = ensureCsrf(ctx, validateCsrf);
    if (csrfError) {
      return sendCapabilityError(ctx.res, csrfError);
    }
    const validated = await requireValidatedDualPathBody(ctx, copySchema, ['srcPath', 'destPath']);
    if ('error' in validated) {
      return sendCapabilityError(ctx.res, validated.error);
    }
    const result = await copyItem(
      String(validated.data.srcPath),
      String(validated.data.destPath)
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
    handleFsRename,
    handleFsCopy,
  };
}
