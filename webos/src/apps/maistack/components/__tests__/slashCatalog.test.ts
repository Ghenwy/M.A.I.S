import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadSlashCatalog } from '../slashCatalog';

// Minimal fixtures
const MOCK_SKILLS_JSON = JSON.stringify({
  skills: [
    { name: 'mais_prd_gen', description: 'Generate a PRD', invocation: { cli: '/mais_prd_gen' } },
    { name: 'mais_fixer', description: 'Apply fixes', invocation: { cli: '/mais_fixer' } },
  ],
});

const MOCK_CONTEXT_TREE_JSON = JSON.stringify({
  commands: [
    { name: 'mais_dev_team' },
    { name: 'mais_executor' },
  ],
});

function makeFetchMock(skillsOk = true, contextOk = true) {
  return vi.fn(async (url: RequestInfo | URL) => {
    const urlStr = String(url);
    if (urlStr.includes('skills.json')) {
      return {
        ok: skillsOk,
        json: async () => ({ ok: true, data: MOCK_SKILLS_JSON }),
      } as unknown as Response;
    }
    if (urlStr.includes('context_tree.json')) {
      return {
        ok: contextOk,
        json: async () => ({ ok: true, data: MOCK_CONTEXT_TREE_JSON }),
      } as unknown as Response;
    }
    return { ok: false, json: async () => ({ ok: false }) } as unknown as Response;
  });
}

describe('slashCatalog', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('loadSlashCatalog — type inclusion (AC-3.1)', () => {
    it('returns items with all 3 types: command, skill, native', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);
      const types = new Set(items.map((i) => i.type));
      expect(types.has('command')).toBe(true);
      expect(types.has('skill')).toBe(true);
      expect(types.has('native')).toBe(true);
    });

    it('includes at least 17 native commands', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);
      const natives = items.filter((i) => i.type === 'native');
      expect(natives.length).toBeGreaterThanOrEqual(17);
    });
  });

  describe('filtering (AC-3.3)', () => {
    it('native compact is present and filterable by "com"', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);
      const filtered = items.filter(
        (i) =>
          i.name.toLowerCase().includes('com') ||
          i.description.toLowerCase().includes('com'),
      );
      const names = filtered.map((i) => i.name);
      expect(names).toContain('compact');
    });

    it('mais_dev_team command is present in the full catalog', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);
      const names = items.map((i) => i.name);
      expect(names).toContain('mais_dev_team');
    });
  });

  describe('sort order (AC-3.4)', () => {
    it('commands appear before skills which appear before native', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);

      const firstCommand = items.findIndex((i) => i.type === 'command');
      const firstSkill = items.findIndex((i) => i.type === 'skill');
      const firstNative = items.findIndex((i) => i.type === 'native');

      expect(firstCommand).not.toBe(-1);
      expect(firstSkill).not.toBe(-1);
      expect(firstNative).not.toBe(-1);

      expect(firstCommand).toBeLessThan(firstSkill);
      expect(firstSkill).toBeLessThan(firstNative);
    });
  });

  describe('deduplication', () => {
    it('names are unique — no duplicate keys across types', async () => {
      const fetchMock = makeFetchMock();
      const items = await loadSlashCatalog(fetchMock, true);
      // The map uses prefixed keys (skill:X, command:X, native:X) but
      // native names should not shadow each other
      const nativeNames = items.filter((i) => i.type === 'native').map((i) => i.name);
      const uniqueNativeNames = new Set(nativeNames);
      expect(uniqueNativeNames.size).toBe(nativeNames.length);
    });
  });

  describe('graceful degradation', () => {
    it('still returns native commands when skills.json fetch fails', async () => {
      const fetchMock = makeFetchMock(false, true);
      const items = await loadSlashCatalog(fetchMock, true);
      const natives = items.filter((i) => i.type === 'native');
      expect(natives.length).toBeGreaterThanOrEqual(17);
    });

    it('still returns native commands when context_tree.json fetch fails', async () => {
      const fetchMock = makeFetchMock(true, false);
      const items = await loadSlashCatalog(fetchMock, true);
      const natives = items.filter((i) => i.type === 'native');
      expect(natives.length).toBeGreaterThanOrEqual(17);
    });
  });
});
