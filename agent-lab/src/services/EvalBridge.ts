import type { EvalBenchmarkResult, SseEvent } from '../types/eval';

const BASE_URL = '/api/v2';

export async function fetchBenchmark(): Promise<EvalBenchmarkResult | null> {
  try {
    const res = await fetch(`${BASE_URL}/eval/benchmark`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchBaseline(): Promise<unknown> {
  try {
    const res = await fetch(`${BASE_URL}/eval/baseline`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function subscribeSSE(onEvent: (event: SseEvent) => void): () => void {
  const source = new EventSource(`${BASE_URL}/events`);

  source.onmessage = (ev) => {
    try {
      const parsed: SseEvent = JSON.parse(ev.data);
      onEvent(parsed);
    } catch {
      // Ignore unparseable events
    }
  };

  source.onerror = () => {
    source.close();
  };

  return () => source.close();
}
