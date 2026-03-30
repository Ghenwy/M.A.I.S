import { describe, it, expect } from 'vitest';
import { Level1Schema } from '@domain/schemas/level-1.js';

describe('Level1Schema', () => {
  const validLevel1 = {
    rag_meta: {
      rag_version: '1.0.0',
      level: 1 as const,
      parent: 'MaisRag_Test/_index.yaml',
      last_verified: '2026-01-01T00:00:00Z',
    },
    domain: 'shell',
    source_path: 'src/shell',
    summary: 'Shell domain with Boot, Dock, TopPanel, DesktopIcons components',
  };

  it('should parse valid level-1 data without errors', () => {
    const result = Level1Schema.safeParse(validLevel1);
    expect(result.success).toBe(true);
  });

  it('should reject data with wrong level value', () => {
    const invalid = { ...validLevel1, rag_meta: { ...validLevel1.rag_meta, level: 0 } };
    const result = Level1Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject empty summary', () => {
    const invalid = { ...validLevel1, summary: '' };
    const result = Level1Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should accept optional children array', () => {
    const withChildren = {
      ...validLevel1,
      children: [{
        name: 'shell/Boot',
        path: 'MaisRag_Test/shell/Boot',
        index: 'MaisRag_Test/shell/Boot/_index.yaml',
        source_path: 'src/shell/Boot.ts',
        summary: 'Boot orchestrator initializes WebOS',
        last_verified: '2026-01-01T00:00:00Z',
      }],
    };
    const result = Level1Schema.safeParse(withChildren);
    expect(result.success).toBe(true);
  });
});
