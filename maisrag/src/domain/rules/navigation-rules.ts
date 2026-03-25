import type { Finding } from '../schemas/finding.js';

const IMPORTANCE_ORDER: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export function prioritizeByImportance(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const scoreA = IMPORTANCE_ORDER[a.importance] ?? 0;
    const scoreB = IMPORTANCE_ORDER[b.importance] ?? 0;
    return scoreB - scoreA;
  });
}

export function mergeFindings(findingGroups: Finding[][]): Finding[] {
  const merged: Finding[] = [];
  const seen = new Set<string>();

  for (const group of findingGroups) {
    for (const finding of group) {
      const key = `${finding.file}:${finding.lines.start}:${finding.lines.end}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(finding);
      }
    }
  }

  return merged;
}

export function filterValidated(findings: Finding[]): Finding[] {
  return findings.filter((f) => f.validated);
}
