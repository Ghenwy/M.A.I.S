export interface BenchmarkAgentRow {
  agent: string;
  tier: string;
  domain: string;
  p1: number;
  p2: number;
  p3: number;
  final: number;
  grade: string;
}

export const SCOREBOARD_PAGE_SIZE = 5;

export function getTotalScoreboardPages(
  agents: BenchmarkAgentRow[],
  pageSize = SCOREBOARD_PAGE_SIZE
): number {
  if (agents.length === 0) return 1;
  return Math.max(1, Math.ceil(agents.length / pageSize));
}

export function clampScoreboardPage(
  page: number,
  agents: BenchmarkAgentRow[],
  pageSize = SCOREBOARD_PAGE_SIZE
): number {
  const totalPages = getTotalScoreboardPages(agents, pageSize);
  if (!Number.isFinite(page) || page < 1) return 1;
  if (page > totalPages) return totalPages;
  return Math.floor(page);
}

export function getScoreboardPageRows(
  agents: BenchmarkAgentRow[],
  page: number,
  pageSize = SCOREBOARD_PAGE_SIZE
): BenchmarkAgentRow[] {
  const safePage = clampScoreboardPage(page, agents, pageSize);
  const start = (safePage - 1) * pageSize;
  return agents.slice(start, start + pageSize);
}
