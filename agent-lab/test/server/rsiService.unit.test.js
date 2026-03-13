// @vitest-environment node
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

// Mock the history-repository service before importing rsi-api service
vi.mock('../../server/capabilities/history-repository/service.js', () => ({
  loadTrendSessions: vi.fn(),
  loadRsiHistory: vi.fn(),
  loadRsiDiagnosis: vi.fn(),
  loadEvalBenchmark: vi.fn(),
  loadEvalBaseline: vi.fn(),
  loadEvalReport: vi.fn(),
  appendHistory: vi.fn(),
}));

import {
  getHistoryTrends,
  reviewPatch,
} from '../../server/capabilities/rsi-api/service.js';

import { loadTrendSessions } from '../../server/capabilities/history-repository/service.js';

// ============================================================
// getHistoryTrends()
// ============================================================

describe('getHistoryTrends()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return zero-value structure when there are no sessions', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([]);

    // Act
    const result = getHistoryTrends();

    // Assert
    expect(result.sessions).toBe(0);
    expect(result.agents).toStrictEqual({});
    expect(result.improvements).toStrictEqual({});
  });

  it('should aggregate scores per agent across sessions', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([
      {
        timestamp: '2026-03-10T10:00:00Z',
        agents: [
          { agent: 'mais_qa_one', scores: { sc: 80, cq: 85, td: 75, total: 80 } },
        ],
      },
      {
        timestamp: '2026-03-11T10:00:00Z',
        agents: [
          { agent: 'mais_qa_one', scores: { sc: 85, cq: 88, td: 80, total: 84 } },
        ],
      },
    ]);

    // Act
    const result = getHistoryTrends();

    // Assert
    expect(result.sessions).toBe(2);
    expect(result.agents['mais_qa_one']).toHaveLength(2);
    expect(result.agents['mais_qa_one'][0].sc).toBe(80);
    expect(result.agents['mais_qa_one'][1].sc).toBe(85);
  });

  it('should return improvements:false for all dimensions when fewer than 3 sessions for an agent', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([
      {
        timestamp: '2026-03-10T10:00:00Z',
        agents: [{ agent: 'mais_back_one', scores: { sc: 80, cq: 80, td: 80, total: 80 } }],
      },
      {
        timestamp: '2026-03-11T10:00:00Z',
        agents: [{ agent: 'mais_back_one', scores: { sc: 85, cq: 85, td: 85, total: 85 } }],
      },
    ]);

    // Act
    const result = getHistoryTrends();

    // Assert: fewer than 3 data points -> all false
    expect(result.improvements['mais_back_one'].sc).toBe(false);
    expect(result.improvements['mais_back_one'].cq).toBe(false);
    expect(result.improvements['mais_back_one'].td).toBe(false);
    expect(result.improvements['mais_back_one'].total).toBe(false);
  });

  it('should return improvements:true when last 3 values are monotonically increasing', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([
      {
        timestamp: '2026-03-10T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 70, cq: 70, td: 70, total: 70 } }],
      },
      {
        timestamp: '2026-03-11T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 75, cq: 75, td: 75, total: 75 } }],
      },
      {
        timestamp: '2026-03-12T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 80, cq: 80, td: 80, total: 80 } }],
      },
    ]);

    // Act
    const result = getHistoryTrends();

    // Assert: strict monotonic increase over last 3 -> true
    expect(result.improvements['mais_qa_one'].sc).toBe(true);
    expect(result.improvements['mais_qa_one'].total).toBe(true);
  });

  it('should return improvements:false when last 3 values are non-monotonic', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([
      {
        timestamp: '2026-03-10T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 80, cq: 80, td: 80, total: 80 } }],
      },
      {
        timestamp: '2026-03-11T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 75, cq: 75, td: 75, total: 75 } }],
      },
      {
        timestamp: '2026-03-12T10:00:00Z',
        agents: [{ agent: 'mais_qa_one', scores: { sc: 82, cq: 82, td: 82, total: 82 } }],
      },
    ]);

    // Act
    const result = getHistoryTrends();

    // Assert: dip in middle -> not monotonically increasing -> false
    expect(result.improvements['mais_qa_one'].sc).toBe(false);
  });

  it('should handle multiple agents in the same sessions independently', () => {
    // Arrange
    const sessions = [
      {
        timestamp: '2026-03-10T10:00:00Z',
        agents: [
          { agent: 'mais_qa_one', scores: { sc: 70, cq: 70, td: 70, total: 70 } },
          { agent: 'mais_back_one', scores: { sc: 60, cq: 60, td: 60, total: 60 } },
        ],
      },
      {
        timestamp: '2026-03-11T10:00:00Z',
        agents: [
          { agent: 'mais_qa_one', scores: { sc: 75, cq: 75, td: 75, total: 75 } },
          { agent: 'mais_back_one', scores: { sc: 55, cq: 55, td: 55, total: 55 } },
        ],
      },
      {
        timestamp: '2026-03-12T10:00:00Z',
        agents: [
          { agent: 'mais_qa_one', scores: { sc: 80, cq: 80, td: 80, total: 80 } },
          { agent: 'mais_back_one', scores: { sc: 50, cq: 50, td: 50, total: 50 } },
        ],
      },
    ];
    loadTrendSessions.mockReturnValue(sessions);

    // Act
    const result = getHistoryTrends();

    // Assert: qa_one improves, back_one degrades
    expect(result.improvements['mais_qa_one'].total).toBe(true);
    expect(result.improvements['mais_back_one'].total).toBe(false);
  });

  it('should report correct total session count', () => {
    // Arrange
    loadTrendSessions.mockReturnValue([
      { timestamp: '2026-03-10T10:00:00Z', agents: [{ agent: 'a', scores: { sc: 1, cq: 1, td: 1, total: 1 } }] },
      { timestamp: '2026-03-11T10:00:00Z', agents: [{ agent: 'a', scores: { sc: 2, cq: 2, td: 2, total: 2 } }] },
      { timestamp: '2026-03-12T10:00:00Z', agents: [{ agent: 'a', scores: { sc: 3, cq: 3, td: 3, total: 3 } }] },
      { timestamp: '2026-03-13T10:00:00Z', agents: [{ agent: 'a', scores: { sc: 4, cq: 4, td: 4, total: 4 } }] },
    ]);

    // Act
    const result = getHistoryTrends();

    // Assert
    expect(result.sessions).toBe(4);
  });
});

