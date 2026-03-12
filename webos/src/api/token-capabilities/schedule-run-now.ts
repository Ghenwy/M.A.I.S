import { sendJSON } from './shared';

export async function handleRunNow(_req: any, res: any): Promise<void> {
  try {
    sendJSON(res, {
      success: true,
      mode: 'stub_compat',
      results: {
        message: 'Audit triggered successfully',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('[TokenRoutes] Run now error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to trigger audit' }, 500);
  }
}
