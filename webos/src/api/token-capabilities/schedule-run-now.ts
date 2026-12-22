import type { IncomingMessage, ServerResponse } from 'node:http';
import { getErrorMessage, sendJSON } from './shared.ts';

export async function handleRunNow(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    sendJSON(res, {
      success: true,
      mode: 'stub_compat',
      results: {
        message: 'Audit triggered successfully',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    console.error('[TokenRoutes] Run now error:', error);
    sendJSON(res, { ok: false, error: getErrorMessage(error, 'Failed to trigger audit') }, 500);
  }
}
