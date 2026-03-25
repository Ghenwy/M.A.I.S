import { describe, it, expect } from 'vitest';
import { Level0Schema } from '@domain/schemas/level-0.js';

describe('Level0Schema', () => {
  const validLevel0 = {
    rag_meta: {
      rag_version: '1.0.0',
      level: 0 as const,
      generated_at: '2026-01-01T00:00:00Z',
      last_verified: '2026-01-01T00:00:00Z',
      project_name: 'test-project',
    },
    domains: [
      {
        name: 'shell',
        path: 'MaisRag_Test/shell',
        index: 'MaisRag_Test/shell/_index.yaml',
        source_path: 'src/shell',
        summary: 'Shell domain containing boot and dock components',
        last_verified: '2026-01-01T00:00:00Z',
      },
    ],
  };

  it('should parse valid level-0 data without errors', () => {
    const result = Level0Schema.safeParse(validLevel0);
    expect(result.success).toBe(true);
  });

  it('should reject data with wrong level value', () => {
    const invalid = { ...validLevel0, rag_meta: { ...validLevel0.rag_meta, level: 1 } };
    const result = Level0Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject domain with empty summary', () => {
    const invalid = {
      ...validLevel0,
      domains: [{ ...validLevel0.domains[0], summary: '' }],
    };
    const result = Level0Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should accept optional fields (base_paths, passive_dirs, staleness_hours)', () => {
    const withOptional = {
      ...validLevel0,
      base_paths: { aliases: { '@shell': '/home/user/project/src/shell' } },
      passive_dirs: ['node_modules', 'dist'],
      rag_meta: { ...validLevel0.rag_meta, staleness_hours: 48 },
    };
    const result = Level0Schema.safeParse(withOptional);
    expect(result.success).toBe(true);
  });

  it('should reject domains with missing required fields', () => {
    const invalid = { ...validLevel0, domains: [{ name: 'shell' }] };
    const result = Level0Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});
