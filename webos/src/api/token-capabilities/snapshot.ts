import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { parseBody, resolveTokenProjectModule, sendJSON, tokenRequire } from './shared.ts';

const snapshotSchema = z.object({
  categories: z.array(
    z.object({
      category: z.string(),
      tokens: z.number().nonnegative(),
      files_count: z.number().nonnegative(),
    })
  ).min(1, 'At least one category required'),
});

export async function handleSnapshot(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const body = await parseBody(req);
    const validated = snapshotSchema.safeParse(body);
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.issues[0].message }, 400);
      return;
    }

    const storePath = resolveTokenProjectModule('.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store');
    const { saveSnapshot } = tokenRequire(storePath);
    const snapshotIds: number[] = [];
    for (const category of validated.data.categories) {
      snapshotIds.push(await saveSnapshot(category));
    }

    sendJSON(res, { success: true, id: snapshotIds[0] }, 201);
  } catch (error: unknown) {
    console.error('[TokenRoutes] Snapshot error:', error);
    sendJSON(res, { ok: false, error: 'almacén de tendencias no disponible', code: 'TRENDS_STORE_UNAVAILABLE' }, 500);
  }
}
