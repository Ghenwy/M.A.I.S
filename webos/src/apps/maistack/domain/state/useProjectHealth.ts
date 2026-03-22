/**
 * useProjectHealth - Project health data state management
 * Fetches CleanCode health metrics from /api/cleancode/health endpoint
 * Caches results for 60 seconds to reduce API load
 */

export interface HealthDimension {
  name: string;
  score: number;
  grade: string;
}

export interface ProjectHealth {
  score: number;
  grade: string;
  dimensions: HealthDimension[];
  timestamp: number;
}

export interface HealthState {
  data: ProjectHealth | null;
  loading: boolean;
  error: string | null;
}

let cachedHealth: ProjectHealth | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60_000; // 60 seconds

/**
 * Fetch project health metrics from API
 * Returns cached data if fresh, otherwise fetches new data
 */
export async function fetchProjectHealth(): Promise<HealthState> {
  // Return cache if fresh
  if (cachedHealth && Date.now() - cacheTimestamp < CACHE_TTL) {
    return { data: cachedHealth, loading: false, error: null };
  }

  try {
    const res = await fetch('/api/cleancode/health');
    if (!res.ok) {
      return { data: null, loading: false, error: `HTTP ${res.status}` };
    }

    const json = await res.json();
    cachedHealth = {
      score: json.score ?? 0,
      grade: json.grade ?? 'N/A',
      dimensions: Array.isArray(json.dimensions) ? json.dimensions : [],
      timestamp: Date.now(),
    };
    cacheTimestamp = Date.now();
    return { data: cachedHealth, loading: false, error: null };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return { data: null, loading: false, error: msg };
  }
}

/**
 * Clear cached health data to force a fresh fetch on next call
 */
export function clearHealthCache(): void {
  cachedHealth = null;
  cacheTimestamp = 0;
}
