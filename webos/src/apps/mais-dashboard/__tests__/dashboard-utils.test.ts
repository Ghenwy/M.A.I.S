// @vitest-environment jsdom
/**
 * dashboard-utils.test.ts
 * Tests for pure utility functions used across MAIS Dashboard components.
 *
 * NOTE: Functions below are replicated from their component sources because
 * they are defined inline (not exported). Each is labeled with its origin.
 */

import { describe, it, expect } from 'vitest';
import { mapHealthFindingsToRemediationIssues } from '../report-mappers';

// ---------------------------------------------------------------------------
// Replicated from: AgentObservatory.svelte -> agentColor(agent: string)
// Returns colour string based on agent name segment matching.
// ---------------------------------------------------------------------------
function agentColor(agent: string): string {
  if (agent.includes('cto') || agent === 'mais_cto') return '#FFD700';
  if (agent.includes('master')) return '#C41E3A';
  if (agent.includes('worker')) return '#50C878';
  return '#B8C8D8';
}

// ---------------------------------------------------------------------------
// Replicated from: PlanList.svelte -> truncate(str, max)
// ---------------------------------------------------------------------------
function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '...' : str;
}

// ---------------------------------------------------------------------------
// Replicated from: ChangelogWidget.svelte -> parseChangelog(raw)
// Returns up to 5 entries from conventional-commit lines in raw CHANGELOG text.
// ---------------------------------------------------------------------------
interface ChangelogEntry {
  hash: string;
  type: string;
  scope: string;
  msg: string;
  raw: string;
}

function parseChangelog(raw: string): ChangelogEntry[] {
  const lines = raw.split('\n');
  const results: ChangelogEntry[] = [];
  const commitRe =
    /^\*?\s*([a-f0-9]{6,12})\s+(feat|fix|chore|refactor|docs|test|ci|perf|style)(?:\(([^)]+)\))?\!?:\s*(.+)/i;
  for (const line of lines) {
    const m = line.match(commitRe);
    if (m) {
      results.push({
        hash: m[1],
        type: m[2].toLowerCase(),
        scope: m[3] ?? '',
        msg: m[4].trim(),
        raw: line.trim(),
      });
      if (results.length >= 5) break;
    }
  }
  if (results.length === 0) {
    return [
      { hash: 'f8fda19', type: 'feat', scope: 'prompts', msg: 'rewrite 28-defDashboard', raw: '' },
    ];
  }
  return results;
}

// ---------------------------------------------------------------------------
// Replicated from: TokenTrendsWidget.svelte -> formatNumber(num)
// ---------------------------------------------------------------------------
function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

// ---------------------------------------------------------------------------
// Replicated from: CleanCodePanel.svelte -> getHealthColor(score) and
// getHealthLabel(score)
// ---------------------------------------------------------------------------
function getHealthColor(score: number): string {
  if (score >= 90) return '#22c55e';
  if (score >= 75) return '#84cc16';
  if (score >= 50) return '#eab308';
  if (score >= 25) return '#f97316';
  return '#ef4444';
}

function getHealthLabel(score: number): string {
  if (score >= 90) return 'Elite';
  if (score >= 75) return 'Fuerte';
  if (score >= 50) return 'Desarrollo';
  if (score >= 25) return 'Critico';
  return 'Alerta';
}

// ---------------------------------------------------------------------------
// Replicated from: CleanCodePanel.svelte -> calculateRingOffset(score)
// RING_CIRCUMFERENCE = 2 * PI * (( 140 - 10 ) / 2) = 2 * PI * 65
// ---------------------------------------------------------------------------
const RING_CIRCUMFERENCE = 2 * Math.PI * 65;
function calculateRingOffset(score: number): number {
  return RING_CIRCUMFERENCE - (score / 100) * RING_CIRCUMFERENCE;
}

// ---------------------------------------------------------------------------
// Replicated from: TierDonut.svelte — segment dasharray math
// CIRCUMFERENCE = 2 * PI * 38, GAP_PX = 3
// ---------------------------------------------------------------------------
const DONUT_CIRCUMFERENCE = 2 * Math.PI * 38;
const GAP_PX = 3;

