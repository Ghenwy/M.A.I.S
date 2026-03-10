import type { PipelineRunEntry } from '../types/eval';

export async function fetchPipelineHistory(): Promise<PipelineRunEntry[]> {
  try {
    const res = await fetch('/api/pipeline/history');
    if (!res.ok) return [];
    const data = await res.json();
    return data.entries || [];
  } catch {
    return [];
  }
}
