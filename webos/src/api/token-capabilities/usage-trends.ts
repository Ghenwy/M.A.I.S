import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { resolveTokenProjectModule, sendJSON, tokenRequire } from './shared.ts';

const usageTrendsSchema = z.object({
  period: z.enum(['7d', '30d', '90d']).optional().default('7d'),
});

type RawTrendRow = {
  timestamp?: string;
  date?: string;
  tokens?: number;
  total_tokens?: number;
  files_count?: number;
  avg_files_count?: number;
};

type TrendPoint = {
  date: string;
  tokens: number;
  files: number;
};

function toFiniteNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function normalizeTrendDate(row: RawTrendRow): string {
  const source = row.date ?? row.timestamp;
  if (!source) return new Date(0).toISOString().slice(0, 10);

  const date = new Date(source);
  if (Number.isNaN(date.getTime())) {
    return String(source).slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function aggregateTrendRows(rows: RawTrendRow[]): TrendPoint[] {
  const daily = new Map<string, TrendPoint>();

  for (const row of rows) {
    const date = normalizeTrendDate(row);
    const current = daily.get(date) ?? { date, tokens: 0, files: 0 };
    current.tokens += toFiniteNumber(row.tokens ?? row.total_tokens);
    current.files += toFiniteNumber(row.files_count ?? row.avg_files_count);
    daily.set(date, current);
  }

  return [...daily.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export async function handleUsageTrends(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const host = Array.isArray(req.headers.host) ? req.headers.host[0] : req.headers.host;
    const url = new URL(req.url ?? '/', `http://${host ?? 'localhost'}`);
    const period = url.searchParams.get('period') || '7d';
    const validated = usageTrendsSchema.safeParse({ period });
    if (!validated.success) {
      sendJSON(res, { ok: false, error: validated.error.issues[0].message }, 400);
      return;
    }

    const storePath = resolveTokenProjectModule('.claude', 'core', 'scripts', 'token-audit', 'trends', 'trends-store');
    const { getTrends } = tokenRequire(storePath);
    const trends = await getTrends(period);
    const data = aggregateTrendRows(Array.isArray(trends) ? trends : []);
    const totalTokens = data.reduce((sum, item) => sum + item.tokens, 0);
    const avgTokens = data.length > 0 ? Math.round(totalTokens / data.length) : 0;

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (data.length >= 2) {
      const recent = data.slice(-3);
      const first = recent[0].tokens;
      const last = recent[recent.length - 1].tokens;
      const diff = last - first;
      const threshold = first * 0.1;
      if (diff > threshold) trend = 'increasing';
      else if (diff < -threshold) trend = 'decreasing';
    }

    sendJSON(res, {
      ok: true,
      data: {
        period,
        data,
        summary: {
          total_tokens: totalTokens,
          avg_tokens: avgTokens,
          trend,
        },
      },
    });
  } catch (error: unknown) {
    console.error('[TokenRoutes] Usage trends error:', error);
    sendJSON(res, { ok: false, error: 'almacén de tendencias no disponible', code: 'TRENDS_STORE_UNAVAILABLE' }, 500);
  }
}
