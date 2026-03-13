import { sendJSON } from './shared';

export async function handleAuditStatus(_req: any, res: any): Promise<void> {
  try {
    sendJSON(res, {
      ok: true,
      data: {
        scheduler_enabled: true,
        next_run: null,
        last_run: null,
        last_score: null,
        last_grade: null,
        mode: 'stub_compat',
      },
    });
  } catch (error: any) {
    console.error('[TokenRoutes] Audit status error:', error);
    sendJSON(res, { ok: false, error: error.message || 'Failed to fetch status' }, 500);
  }
}
