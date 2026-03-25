import { describe, it, expect } from 'vitest';
import { FindingSchema } from '@domain/schemas/finding.js';

describe('FindingSchema', () => {
  const validFinding = {
    breadcrumb_chain: [
      { level: 0, domain: 'root', path: 'MaisRag_Test/_index.yaml', summary: 'Root index' },
      { level: 1, domain: 'shell', path: 'MaisRag_Test/shell/_index.yaml', summary: 'Shell domain' },
    ],
    file: 'src/shell/Boot.ts',
    lines: { start: 10, end: 40 },
    importance: 'critical' as const,
    extract: 'const APP_LOADERS: Record<string, () => Promise<unknown>> = {',
    validated: true,
    yaml_origin: 'MaisRag_Test/shell/_index.yaml',
  };

  it('should parse valid finding without errors', () => {
    const result = FindingSchema.safeParse(validFinding);
    expect(result.success).toBe(true);
  });

  it('should reject finding with empty breadcrumb_chain', () => {
    const invalid = { ...validFinding, breadcrumb_chain: [] };
    const result = FindingSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject finding with empty extract', () => {
    const invalid = { ...validFinding, extract: '' };
    const result = FindingSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should require validated field as boolean', () => {
    const invalid = { ...validFinding, validated: 'yes' };
    const result = FindingSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should accept optional see_also_followed', () => {
    const withSeeAlso = { ...validFinding, see_also_followed: ['src/shell/Dock.ts'] };
    const result = FindingSchema.safeParse(withSeeAlso);
    expect(result.success).toBe(true);
  });
});