// ============================================================
// reviewPatch() -- pure function, no I/O
// ============================================================

describe('reviewPatch()', () => {
  it('should return approved:false always (manual review required)', () => {
    // Arrange
    const body = { agentName: 'mais_qa_one', proposedPatch: 'add P0 instruction', dryRun: true };

    // Act
    const result = reviewPatch(body);

    // Assert
    expect(result.approved).toBe(false);
    expect(result.reason).toMatch(/manual review required/i);
  });

  it('should echo agentName and proposedPatch back in the response', () => {
    // Arrange
    const body = {
      agentName: 'mais_back_master',
      proposedPatch: '## added section',
      dryRun: false,
    };

    // Act
    const result = reviewPatch(body);

    // Assert
    expect(result.agentName).toBe('mais_back_master');
    expect(result.proposedPatch).toBe('## added section');
    expect(result.dryRun).toBe(false);
  });

  it('should default dryRun to true when not specified', () => {
    // Arrange
    const body = { agentName: 'mais_cto', proposedPatch: 'patch text' };

    // Act
    const result = reviewPatch(body);

    // Assert
    expect(result.dryRun).toBe(true);
  });

  it('should return a timestamp in ISO 8601 format', () => {
    // Act
    const result = reviewPatch({ agentName: 'mais_qa_two', proposedPatch: 'x' });

    // Assert: timestamps must be parseable ISO strings
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
  });

  it('should handle undefined body gracefully without throwing', () => {
    // Act + Assert: must not throw
    expect(() => reviewPatch(undefined)).not.toThrow();
    const result = reviewPatch(undefined);
    expect(result.approved).toBe(false);
  });

  it('should handle empty body without throwing', () => {
    // Act + Assert
    expect(() => reviewPatch({})).not.toThrow();
    const result = reviewPatch({});
    expect(result.approved).toBe(false);
  });
});
