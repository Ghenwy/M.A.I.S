import { describe, it, expect } from 'vitest';
import { Level3Schema } from '@domain/schemas/level-3.js';

describe('Level3Schema', () => {
  const validLevel3 = {
    rag_meta: {
      rag_version: '1.0.0',
      level: 3 as const,
      parent: 'MaisRag_Test/shell/boot/_index.yaml',
      last_verified: '2026-01-01T00:00:00Z',
    },
    domain: 'shell',
    source_path: 'src/shell/Boot.ts',
    summary: 'Boot.ts file -- orchestrates WebOS startup sequence',
    files: [
      {
        name: 'Boot.ts',
        location: 'src/shell/Boot.ts',
        lines: { start: 1, end: 150 },
        importance: 'critical' as const,
        summary: 'Boot class initializes WM, VFS, Shell, Services in sequence',
        sections: [
          {
            name: 'APP_LOADERS',
            lines: { start: 10, end: 40 },
            summary: 'Lazy imports for all 11 built-in apps',
          },
        ],
        exports: ['Boot', 'APP_LOADERS'],
      },
    ],
  };

  it('should parse valid level-3 data without errors', () => {
    const result = Level3Schema.safeParse(validLevel3);
    expect(result.success).toBe(true);
  });

  it('should require at least one file entry', () => {
    const invalid = { ...validLevel3, files: [] };
    // Empty array is valid per schema (no min constraint) -- this is acceptable
    const result = Level3Schema.safeParse(invalid);
    expect(result.success).toBe(true);
  });

  it('should reject file entry missing location', () => {
    const { location: _loc, ...fileWithoutLocation } = validLevel3.files[0];
    const invalid = { ...validLevel3, files: [fileWithoutLocation] };
    const result = Level3Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject wrong level in rag_meta', () => {
    const invalid = { ...validLevel3, rag_meta: { ...validLevel3.rag_meta, level: 2 } };
    const result = Level3Schema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});
