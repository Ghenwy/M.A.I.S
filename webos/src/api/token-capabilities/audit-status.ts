import * as fs from 'node:fs';
import * as path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJSON } from './shared.ts';

const SCHEDULE_CONFIG_PATH = path.resolve(
  process.cwd(),
  '../.claude/Framework/config/mais-audit-schedule.json'
);

const REPORTS_DIR = path.resolve(
  process.cwd(),
  '../.claude/Framework/reports/mais-audit'
);

function readSchedulerConfig(): { enabled: boolean } {
  try {
    const raw = fs.readFileSync(SCHEDULE_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as { enabled?: boolean };
    return { enabled: parsed.enabled === true };
  } catch {
    return { enabled: false };
  }
}

function readLastReportTimestamp(): string | null {
  try {
    const entries = fs.readdirSync(REPORTS_DIR)
      .filter(f => f.startsWith('audit-') && f.endsWith('.json'))
      .sort()
      .reverse();
    if (entries.length === 0) return null;
    // Extract timestamp segment from filename: audit-{ts}-{random}.json
    const parts = entries[0].replace('audit-', '').replace('.json', '').split('-');
    return parts.slice(0, 2).join('-') || null;
  } catch {
    return null;
  }
}

export async function handleAuditStatus(
  _req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const { enabled } = readSchedulerConfig();
    const lastRun = readLastReportTimestamp();

    sendJSON(res, {
      ok: true,
      data: {
        scheduler_enabled: enabled,
        next_run: null,
        last_run: lastRun,
        last_score: null,
        last_grade: null,
        mode: enabled ? 'active' : 'stub_compat',
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch status';
    console.error('[TokenRoutes] Audit status error:', error);
    sendJSON(res, { ok: false, error: msg }, 500);
  }
}
