import { z } from 'zod';
import type { RequestContext } from '../_shared/context';
import { capabilityError } from '../_shared/errors';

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

export function validateFsReadInput(ctx: RequestContext): FsReadInputValidation {
  const rawPath = ctx.url?.searchParams?.get('path') || '';
  const result = fsReadSchema.safeParse({ path: rawPath });
  if (!result.success) {
    return { error: capabilityError('FS_INVALID_INPUT', 400, result.error.issues[0].message, {}) };
  }
  return { path: result.data.path };
}
