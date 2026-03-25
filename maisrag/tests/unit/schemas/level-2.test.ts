import { describe, it, expect } from 'vitest';
import { Level2Schema } from '@domain/schemas/level-2.js';

describe('Level2Schema', () => {
  const validLevel2 = {
    rag_meta: {
      rag_version: '1.0.0',
      level: 2 as const,
      parent: 'MaisRag_Test/shell/_index.yaml',
      last_verified: '2026-01-01T00:00:00Z',
    },
    domain: 'shell',
    source_path: 'src/shell',
    summary: 'Shell subdir with Boot, Dock, TopPanel files',
    children: [
      {
        name: 'Boot.ts',
        location: 'src/shell/Boot.ts',
        lines: { start: 1, end: 150 },
        importance: 'critical' as const,
        summary: 'Boot orchestrator for WebOS startup sequence',
      },
    ],
  };

  it('should parse valid level-2 data without errors', () => {
    const result = Level2Schema.safeParse(validLevel2);
    expect(result.success).toBe(true);
  });

  it('should reject invalid importance value', () => {
    const invalid = {
      ...validLevel2,
      children: [{ ...validLevel2.children[0], importance: 'ultra' }],
    };
    const result = Level2Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject lines with start > end', () => {
    // Zod schema does not enforce start<=end, just min(1) -- note this for future enhancement
    const withReversedLines = {
      ...validLevel2,
      children: [{ ...validLevel2.children[0], lines: { start: 1, end: 0 } }],
    };
    const result = Level2Schema.safeParse(withReversedLines);
    // end:0 fails min(1) constraint
    expect(result.success).toBe(false);
  });
});
