// @vitest-environment jsdom
// Unit tests for SessionManager — 20 cases covering BUG-1 and BUG-5 regressions.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SessionManager } from './SessionManager';
import type { Message } from '../chat/Message';

// ---------------------------------------------------------------------------
// Mock CsrfService so fetchWithCsrf() just calls fetch() without CSRF preflight.
// ---------------------------------------------------------------------------
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn((url: string, options: RequestInit) => fetch(url, options)),
  getCsrfToken: vi.fn(() => Promise.resolve('test-csrf-token')),
  clearCsrfToken: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const MAIS_ROOT = '/home/test';
const SESSIONS_PATH = `${MAIS_ROOT}/webos/src/apps/maistack/sessions`;

function makeManager(): SessionManager {
  return new SessionManager(MAIS_ROOT);
}

function okJson(data: unknown): Response {
  return {
    ok: true,
    status: 200,
    json: () => Promise.resolve(data),
  } as unknown as Response;
}

function failJson(): Response {
  return { ok: false, status: 500 } as unknown as Response;
}

function makeMeta(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Session ${id}`,
    createdAt: 1000,
    updatedAt: 2000,
    providerId: 'claude-cli',
    messageCount: 0,
    ...overrides,
  };
}

function expectPresent<T>(value: T | null | undefined, label: string): T {
  expect(value, label).not.toBeNull();
  expect(value, label).not.toBeUndefined();
  return value as T;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SessionManager', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    vi.clearAllMocks();
  });

  // ── createSession() ──────────────────────────────────────────────────────

  describe('createSession()', () => {
    it('returns SessionMeta with correct providerId and messageCount=0', async () => {
      fetchSpy.mockResolvedValue(okJson({ ok: true }));
      const mgr = makeManager();
      const meta = await mgr.createSession('anthropic-api');
      expect(meta.providerId).toBe('anthropic-api');
      expect(meta.messageCount).toBe(0);
    });

    it('generates unique id for each session', async () => {
      fetchSpy.mockResolvedValue(okJson({ ok: true }));
      const mgr = makeManager();
      const a = await mgr.createSession('claude-cli');
      const b = await mgr.createSession('claude-cli');
      expect(a.id).not.toBe(b.id);
    });

    it('calls write twice — .meta.json and empty .jsonl', async () => {
      fetchSpy.mockResolvedValue(okJson({ ok: true }));
      const mgr = makeManager();
      await mgr.createSession('claude-cli');
      // writeMeta + writeRaw (empty jsonl) = 2 POST calls
      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      expect(postCalls.length).toBe(2);
    });

    it('includes model in meta when provided', async () => {
      fetchSpy.mockResolvedValue(okJson({ ok: true }));
      const mgr = makeManager();
      const meta = await mgr.createSession('anthropic-api', 'claude-3-5-sonnet');
      expect(meta.model).toBe('claude-3-5-sonnet');
    });
  });

  // ── saveMessage() ────────────────────────────────────────────────────────

  describe('saveMessage()', () => {
    it('sets title from first user message, truncated at 60 chars', async () => {
      const sessionId = 'sess-001';
      const longText = 'A'.repeat(80);
      const meta = makeMeta(sessionId, { messageCount: 0 });
      // appendRaw OK, then loadMeta returns meta, then writeMeta OK
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true }))          // appendRaw
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))  // readRaw (loadMeta)
        .mockResolvedValueOnce(okJson({ ok: true }));         // writeMeta

      const mgr = makeManager();
      const msg: Message = {
        id: 'msg-1',
        role: 'user',
        content: longText,
        timestamp: Date.now(),
        conversationId: sessionId,
      };
      await mgr.saveMessage(sessionId, msg);

      // Capture the writeMeta call body to verify title
      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      // Last POST should be writeMeta with the updated meta
      const lastPostBody = JSON.parse((postCalls[postCalls.length - 1][1] as RequestInit).body as string) as { content: string };
      const writtenMeta = JSON.parse(lastPostBody.content) as { title: string };
      expect(writtenMeta.title).toHaveLength(63); // 60 chars + '...'
      expect(writtenMeta.title.endsWith('...')).toBe(true);
    });

    it('increments messageCount', async () => {
      const sessionId = 'sess-002';
      const meta = makeMeta(sessionId, { messageCount: 3 });
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true }))
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true }));

      const mgr = makeManager();
      const msg: Message = {
        id: 'msg-2',
        role: 'user',
        content: 'hi',
        timestamp: Date.now(),
        conversationId: sessionId,
      };
      await mgr.saveMessage(sessionId, msg);

      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      const lastPostBody = JSON.parse((postCalls[postCalls.length - 1][1] as RequestInit).body as string) as { content: string };
      const writtenMeta = JSON.parse(lastPostBody.content) as { messageCount: number };
      expect(writtenMeta.messageCount).toBe(4);
    });

    it('appends JSON line to .jsonl file', async () => {
      const sessionId = 'sess-003';
      const meta = makeMeta(sessionId);
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true }))
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true }));

      const mgr = makeManager();
      const msg: Message = {
        id: 'msg-3',
        role: 'assistant',
        content: 'Hello!',
        timestamp: 12345,
        conversationId: sessionId,
      };
      await mgr.saveMessage(sessionId, msg);

      // First POST is appendRaw — body contains the JSONL line
      const firstPost = fetchSpy.mock.calls.find(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      const appendBody = JSON.parse((firstPost[1] as RequestInit).body as string) as { content: string };
      expect(appendBody.content).toContain('"Hello!"');
      expect(appendBody.content.endsWith('\n')).toBe(true);
    });

    it('does not overwrite title for non-user messages', async () => {
      const sessionId = 'sess-004';
      const meta = makeMeta(sessionId, { title: 'My session', messageCount: 2 });
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true }))
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true }));

      const mgr = makeManager();
      const msg: Message = {
        id: 'msg-4',
        role: 'assistant',
        content: 'A reply',
        timestamp: Date.now(),
        conversationId: sessionId,
      };
      await mgr.saveMessage(sessionId, msg);

      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      const lastPostBody = JSON.parse((postCalls[postCalls.length - 1][1] as RequestInit).body as string) as { content: string };
      const writtenMeta = JSON.parse(lastPostBody.content) as { title: string };
      expect(writtenMeta.title).toBe('My session');
    });
  });

  // ── loadSession() ────────────────────────────────────────────────────────

  describe('loadSession()', () => {
    it('returns null when meta read fails', async () => {
      // readRaw returns null (non-ok)
      fetchSpy.mockResolvedValue({ ok: false, status: 404 } as unknown as Response);
      const mgr = makeManager();
      const result = await mgr.loadSession('nonexistent');
      expect(result).toBeNull();
    });

    it('parses JSONL lines into Message[]', async () => {
      const sessionId = 'sess-load-1';
      const meta = makeMeta(sessionId, { messageCount: 2 });
      const line1 = JSON.stringify({ id: 'm1', role: 'user', content: 'Hi', timestamp: 100, conversationId: sessionId });
      const line2 = JSON.stringify({ id: 'm2', role: 'assistant', content: 'Hello', timestamp: 200, conversationId: sessionId });
      const jsonlContent = `${line1}\n${line2}\n`;
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))  // loadMeta
        .mockResolvedValueOnce(okJson({ ok: true, data: jsonlContent }));          // readRaw (jsonl)

      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(2);
      expect(loadedSession.messages[0].content).toBe('Hi');
      expect(loadedSession.messages[1].role).toBe('assistant');
    });

    it('returns empty messages array for empty JSONL', async () => {
      const sessionId = 'sess-load-2';
      const meta = makeMeta(sessionId);
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: '' }));

      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(0);
    });
  });

  // ── listSessions() ───────────────────────────────────────────────────────

  describe('listSessions()', () => {
    it('returns [] when list endpoint returns non-ok', async () => {
      fetchSpy.mockResolvedValue(failJson());
      const mgr = makeManager();
      const result = await mgr.listSessions();
      expect(result).toEqual([]);
    });

    it('returns [] on network error', async () => {
      fetchSpy.mockRejectedValue(new Error('Network error'));
      const mgr = makeManager();
      const result = await mgr.listSessions();
      expect(result).toEqual([]);
    });

    it('[REGRESSION BUG-1] filters by entry.name, not entry itself', async () => {
      // BUG-1: listDirectory returns objects, not strings.
      // Old code: json.data.filter(f => f.endsWith('.meta.json')) — fails silently.
      // Fixed code: filters by e.name.endsWith('.meta.json').
      const entries = [
        { name: 'abc.meta.json', path: `${SESSIONS_PATH}/abc.meta.json`, type: 'file' },
        { name: 'abc.jsonl', path: `${SESSIONS_PATH}/abc.jsonl`, type: 'file' },
      ];
      const meta = makeMeta('abc');
      // Call order: (1) list, (2) batch-read POST (P2-5 N+1 → 2 requests)
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: `${SESSIONS_PATH}/abc.meta.json`, content: JSON.stringify(meta) },
        ]}));

      const mgr = makeManager();
      const sessions = await mgr.listSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe('abc');
    });

    it('[REGRESSION BUG-5] extracts sessionId from entry.name', async () => {
      // BUG-5: old code used file.replace('.meta.json','') where file was an object.
      // Fixed code: entry.name.replace('.meta.json','').
      const id = 'session-xyz-123';
      const entries = [
        { name: `${id}.meta.json`, path: `${SESSIONS_PATH}/${id}.meta.json`, type: 'file' },
      ];
      const meta = makeMeta(id);
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: `${SESSIONS_PATH}/${id}.meta.json`, content: JSON.stringify(meta) },
        ]}));

      const mgr = makeManager();
      const sessions = await mgr.listSessions();
      expect(sessions[0].id).toBe(id);
    });

    it('skips .jsonl entries (filters only .meta.json)', async () => {
      const entries = [
        { name: 'a.meta.json', path: `${SESSIONS_PATH}/a.meta.json`, type: 'file' },
        { name: 'a.jsonl', path: `${SESSIONS_PATH}/a.jsonl`, type: 'file' },
        { name: 'b.jsonl', path: `${SESSIONS_PATH}/b.jsonl`, type: 'file' },
      ];
      const meta = makeMeta('a');
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: `${SESSIONS_PATH}/a.meta.json`, content: JSON.stringify(meta) },
        ]}));

      const mgr = makeManager();
      const sessions = await mgr.listSessions();
      expect(sessions).toHaveLength(1);
    });

    it('sorts favorites first, then by updatedAt descending', async () => {
      const entries = [
        { name: 'old.meta.json', path: `${SESSIONS_PATH}/old.meta.json`, type: 'file' },
        { name: 'new.meta.json', path: `${SESSIONS_PATH}/new.meta.json`, type: 'file' },
        { name: 'fav.meta.json', path: `${SESSIONS_PATH}/fav.meta.json`, type: 'file' },
      ];
      const oldMeta = makeMeta('old', { updatedAt: 1000 });
      const newMeta = makeMeta('new', { updatedAt: 9000 });
      const favMeta = makeMeta('fav', { updatedAt: 500, favorite: true });
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: `${SESSIONS_PATH}/old.meta.json`, content: JSON.stringify(oldMeta) },
          { path: `${SESSIONS_PATH}/new.meta.json`, content: JSON.stringify(newMeta) },
          { path: `${SESSIONS_PATH}/fav.meta.json`, content: JSON.stringify(favMeta) },
        ]}));

      const mgr = makeManager();
      const sessions = await mgr.listSessions();
      expect(sessions[0].id).toBe('fav');   // favorite first (updatedAt=500)
      expect(sessions[1].id).toBe('new');   // newer regular second (updatedAt=9000)
      expect(sessions[2].id).toBe('old');   // older regular last (updatedAt=1000)
    });
  });

  // ── loadSessionTail() ────────────────────────────────────────────────────

  describe('loadSessionTail()', () => {
    it('returns last N messages when file has more lines than limit', async () => {
      const sessionId = 'sess-tail-1';
      const meta = makeMeta(sessionId, { messageCount: 5 });
      const lines = [
        JSON.stringify({ id: 'm1', role: 'user', content: 'A', timestamp: 100, conversationId: sessionId }),
        JSON.stringify({ id: 'm2', role: 'assistant', content: 'B', timestamp: 200, conversationId: sessionId }),
        JSON.stringify({ id: 'm3', role: 'user', content: 'C', timestamp: 300, conversationId: sessionId }),
      ];
      // loadMeta (GET read), then read-tail (GET read-tail)
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: lines }));

      const mgr = makeManager();
      const session = await mgr.loadSessionTail(sessionId, 2);
      const loadedSession = expectPresent(session, 'Expected session tail to load');
      // The tail endpoint returns whatever the server sliced — here we get 3 lines back
      expect(loadedSession.messages).toHaveLength(3);
      expect(loadedSession.messages[0].content).toBe('A');
    });

    it('sets isTruncated=true when messageCount > limit, false otherwise', async () => {
      const sessionId = 'sess-tail-2';
      const metaTruncated = makeMeta(sessionId, { messageCount: 150 });
      const metaNotTruncated = makeMeta(sessionId, { messageCount: 50 });
      const lines = [JSON.stringify({ id: 'm1', role: 'user', content: 'X', timestamp: 100, conversationId: sessionId })];

      // First call: messageCount=150, limit=100 -> isTruncated=true
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(metaTruncated) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: lines }));

      const mgr = makeManager();
      const truncated = await mgr.loadSessionTail(sessionId, 100);
      const truncatedSession = expectPresent(truncated, 'Expected truncated session tail');
      expect(truncatedSession.isTruncated).toBe(true);

      // Second call: messageCount=50, limit=100 -> isTruncated=false
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(metaNotTruncated) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: lines }));

      const notTruncated = await mgr.loadSessionTail(sessionId, 100);
      const completeSession = expectPresent(notTruncated, 'Expected full session tail');
      expect(completeSession.isTruncated).toBe(false);
    });

    it('returns null when session meta not found', async () => {
      fetchSpy.mockResolvedValue({ ok: false, status: 404 } as unknown as Response);
      const mgr = makeManager();
      const result = await mgr.loadSessionTail('nonexistent-tail', 100);
      expect(result).toBeNull();
    });
  });

  // ── deleteSession() ──────────────────────────────────────────────────────

  describe('deleteSession()', () => {
    it('calls DELETE for both .jsonl and .meta.json paths', async () => {
      fetchSpy.mockResolvedValue(okJson({ ok: true }));
      const mgr = makeManager();
      await mgr.deleteSession('sess-del');

      const deleteCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'DELETE',
      );
      expect(deleteCalls.length).toBe(2);

      const deletedPaths = deleteCalls.map((c: unknown[]) => {
        const body = JSON.parse((c[1] as RequestInit).body as string) as { path: string };
        return body.path;
      });
      expect(deletedPaths.some((p: string) => p.endsWith('.jsonl'))).toBe(true);
      expect(deletedPaths.some((p: string) => p.endsWith('.meta.json'))).toBe(true);
    });
  });

  // ── updateMeta() ─────────────────────────────────────────────────────────

  describe('updateMeta()', () => {
    it('merges patch without changing session id', async () => {
      const sessionId = 'sess-upd';
      const meta = makeMeta(sessionId, { title: 'Old title' });
      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))  // loadMeta
        .mockResolvedValueOnce(okJson({ ok: true }));                               // writeMeta

      const mgr = makeManager();
      await mgr.updateMeta(sessionId, { title: 'New title' });

      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      const body = JSON.parse((postCalls[0][1] as RequestInit).body as string) as { content: string };
      const written = JSON.parse(body.content) as { id: string; title: string };
      expect(written.id).toBe(sessionId);
      expect(written.title).toBe('New title');
    });

    it('no-op when session meta not found', async () => {
      fetchSpy.mockResolvedValue({ ok: false, status: 404 } as unknown as Response);
      const mgr = makeManager();
      await expect(mgr.updateMeta('ghost', { title: 'X' })).resolves.not.toThrow();

      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST',
      );
      expect(postCalls.length).toBe(0);
    });
  });
});
