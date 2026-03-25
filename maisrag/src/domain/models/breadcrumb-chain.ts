import type { BreadcrumbNode } from '../schemas/finding.js';

export type BreadcrumbChain = BreadcrumbNode[];

export function buildBreadcrumb(
  level: 0 | 1 | 2 | 3,
  domain: string,
  path: string,
  summary: string,
): BreadcrumbNode {
  return { level, domain, path, summary };
}
