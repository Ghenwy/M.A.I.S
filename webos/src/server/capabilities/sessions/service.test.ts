import * as path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const readdirMock = vi.fn();
const statMock = vi.fn();
const readFileMock = vi.fn();
const homedirMock = vi.fn(() => '/mock-home');

vi.mock('node:os', () => ({
  default: {},
  homedir: homedirMock
}));

vi.mock('node:fs/promises', () => ({
  default: {},
  readdir: readdirMock,
  stat: statMock,
  readFile: readFileMock
}));

describe('getSessionIntelligence', () => {
  beforeEach(() => {
    vi.resetModules();
    readdirMock.mockReset();
    statMock.mockReset();
    readFileMock.mockReset();
    homedirMock.mockReturnValue('/mock-home');
  });

  it('counts legacy and versioned memory files without changing session_metrics route behavior', async () => {
    readdirMock.mockResolvedValue(['latest-session.jsonl']);
    statMock.mockResolvedValue({ mtimeMs: 1_000 });
    readFileMock.mockImplementation(async (filePath: string) => {
      if (filePath.endsWith('latest-session.jsonl')) {
        return [
          JSON.stringify({ type: 'user' }),
          JSON.stringify({ type: 'assistant' }),
          JSON.stringify({ type: 'assistant' })
        ].join('\n');
      }
      if (filePath.endsWith('agentMemory.json')) {
        return JSON.stringify({
          schema: 'agent-memory.v1',
          version: 'v1',
          producer: 'test',
          generated_at: '2026-03-12T10:00:00.000Z',
          data: {
            memory_bank: {
              entries: [{ id: 'MB-001' }, { id: 'MB-002' }]
            }
          }
        });
      }
      if (filePath.endsWith('frameworkMemory.json')) {
        return JSON.stringify({
          'K-001': { type: 'plan_completion' }
        });
      }
      if (filePath.endsWith('maisMemory.json')) {
        return JSON.stringify({
          behaviors: {
            positive: [{ id: 'P-001' }],
            negative: [{ id: 'N-001' }]
          }
        });
      }
      throw new Error(`unexpected path: ${filePath}`);
    });

    const { getSessionIntelligence } = await import('./service.ts');
    const result = await getSessionIntelligence();

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const value = result.value as {
      sessionMessages: number;
      userTurns: number;
      assistantTurns: number;
      memory: Record<string, unknown>;
    };
    expect(value.sessionMessages).toBe(3);
    expect(value.userTurns).toBe(1);
    expect(value.assistantTurns).toBe(2);
    expect(value.memory).toEqual({
      agentEntries: 2,
      frameworkEntries: 1,
      maisPositive: 1,
      maisNegative: 1
    });
  });

  it('should read sessions and memory from the given project root, not a fixed path', async () => {
    readdirMock.mockResolvedValue([]);
    readFileMock.mockRejectedValue(new Error('missing file'));

    const { getSessionIntelligence } = await import('./service.ts');
    const projectRoot = path.join(path.sep, 'srv', 'work', 'My.Project_1');
    await getSessionIntelligence(projectRoot);

    const expectedSessionDir = path.join('/mock-home', '.claude', 'projects', '-srv-work-My-Project-1');
    expect(readdirMock).toHaveBeenCalledWith(expectedSessionDir);
    const expectedMemoryFile = path.join(projectRoot, '.claude', 'Memory', 'agentMemory.json');
    expect(readFileMock).toHaveBeenCalledWith(expectedMemoryFile, 'utf-8');
  });

  it('should build the Claude project slug from Windows and POSIX paths', async () => {
    const { toClaudeProjectSlug } = await import('./service.ts');

    expect(toClaudeProjectSlug('/home/dev/projects/M.A.I.S')).toBe('-home-dev-projects-M-A-I-S');
    expect(toClaudeProjectSlug('C:\\Users\\dev\\M.A.I.S')).toBe('C--Users-dev-M-A-I-S');
  });

  it('returns zeros when files are missing or malformed', async () => {
    readdirMock.mockRejectedValue(new Error('missing session dir'));
    readFileMock.mockRejectedValue(new Error('missing file'));

    const { getSessionIntelligence } = await import('./service.ts');
    const result = await getSessionIntelligence();

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const value = result.value as {
      sessionMessages: number;
      memory: Record<string, unknown>;
    };
    expect(value.sessionMessages).toBe(0);
    expect(value.memory).toEqual({
      agentEntries: 0,
      frameworkEntries: 0,
      maisPositive: 0,
      maisNegative: 0
    });
  });
});
