// @vitest-environment jsdom
// Edge case tests for SessionManager — corrupted JSONL, not found, network failures, concurrent IDs.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SessionManager } from './SessionManager';
import type { Message } from '../chat/Message';

// ---------------------------------------------------------------------------
// Mock CsrfService — same as main tests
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

function failJson(status: number = 500): Response {
  return { ok: false, status } as unknown as Response;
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

describe('SessionManager edge cases', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    vi.clearAllMocks();
  });

  // ── loadSession() - corrupted JSONL ──────────────────────────────────────

  describe('loadSession() - corrupted JSONL', () => {
    it('should skip malformed lines and return valid messages', async () => {
      // Arrange
      const sessionId = 'sess-corrupt-1';
      const meta = makeMeta(sessionId, { messageCount: 3 });

      const validLine1 = JSON.stringify({
        id: 'm1',
        role: 'user',
        content: 'First message',
        timestamp: 100,
        conversationId: sessionId,
      });

      const invalidLine = '{invalid json {{{';

      const validLine2 = JSON.stringify({
        id: 'm2',
        role: 'assistant',
        content: 'Response',
        timestamp: 200,
        conversationId: sessionId,
      });

      const mixedJsonl = `${validLine1}\n${invalidLine}\n${validLine2}\n`;

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: mixedJsonl }));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);

      // Assert
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(2);
      expect(loadedSession.messages[0].content).toBe('First message');
      expect(loadedSession.messages[1].content).toBe('Response');
    });

    it('should return empty array when all lines are corrupted', async () => {
      // Arrange
      const sessionId = 'sess-corrupt-all';
      const meta = makeMeta(sessionId);

      const corruptedJsonl = '{bad\n{{{invalid\n]]]missing[\n';

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: corruptedJsonl }));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);

      // Assert
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(0);
    });

    it('should handle partially valid JSONL file with whitespace anomalies', async () => {
      // Arrange
      const sessionId = 'sess-corrupt-mixed';
      const meta = makeMeta(sessionId);

      const validLine = JSON.stringify({
        id: 'm1',
        role: 'user',
        content: 'Message',
        timestamp: 100,
        conversationId: sessionId,
      });

      // JSONL with blank lines, leading spaces, trailing spaces, and invalid JSON
      const mixedJsonl = `${validLine}\n\n  \n{invalid\n${validLine}\n   \n`;

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: mixedJsonl }));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);

      // Assert
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(2);
      expect(loadedSession.messages.every((m) => m.content === 'Message')).toBe(true);
    });

    it('should handle JSONL with truncated JSON at end of file', async () => {
      // Arrange
      const sessionId = 'sess-corrupt-truncated';
      const meta = makeMeta(sessionId);

      const validLine = JSON.stringify({
        id: 'm1',
        role: 'user',
        content: 'Valid',
        timestamp: 100,
        conversationId: sessionId,
      });

      // Truncated JSON at end (not closed)
      const truncatedJsonl = `${validLine}\n{"id":"m2","role":"assistant","content":"incomp`;

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true, data: truncatedJsonl }));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);

      // Assert — should skip truncated line
      const loadedSession = expectPresent(session, 'Expected session to load');
      expect(loadedSession.messages).toHaveLength(1);
      expect(loadedSession.messages[0].content).toBe('Valid');
    });
  });

  // ── loadSession() - not found ────────────────────────────────────────────

  describe('loadSession() - not found', () => {
    it('should return null when meta file does not exist (404)', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(failJson(404));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession('nonexistent-session');

      // Assert
      expect(session).toBeNull();
    });

    it('should return null when JSONL file does not exist but meta exists', async () => {
      // Arrange
      const sessionId = 'sess-no-jsonl';
      const meta = makeMeta(sessionId);

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(failJson(404)); // JSONL read returns 404

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession(sessionId);

      // Assert
      expect(session).toBeNull();
    });

    it('should handle fetch exception gracefully on meta read', async () => {
      // Arrange
      fetchSpy.mockRejectedValueOnce(new Error('Network timeout'));

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession('sess-timeout');

      // Assert
      expect(session).toBeNull();
    });

    it('should return null when meta JSON is malformed', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(
        okJson({ ok: true, data: '{invalid-json-for-meta' })
      );

      // Act
      const mgr = makeManager();
      const session = await mgr.loadSession('sess-bad-meta');

      // Assert
      expect(session).toBeNull();
    });
  });

  // ── saveMessage() - network failure ──────────────────────────────────────

  describe('saveMessage() - network failure', () => {
    it('should throw when server returns 500 on append (enables retry logic)', async () => {
      // Arrange
      const sessionId = 'sess-500-append';
      const msg: Message = {
        id: 'msg-1',
        role: 'user',
        content: 'Hello',
        timestamp: Date.now(),
        conversationId: sessionId,
      };

      // appendRaw now checks response.ok and throws on failure,
      // allowing retryAsync to retry the operation.
      fetchSpy.mockResolvedValueOnce(failJson(500)); // appendRaw → throws

      // Act & Assert — must throw so retryAsync can handle it
      const mgr = makeManager();
      await expect(mgr.saveMessage(sessionId, msg)).rejects.toThrow('appendRaw failed');
    });

    it('should propagate network timeout errors from appendRaw', async () => {
      // Arrange
      const sessionId = 'sess-timeout-append';
      const msg: Message = {
        id: 'msg-timeout',
        role: 'user',
        content: 'Test',
        timestamp: Date.now(),
        conversationId: sessionId,
      };

      // Simulate network timeout from fetch
      fetchSpy.mockRejectedValueOnce(new Error('Network timeout'));

      // Act & Assert
      const mgr = makeManager();
      await expect(mgr.saveMessage(sessionId, msg)).rejects.toThrow('Network timeout');
    });

    it('should handle loadMeta silently returning null after successful append', async () => {
      // Arrange — meta load fails (returns null), but append succeeded
      const sessionId = 'sess-loadmeta-null';
      const msg: Message = {
        id: 'msg-1',
        role: 'user',
        content: 'Test',
        timestamp: Date.now(),
        conversationId: sessionId,
      };

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true })) // appendRaw succeeds
        .mockResolvedValueOnce(failJson(404)); // readRaw (loadMeta) returns 404 -> null

      // Act — should not throw (readRaw catches errors and returns null)
      const mgr = makeManager();
      await mgr.saveMessage(sessionId, msg);

      // Assert — append was called but meta update skipped
      const appendCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[0] as string)?.includes('/append')
      );
      expect(appendCalls.length).toBe(1);
    });

    it('should resolve (not propagate) writeMeta error — MetaWriteQueue absorbs for chain continuity', async () => {
      // After Sprint 1 (MetaWriteQueue), the meta update portion of saveMessage is enqueued.
      // The queue swallows errors so subsequent operations are not blocked.
      // The JSONL append (appendRaw) still succeeds; only the meta update silently fails.
      const sessionId = 'sess-writemeta-error';
      const meta = makeMeta(sessionId);
      const msg: Message = {
        id: 'msg-1',
        role: 'user',
        content: 'Test',
        timestamp: Date.now(),
        conversationId: sessionId,
      };

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true })) // appendRaw succeeds
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) })) // readRaw
        .mockRejectedValueOnce(new Error('CSRF token validation failed')); // writeMeta — swallowed by queue

      // Act & Assert — resolves (no rejection propagated)
      const mgr = makeManager();
      await expect(mgr.saveMessage(sessionId, msg)).resolves.toBeUndefined();
    });

    it('should propagate 403 Forbidden from appendRaw', async () => {
      // Arrange
      const sessionId = 'sess-403';
      const msg: Message = {
        id: 'msg-403',
        role: 'user',
        content: 'Test',
        timestamp: Date.now(),
        conversationId: sessionId,
      };

      // Mock that request throws a fetch error (not just bad response)
      fetchSpy.mockRejectedValueOnce(new Error('403 Forbidden'));

      // Act & Assert
      const mgr = makeManager();
      await expect(mgr.saveMessage(sessionId, msg)).rejects.toThrow('403 Forbidden');
    });
  });

  // ── createSession() - edge cases ─────────────────────────────────────────

  describe('createSession() - edge cases', () => {
    it('should generate unique IDs for concurrent sessions', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(okJson({ ok: true }));

      // Act
      const mgr = makeManager();
      const [sessA, sessB, sessC] = await Promise.all([
        mgr.createSession('provider-1'),
        mgr.createSession('provider-2'),
        mgr.createSession('provider-3'),
      ]);

      // Assert
      const ids = [sessA.id, sessB.id, sessC.id];
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(3);
    });

    it('should assign different timestamps to sessions created in sequence', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(okJson({ ok: true }));

      // Act
      const mgr = makeManager();
      const sessA = await mgr.createSession('provider');
      // Small delay to ensure time advances
      await new Promise((resolve) => setTimeout(resolve, 10));
      const sessB = await mgr.createSession('provider');

      // Assert
      expect(sessB.createdAt).toBeGreaterThanOrEqual(sessA.createdAt);
    });

    it('should handle empty model string gracefully', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(okJson({ ok: true }));

      // Act
      const mgr = makeManager();
      const meta = await mgr.createSession('provider', '');

      // Assert
      expect(meta.model).toBe('');
      expect(meta.id).toBeDefined();
    });

    it('should fail gracefully when write endpoint returns 500', async () => {
      // Arrange
      fetchSpy.mockResolvedValueOnce(failJson(500));

      // Act & Assert
      const mgr = makeManager();
      await expect(mgr.createSession('provider')).rejects.toThrow();
    });
  });

  // ── listSessions() - edge cases ──────────────────────────────────────────

  describe('listSessions() - edge cases', () => {
    it('should handle empty directory gracefully', async () => {
      // Arrange
      fetchSpy.mockResolvedValueOnce(
        okJson({ ok: true, data: [] }) // empty file list
      );

      // Act
      const mgr = makeManager();
      const sessions = await mgr.listSessions();

      // Assert
      expect(sessions).toEqual([]);
    });

    it('should handle missing data field in list response', async () => {
      // Arrange
      fetchSpy.mockResolvedValueOnce(okJson({ ok: true })); // no data field

      // Act
      const mgr = makeManager();
      const sessions = await mgr.listSessions();

      // Assert
      expect(sessions).toEqual([]);
    });

    it('should skip meta files that fail to load', async () => {
      // Arrange — batch-read returns null content for 'bad' entry (simulates read failure)
      const entries = [
        { name: 'good.meta.json', path: '/t/good.meta.json', type: 'file' },
        { name: 'bad.meta.json', path: '/t/bad.meta.json', type: 'file' },
        { name: 'another-good.meta.json', path: '/t/another-good.meta.json', type: 'file' },
      ];
      const goodMeta = makeMeta('good');
      const anotherGoodMeta = makeMeta('another-good');

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: '/t/good.meta.json', content: JSON.stringify(goodMeta) },
          { path: '/t/bad.meta.json', content: null },  // null content → skipped
          { path: '/t/another-good.meta.json', content: JSON.stringify(anotherGoodMeta) },
        ]}));

      // Act
      const mgr = makeManager();
      const sessions = await mgr.listSessions();

      // Assert
      expect(sessions).toHaveLength(2);
      expect(sessions.map((s) => s.id)).toContain('good');
      expect(sessions.map((s) => s.id)).toContain('another-good');
    });

    it('should handle meta with malformed JSON and skip it', async () => {
      // Arrange — batch-read returns broken JSON for 'corrupt' entry
      const entries = [
        { name: 'valid.meta.json', path: '/t/valid.meta.json', type: 'file' },
        { name: 'corrupt.meta.json', path: '/t/corrupt.meta.json', type: 'file' },
      ];
      const validMeta = makeMeta('valid');

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: '/t/valid.meta.json', content: JSON.stringify(validMeta) },
          { path: '/t/corrupt.meta.json', content: '{broken-json' },
        ]}));

      // Act
      const mgr = makeManager();
      const sessions = await mgr.listSessions();

      // Assert
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe('valid');
    });

    it('should preserve order when all favorites have different updatedAt', async () => {
      // Arrange
      const entries = [
        { name: 'fav1.meta.json', path: '/t/fav1.meta.json', type: 'file' },
        { name: 'fav2.meta.json', path: '/t/fav2.meta.json', type: 'file' },
        { name: 'regular.meta.json', path: '/t/regular.meta.json', type: 'file' },
      ];
      const fav1 = makeMeta('fav1', { updatedAt: 3000, favorite: true });
      const fav2 = makeMeta('fav2', { updatedAt: 5000, favorite: true });
      const regular = makeMeta('regular', { updatedAt: 9000, favorite: false });

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: entries }))
        .mockResolvedValueOnce(okJson({ ok: true, data: [
          { path: '/t/fav1.meta.json', content: JSON.stringify(fav1) },
          { path: '/t/fav2.meta.json', content: JSON.stringify(fav2) },
          { path: '/t/regular.meta.json', content: JSON.stringify(regular) },
        ]}));

      // Act
      const mgr = makeManager();
      const sessions = await mgr.listSessions();

      // Assert — favorites first (by updatedAt desc), then regular
      expect(sessions[0].id).toBe('fav2'); // favorite, newer
      expect(sessions[1].id).toBe('fav1'); // favorite, older
      expect(sessions[2].id).toBe('regular');
    });
  });

  // ── updateMeta() - edge cases ────────────────────────────────────────────

  describe('updateMeta() - edge cases', () => {
    it('should handle patch with undefined values gracefully', async () => {
      // Arrange
      const sessionId = 'sess-patch-undef';
      const meta = makeMeta(sessionId, { title: 'Original' });

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) }))
        .mockResolvedValueOnce(okJson({ ok: true }));

      // Act
      const mgr = makeManager();
      await mgr.updateMeta(sessionId, { title: undefined });

      // Assert
      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST'
      );
      const body = JSON.parse((postCalls[0][1] as RequestInit).body as string) as { content: string };
      const written = JSON.parse(body.content) as { title: string | undefined };
      expect(written.title).toBeUndefined();
    });

    it('should return silently when loadMeta returns null (session not found)', async () => {
      // Arrange
      fetchSpy.mockResolvedValueOnce(failJson(404));

      // Act
      const mgr = makeManager();
      await mgr.updateMeta('sess-not-found', { title: 'New' });

      // Assert — should complete without error (loadMeta returns null, updateMeta exits early)
      const postCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'POST'
      );
      expect(postCalls.length).toBe(0);
    });

    it('should resolve (not propagate) writeMeta error — MetaWriteQueue absorbs for chain continuity', async () => {
      // After Sprint 1 (MetaWriteQueue), updateMeta wraps its read-modify-write in the queue.
      // The queue swallows errors so subsequent enqueued operations are not blocked.
      const sessionId = 'sess-write-fail';
      const meta = makeMeta(sessionId);

      fetchSpy
        .mockResolvedValueOnce(okJson({ ok: true, data: JSON.stringify(meta) })) // readRaw
        .mockRejectedValueOnce(new Error('CSRF validation failed')); // writeMeta — swallowed by queue

      // Act & Assert — resolves (no rejection propagated)
      const mgr = makeManager();
      await expect(mgr.updateMeta(sessionId, { title: 'New' })).resolves.toBeUndefined();
    });
  });

  // ── deleteSession() - edge cases ─────────────────────────────────────────

  describe('deleteSession() - edge cases', () => {
    it('should propagate error from first delete (deleteRaw does not catch)', async () => {
      // Arrange
      fetchSpy.mockRejectedValueOnce(new Error('Network error on first delete'));

      // Act & Assert
      const mgr = makeManager();
      await expect(mgr.deleteSession('sess-partial-fail')).rejects.toThrow('Network error on first delete');
    });

    it('should propagate 404 on first delete (file already gone)', async () => {
      // Arrange
      fetchSpy.mockRejectedValueOnce(new Error('404 Not Found'));

      // Act & Assert
      const mgr = makeManager();
      await expect(mgr.deleteSession('sess-already-deleted')).rejects.toThrow('404 Not Found');
    });

    it('should handle successful deletion of both files', async () => {
      // Arrange
      fetchSpy.mockResolvedValue(okJson({ ok: true }));

      // Act
      const mgr = makeManager();
      await mgr.deleteSession('sess-success');

      // Assert
      const deleteCalls = fetchSpy.mock.calls.filter(
        (c: unknown[]) => (c[1] as RequestInit)?.method === 'DELETE'
      );
      expect(deleteCalls.length).toBe(2);
    });
  });
});
