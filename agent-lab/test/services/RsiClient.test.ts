import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('RsiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('getHistory returns empty array on error', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('fail'));
    const { getHistory } = await import('../../src/services/RsiClient');
    const result = await getHistory();
    expect(result).toEqual([]);
  });

  it('getHistory returns entries from API', async () => {
    const mockEntries = [{ agent: 'test', status: 'IMPROVED' }];
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ entries: mockEntries })
    });
    const { getHistory } = await import('../../src/services/RsiClient');
    const result = await getHistory();
    expect(result).toEqual(mockEntries);
  });

  it('runDiagnosis sends POST with agent', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: true })
    });
    const { runDiagnosis } = await import('../../src/services/RsiClient');
    await runDiagnosis('mais_cto');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/rsi/run'),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('runFullCycle sends POST without agent for all-eligible', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: true })
    });
    const { runFullCycle } = await import('../../src/services/RsiClient');
    await runFullCycle();
    const callBody = JSON.parse(String(vi.mocked(globalThis.fetch).mock.calls[0][1]?.body));
    expect(callBody.allEligible).toBe(true);
  });

  it('runDiagnosis sends specific agent when provided', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ ok: true })
    });
    const { runDiagnosis } = await import('../../src/services/RsiClient');
    await runDiagnosis('mais_back_one');
    const callBody = JSON.parse(String(vi.mocked(globalThis.fetch).mock.calls[0][1]?.body));
    expect(callBody.agent).toBe('mais_back_one');
  });
});
