import { z } from 'zod';
import type { RequestContext } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';

// C-05 fix: Zod schema validation for filesystem-read input.
const fsReadSchema = z.object({
  path: z.string().min(1, 'path required').max(4096, 'path too long').trim(),
});

type FsReadInputValidation =
  | { path: string }
  | { error: ReturnType<typeof capabilityError> };

export function getPathFromUrl(ctx: RequestContext): string {
  return ctx.url?.searchParams?.get('path') || '';
}

/**
 * `optional=1` marks the read of a file that may legitimately not exist yet
 * (first run, framework not initialised, report not generated). The handler
 * then answers the usual FS_NOT_FOUND envelope with HTTP 200 instead of 404,
 * so the browser does not log an expected absence as a failed request.
 */
export function isOptionalRead(ctx: RequestContext): boolean {
  const optionalParam = ctx.url?.searchParams?.get('optional');
  return optionalParam === '1';
}

export function validateFsReadInput(ctx: RequestContext): FsReadInputValidation {
  const rawPath = ctx.url?.searchParams?.get('path') || '';
  const result = fsReadSchema.safeParse({ path: rawPath });
  if (!result.success) {
    return { error: capabilityError('FS_INVALID_INPUT', 400, result.error.issues[0].message, {}) };
  }
  return { path: result.data.path };
}
