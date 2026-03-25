import type { RsiHistoryEntry } from '../types/eval';

const BASE_URL = '/api/v2';

export async function runDiagnosis(agent?: string): Promise<unknown> {
  const body = agent ? { agent } : { allEligible: true };
  const res = await fetch(`${BASE_URL}/rsi/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'diagnose', ...body })
  });
  return res.json();
}

export async function runFullCycle(agent?: string): Promise<unknown> {
  const body = agent ? { agent } : { allEligible: true };
  const res = await fetch(`${BASE_URL}/rsi/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'full', ...body })
  });
  return res.json();
}

export async function getHistory(): Promise<RsiHistoryEntry[]> {
  try {
    const res = await fetch(`${BASE_URL}/rsi/history`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.entries || [];
  } catch {
    return [];
  }
}
