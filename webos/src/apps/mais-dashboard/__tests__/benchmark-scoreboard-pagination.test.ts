import { describe, expect, it } from 'vitest';
import {
  SCOREBOARD_PAGE_SIZE,
  clampScoreboardPage,
  getScoreboardPageRows,
  getTotalScoreboardPages,
  type BenchmarkAgentRow,
} from '../benchmark-scoreboard-pagination';

function buildAgents(count: number): BenchmarkAgentRow[] {
  return Array.from({ length: count }, (_, index) => ({
    agent: `agent-${index + 1}`,
    tier: 'diamond',
    domain: 'qa',
    p1: 80 + index,
    p2: 81 + index,
    p3: 82 + index,
    final: 83 + index,
    grade: 'A',
  }));
}

describe('benchmark scoreboard pagination', () => {
  it('uses a page size of 5', () => {
    expect(SCOREBOARD_PAGE_SIZE).toBe(5);
  });

  it('computes total pages from agent count', () => {
    expect(getTotalScoreboardPages(buildAgents(0))).toBe(1);
    expect(getTotalScoreboardPages(buildAgents(5))).toBe(1);
    expect(getTotalScoreboardPages(buildAgents(6))).toBe(2);
    expect(getTotalScoreboardPages(buildAgents(12))).toBe(3);
  });

  it('clamps page numbers to the valid range', () => {
    const agents = buildAgents(12);
    expect(clampScoreboardPage(0, agents)).toBe(1);
    expect(clampScoreboardPage(2, agents)).toBe(2);
    expect(clampScoreboardPage(9, agents)).toBe(3);
  });

  it('returns five rows per full page and remainder on final page', () => {
    const agents = buildAgents(12);
    expect(getScoreboardPageRows(agents, 1).map((entry) => entry.agent)).toEqual([
      'agent-1', 'agent-2', 'agent-3', 'agent-4', 'agent-5'
    ]);
    expect(getScoreboardPageRows(agents, 2).map((entry) => entry.agent)).toEqual([
      'agent-6', 'agent-7', 'agent-8', 'agent-9', 'agent-10'
    ]);
    expect(getScoreboardPageRows(agents, 3).map((entry) => entry.agent)).toEqual([
      'agent-11', 'agent-12'
    ]);
  });
});
