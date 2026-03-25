import { describe, it, expect } from 'vitest';
import {
  mergeFindings,
  prioritizeByImportance,
  filterValidated,
} from '@domain/rules/navigation-rules.js';
import type { Finding } from '@domain/schemas/finding.js';

const makeFinding = (
  file: string,
  importance: Finding['importance'],
  validated = true,
  start = 1,
  end = 10,
): Finding => ({
  breadcrumb_chain: [{ level: 0, domain: 'root', path: '_index.yaml', summary: 'root' }],
  file,
  lines: { start, end },
  importance,
  extract: `// code from ${file}`,
  validated,
  yaml_origin: '_index.yaml',
});

describe('navigation-rules', () => {
  describe('prioritizeByImportance', () => {
    it('should sort critical before high before medium before low', () => {
      const findings = [
        makeFinding('low.ts', 'low'),
        makeFinding('critical.ts', 'critical'),
        makeFinding('medium.ts', 'medium'),
        makeFinding('high.ts', 'high'),
      ];
      const sorted = prioritizeByImportance(findings);
      expect(sorted[0].file).toBe('critical.ts');
      expect(sorted[1].file).toBe('high.ts');
      expect(sorted[2].file).toBe('medium.ts');
      expect(sorted[3].file).toBe('low.ts');
    });

    it('should not mutate the original array', () => {
      const findings = [makeFinding('a.ts', 'low'), makeFinding('b.ts', 'critical')];
      const original = [...findings];
      prioritizeByImportance(findings);
      expect(findings[0].file).toBe(original[0].file);
    });
  });

  describe('mergeFindings', () => {
    it('should deduplicate findings with same file+lines', () => {
      const f1 = makeFinding('Boot.ts', 'critical', true, 1, 10);
      const f2 = makeFinding('Boot.ts', 'critical', true, 1, 10); // duplicate
      const f3 = makeFinding('Dock.ts', 'high', true, 5, 20);
      const merged = mergeFindings([[f1, f3], [f2]]);
      expect(merged).toHaveLength(2);
    });

    it('should preserve findings from different files', () => {
      const f1 = makeFinding('a.ts', 'critical');
      const f2 = makeFinding('b.ts', 'high');
      const merged = mergeFindings([[f1], [f2]]);
      expect(merged).toHaveLength(2);
    });
  });

  describe('filterValidated', () => {
    it('should remove unvalidated findings', () => {
      const findings = [
        makeFinding('valid.ts', 'high', true),
        makeFinding('invalid.ts', 'medium', false),
      ];
      const filtered = filterValidated(findings);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].file).toBe('valid.ts');
    });
  });
});
