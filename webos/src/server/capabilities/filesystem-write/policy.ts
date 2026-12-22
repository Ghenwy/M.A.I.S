import type { RequestContext } from '../_shared/context.ts';
import { capabilityError } from '../_shared/errors.ts';
import { parseBody } from '../_shared/http.ts';
import { ensurePathAllowed } from '../filesystem-read/policy.ts';
import type { ZodObject, ZodRawShape } from 'zod';
import { deleteSchema, mkdirSchema, writeSchema } from './schema.ts';

export async function requireValidatedBody(
  ctx: RequestContext,
  schema: typeof writeSchema | typeof mkdirSchema | typeof deleteSchema
): Promise<{ data: Record<string, unknown> } | { error: ReturnType<typeof capabilityError> }> {
  const body = await parseBody(ctx.req);
  const validated = schema.safeParse(body);
  if (!validated.success) {
    return {
      error: capabilityError('FS_INVALID_INPUT', 400, 'Validation failed', validated.error.issues),
    };
  }

  const denied = ensurePathAllowed(validated.data.path);
  if (denied) {
    return { error: denied };
  }

  return { data: validated.data };
}

export async function requireValidatedDualPathBody(
  ctx: RequestContext,
  schema: ZodObject<ZodRawShape>,
  pathFields: [string, string]
): Promise<{ data: Record<string, unknown> } | { error: ReturnType<typeof capabilityError> }> {
  const body = await parseBody(ctx.req);
  const validated = schema.safeParse(body);
  if (!validated.success) {
    return {
      error: capabilityError('FS_INVALID_INPUT', 400, 'Validation failed', validated.error.issues),
    };
  }

  for (const field of pathFields) {
    const p = (validated.data as Record<string, unknown>)[field];
    if (typeof p === 'string') {
      const denied = ensurePathAllowed(p);
      if (denied) return { error: denied };
    }
  }

  return { data: validated.data as Record<string, unknown> };
}