function buildSegmentDash(count: number, total: number): string {
  const arc = (count / total) * DONUT_CIRCUMFERENCE;
  const dash = Math.max(0, arc - GAP_PX);
  return `${dash} ${DONUT_CIRCUMFERENCE - dash}`;
}

// ===========================================================================
// TESTS
// ===========================================================================

describe('agentColor', () => {
  it('should return gold for cto agent', () => {
    expect(agentColor('mais_cto')).toBe('#FFD700');
  });

  it('should return gold when agent name includes "cto"', () => {
    expect(agentColor('mais_cto_backup')).toBe('#FFD700');
  });

  it('should return burgundy for master agents', () => {
    expect(agentColor('mais_front_master')).toBe('#C41E3A');
    expect(agentColor('mais_back_master')).toBe('#C41E3A');
  });

  it('should return emerald green for worker agents', () => {
    expect(agentColor('mais_front_worker_one')).toBe('#50C878');
    expect(agentColor('mais_qa_worker_two')).toBe('#50C878');
  });

  it('should return diamond silver for diamond agents (no cto/master/worker)', () => {
    expect(agentColor('mais_front_one')).toBe('#B8C8D8');
    expect(agentColor('unknown_agent')).toBe('#B8C8D8');
  });
});

describe('truncate', () => {
  it('should return the original string when it is within max length', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });

  it('should truncate and append ellipsis when string exceeds max', () => {
    expect(truncate('hello world', 5)).toBe('hello...');
  });

  it('should handle exact boundary length without truncation', () => {
    expect(truncate('abc', 3)).toBe('abc');
  });

  it('should handle empty string', () => {
    expect(truncate('', 5)).toBe('');
  });
});

describe('parseChangelog', () => {
  it('should parse a valid conventional commit line', () => {
    const raw = `* a1b2c3d feat(agents): add new agent tier`;
    const entries = parseChangelog(raw);
    expect(entries.length).toBeGreaterThanOrEqual(1);
    expect(entries[0].type).toBe('feat');
    expect(entries[0].scope).toBe('agents');
    expect(entries[0].hash).toBe('a1b2c3d');
  });

  it('should parse fix commits correctly', () => {
    const raw = `* def1234 fix(auth): handle token expiry`;
    const entries = parseChangelog(raw);
    expect(entries[0].type).toBe('fix');
    expect(entries[0].msg).toBe('handle token expiry');
  });

  it('should return fixture data when raw input has no matching commits', () => {
    const entries = parseChangelog('no conventional commits here');
    expect(entries.length).toBeGreaterThan(0);
    // Fixture always has at least one feat entry
    expect(entries.some(e => e.type === 'feat')).toBe(true);
  });

  it('should cap results at 5 entries', () => {
    const lines = Array.from({ length: 10 }, (_, i) =>
      `* abcdef${i} feat(scope): message ${i}`
    ).join('\n');
    const entries = parseChangelog(lines);
    expect(entries.length).toBeLessThanOrEqual(5);
  });

  it('should handle empty string input and return fixture', () => {
    const entries = parseChangelog('');
    expect(entries.length).toBeGreaterThan(0);
  });
});

