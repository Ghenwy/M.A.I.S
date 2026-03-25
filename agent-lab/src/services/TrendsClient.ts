import type { TrendsResponse } from '../types/eval';

const BASE_URL = '/api/v2';

/**
 * Fetches per-agent sparkline history and sustained improvement flags.
 * Returns empty structure when history.jsonl does not exist yet.
 */
export async function fetchTrends(): Promise<TrendsResponse> {
  try {
    const res = await fetch(`${BASE_URL}/rsi/history/trends`);
    if (!res.ok) return { sessions: 0, agents: {}, improvements: {} };
    return await res.json();
  } catch {
    return { sessions: 0, agents: {}, improvements: {} };
  }
}
