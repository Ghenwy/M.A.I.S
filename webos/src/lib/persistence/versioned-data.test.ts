import { describe, expect, it } from 'vitest';
import {
  normalizeAgentMemoryEntries,
  normalizeFrameworkMemoryEntries,
  normalizeMaisSections,
  normalizeBenchmarkData,
  parseVersionedJsonText
} from './versioned-data.ts';

describe('versioned-data', () => {
  it('parses legacy agent memory entries', () => {
    const entries = normalizeAgentMemoryEntries({
      'MB-001': {
        agent: 'mais_back_one',
        scope: 'api/users',
        timestamp: '2026-03-12T10:00:00.000Z'
      }
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: 'MB-001',
      agent: 'mais_back_one'
    });
  });

  it('parses versioned framework memory entries', () => {
    const entries = normalizeFrameworkMemoryEntries({
      schema: 'framework-memory.v1',
      version: 'v1',
      producer: 'test',
      generated_at: '2026-03-12T10:00:00.000Z',
      data: {
        knowledge_base: {
          entries: [
            { id: 'K-001', trigger: 'memory_schema', details: 'reader upgraded' }
          ]
        }
      }
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      id: 'K-001',
      trigger: 'memory_schema'
    });
  });

  it('normalizes mais sections from legacy flat behaviors', () => {
    const sections = normalizeMaisSections({
      behaviors: {
        positive: [{ id: 'P-001' }],
        negative: [{ id: 'N-001' }]
      }
    });

    expect(sections.technical.positive).toHaveLength(1);
    expect(sections.technical.negative).toHaveLength(1);
  });

  it('normalizes benchmark data from legacy scores payload without changing route contract', () => {
    const raw = JSON.stringify({
      generated: '2026-03-12T08:56:19.783Z',
      scores: [
        {
          agent: 'mais_back_one',
          tier: 'diamond',
          total: 75,
          grade: 'B'
        }
      ]
    });

    const parsed = parseVersionedJsonText<Record<string, unknown>>(raw);
    const benchmark = normalizeBenchmarkData(parsed);

    expect(benchmark.agents).toHaveLength(1);
    expect(benchmark.agents[0]).toMatchObject({
      agent: 'mais_back_one',
      total: 75
    });
    expect(benchmark.byTier.diamond).toEqual({ avg: 75, count: 1 });
    expect(benchmark.regression.regressions).toEqual([]);
  });

  it('normalizes versioned benchmark data with existing byTier and regression', () => {
    const benchmark = normalizeBenchmarkData({
      schema: 'eval-benchmark.v1',
      version: 'v1',
      producer: 'agent-eval-autopilot',
      generated_at: '2026-03-12T10:00:00.000Z',
      data: {
        generated: '2026-03-12T08:56:19.783Z',
        iteration: 4,
        agents: [{ agent: 'mais_qa_one', tier: 'diamond', total: 78 }],
        byTier: { diamond: { avg: 78, count: 1 } },
        regression: { regressions: [], improvements: ['mais_qa_one'], stable: [] }
      }
    });

    expect(benchmark.iteration).toBe(4);
    expect(benchmark.byTier.diamond).toEqual({ avg: 78, count: 1 });
    expect(benchmark.regression.improvements).toEqual(['mais_qa_one']);
  });
});