describe('formatNumber', () => {
  it('should format millions with M suffix', () => {
    expect(formatNumber(1_500_000)).toBe('1.5M');
  });

  it('should format thousands with K suffix', () => {
    expect(formatNumber(2_500)).toBe('2.5K');
  });

  it('should return plain string for values below 1000', () => {
    expect(formatNumber(42)).toBe('42');
    expect(formatNumber(999)).toBe('999');
  });

  it('should handle zero', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('should handle exactly 1000', () => {
    expect(formatNumber(1_000)).toBe('1.0K');
  });
});

describe('getHealthColor', () => {
  it('should return green for score >= 90', () => {
    expect(getHealthColor(90)).toBe('#22c55e');
    expect(getHealthColor(100)).toBe('#22c55e');
  });

  it('should return lime for score 75-89', () => {
    expect(getHealthColor(75)).toBe('#84cc16');
    expect(getHealthColor(89)).toBe('#84cc16');
  });

  it('should return yellow for score 50-74', () => {
    expect(getHealthColor(50)).toBe('#eab308');
    expect(getHealthColor(74)).toBe('#eab308');
  });

  it('should return orange for score 25-49', () => {
    expect(getHealthColor(25)).toBe('#f97316');
    expect(getHealthColor(49)).toBe('#f97316');
  });

  it('should return red for score below 25', () => {
    expect(getHealthColor(0)).toBe('#ef4444');
    expect(getHealthColor(24)).toBe('#ef4444');
  });
});

describe('getHealthLabel', () => {
  it('should return Elite for score >= 90', () => {
    expect(getHealthLabel(95)).toBe('Elite');
  });

  it('should return Fuerte for score 75-89', () => {
    expect(getHealthLabel(80)).toBe('Fuerte');
  });

  it('should return Desarrollo for score 50-74', () => {
    expect(getHealthLabel(60)).toBe('Desarrollo');
  });

  it('should return Critico for score 25-49', () => {
    expect(getHealthLabel(30)).toBe('Critico');
  });

  it('should return Alerta for score below 25', () => {
    expect(getHealthLabel(10)).toBe('Alerta');
    expect(getHealthLabel(0)).toBe('Alerta');
  });
});

describe('mapHealthFindingsToRemediationIssues', () => {
  it('should map framework health findings into remediation issues', () => {
    const issues = mapHealthFindingsToRemediationIssues({
      findings: [
        {
          source: 'rules-frontmatter',
          code: 'RULES-FRONTMATTER-INVALID',
          severity: 'MEDIUM',
          message: 'README.md: Missing required field: id',
          details: { file: 'README.md' }
        }
      ]
    });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      id: 'RULES-FRONTMATTER-INVALID',
      severity: 'MEDIUM',
      type: 'rules-frontmatter',
      description: 'README.md: Missing required field: id',
      file: 'README.md',
      status: 'open'
    });
  });

  it('should extract alternative file fields from finding details', () => {
    const issues = mapHealthFindingsToRemediationIssues({
      findings: [
        {
          source: 'rules-drift',
          code: 'RULES-DRIFT-DETECTED',
          severity: 'HIGH',
          message: 'Rule drift in shared copy',
          details: { copy_file: '.claude/agents/shared/rules.md' }
        }
      ]
    });

    expect(issues[0]?.file).toBe('.claude/agents/shared/rules.md');
  });

  it('should normalize invalid severities to LOW and tolerate missing findings', () => {
    expect(mapHealthFindingsToRemediationIssues({})).toEqual([]);

    const issues = mapHealthFindingsToRemediationIssues({
      findings: [
        {
          source: 'health',
          severity: 'warn',
          message: 'Unknown severity example'
        }
      ]
    });

    expect(issues[0]).toMatchObject({
      severity: 'LOW',
      type: 'health',
      description: 'Unknown severity example'
    });
  });
});

describe('calculateRingOffset', () => {
  it('should return 0 offset for 100% score', () => {
    expect(calculateRingOffset(100)).toBeCloseTo(0, 5);
  });

  it('should return full circumference offset for 0% score', () => {
    expect(calculateRingOffset(0)).toBeCloseTo(RING_CIRCUMFERENCE, 5);
  });

  it('should return half circumference offset for 50% score', () => {
    expect(calculateRingOffset(50)).toBeCloseTo(RING_CIRCUMFERENCE / 2, 5);
  });
});

describe('buildSegmentDash (TierDonut math)', () => {
  it('should produce non-negative dash value', () => {
    const dash = buildSegmentDash(1, 34);
    expect(dash).not.toContain('-');
    const [dashPart] = dash.split(' ');
    expect(Number(dashPart)).toBeGreaterThanOrEqual(0);
  });

  it('should produce larger arc for larger count', () => {
    const small = buildSegmentDash(1, 34);
    const large = buildSegmentDash(14, 34);
    const [smallDash] = small.split(' ').map(Number);
    const [largeDash] = large.split(' ').map(Number);
    expect(largeDash).toBeGreaterThan(smallDash);
  });

  it('should handle full count (100%) producing max arc minus gap', () => {
    const dash = buildSegmentDash(34, 34);
    const [dashPart] = dash.split(' ').map(Number);
    expect(dashPart).toBeCloseTo(DONUT_CIRCUMFERENCE - GAP_PX, 3);
  });
});
