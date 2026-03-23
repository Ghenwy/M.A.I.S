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
    // API wraps response: { ok, data: { score, grade, dimensions: Record<string,number> } }
    // Each dimension is scored 0–25 (4 × 25 = 100 total). Normalize to 0–100 for bar rendering.
    const payload = json.data ?? json;
    const rawDims = payload.dimensions ?? {};
    const DIM_MAX = 25;
    const dimensions: HealthDimension[] = Array.isArray(rawDims)
      ? rawDims
      : Object.entries(rawDims as Record<string, number>).map(([name, raw]) => {
          const pct = Math.round((raw / DIM_MAX) * 100);
          return {
            name,
            score: pct,
            grade: pct >= 90 ? 'A' : pct >= 75 ? 'B' : pct >= 60 ? 'C' : 'D',
          };
        });
    cachedHealth = {
      score: payload.score ?? 0,
      grade: payload.grade ?? 'N/A',
      dimensions,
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
