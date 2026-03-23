import type { PipelineRunEntry } from '../types/eval';

export async function fetchPipelineHistory(): Promise<PipelineRunEntry[]> {
  try {
    const res = await fetch('/api/v2/pipeline/history');
    if (!res.ok) return [];
    const data = await res.json();
    return data.entries || [];
  } catch {
    return [];
  }
}
