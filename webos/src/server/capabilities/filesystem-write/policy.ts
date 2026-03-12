import type { RequestContext } from '../_shared/context';
import { capabilityError } from '../_shared/errors';
import { parseBody } from '../_shared/http';
import { ensurePathAllowed } from '../filesystem-read/policy';
import { deleteSchema, mkdirSchema, writeSchema } from './schema';

export async function requireValidatedBody(
  ctx: RequestContext,
  schema: typeof writeSchema | typeof mkdirSchema | typeof deleteSchema
): Promise<{ data: Record<string, unknown> } | { error: ReturnType<typeof capabilityError> }> {
  const body = await parseBody(ctx.req);
  const validated = schema.safeParse(body);
  if (!validated.success) {
    return {
      error: capabilityError('FS_INVALID_INPUT', 400, 'Validation failed', validated.error.errors),
    };
  }

  const denied = ensurePathAllowed(validated.data.path);
  if (denied) {
    return { error: denied };
  }

  return { data: validated.data };
}
