// @vitest-environment jsdom
// Unit tests for parseSseStream internal paths in ClaudeCLIAdapter.
// Three critical paths without coverage in adapters.integration.test.ts:
//   1. SSE_STALL_TIMEOUT — no data for 45s yields error + done
//   2. Non-AbortError mid-stream — TypeError from reader.read() yields error + done
//   3. Hook event filtering — hook_ subtypes produce no consumer chunks
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { StreamChunk } from '../../domain/providers/ProviderAdapter';
import { ClaudeCLIAdapter } from '../ClaudeCLIAdapter';

// Mock CsrfService so fetchWithCsrf() bypasses CSRF preflight (same pattern as integration suite).
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn((url: string, options: RequestInit) => fetch(url, options)),
  getCsrfToken: vi.fn(() => Promise.resolve('test-csrf-token')),
  clearCsrfToken: vi.fn(),
}));

// -----------------------------------------------------------------------
// Helpers (mirrored from adapters.integration.test.ts)
// -----------------------------------------------------------------------

async function collectChunks(iter: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
  const results: StreamChunk[] = [];
  for await (const chunk of iter) {
    results.push(chunk);
  }
  return results;
}

// -----------------------------------------------------------------------
// describe: ClaudeCLIAdapter.parseSseStream (unit)
// -----------------------------------------------------------------------

describe('ClaudeCLIAdapter.parseSseStream (unit)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.useRealTimers();
    fetchSpy.mockRestore();
  });

  // -----------------------------------------------------------------------
  // Test 1: SSE_STALL_TIMEOUT
  // -----------------------------------------------------------------------

  it('should yield error + done when no SSE data arrives for 45 s (SSE_STALL_TIMEOUT)', async () => {
    vi.useFakeTimers();

    // Arrange — stream that emits one initial chunk then stalls indefinitely.
    // A second enqueue call is never made; controller.close() is never called.
    let stallController!: ReadableStreamDefaultController<Uint8Array>;
    const stalledStream = new ReadableStream<Uint8Array>({
      start(controller) {
        stallController = controller;
      },
    });

    // Enqueue one initial heartbeat so the first reader.read() resolves immediately,
    // then let subsequent reads stall. The stall timeout fires on the second read call.
    const encoder = new TextEncoder();
    const heartbeatSse = `data: ${JSON.stringify({ type: 'stdout', data: '{"type":"ping"}\n' })}\n\n`;
    stallController.enqueue(encoder.encode(heartbeatSse));

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stalledStream,
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act — start collecting; execution suspends at second reader.read() call.
    const chunksPromise = collectChunks(adapter.send('ping', 'conv-stall'));

    // Advance fake timers past SSE_STALL_TIMEOUT_MS (45 000 ms) to fire the stall timer.
    await vi.runAllTimersAsync();

    const chunks = await chunksPromise;

    // Assert — error chunk with CONNECTION_LOST prefix
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('CONNECTION_LOST:');
      expect(errorChunk.error).toContain('45');
    }

    // Assert — done chunk emitted after the error
    const doneIndex = chunks.findLastIndex((c) => c.type === 'done');
    const errorIndex = chunks.findIndex((c) => c.type === 'error');
    expect(doneIndex).toBeGreaterThan(errorIndex);
  });

  // -----------------------------------------------------------------------
  // Test 2: Non-AbortError mid-stream
  // -----------------------------------------------------------------------

  it('should yield error + done when reader.read() rejects with a non-AbortError TypeError mid-stream', async () => {
    // Arrange — stream that delivers one valid SSE event then errors the underlying stream.
    // ReadableStream.controller.error() causes subsequent reader.read() to reject with the
    // given error, which is a TypeError (not an AbortError).
    let streamController!: ReadableStreamDefaultController<Uint8Array>;
    const errorStream = new ReadableStream<Uint8Array>({
      start(controller) {
        streamController = controller;
      },
    });

    const encoder = new TextEncoder();

    // Enqueue one valid stdout event so the stream starts up cleanly.
    const initialEvent = `data: ${JSON.stringify({
      type: 'stdout',
      data: '{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"hi"}}\n',
    })}\n\n`;
    streamController.enqueue(encoder.encode(initialEvent));

    // Schedule a network error for the next read iteration.
    // Using queueMicrotask ensures the error fires after the first enqueue is consumed.
    queueMicrotask(() => {
      streamController.error(new TypeError('network error'));
    });

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: errorStream,
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('hello', 'conv-neterr'));

    // Assert — error chunk with CONNECTION_LOST prefix
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('CONNECTION_LOST:');
    }

    // Assert — done chunk present; no unhandled rejection propagated
    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  // -----------------------------------------------------------------------
  // Test 3: Hook event filtering
  // -----------------------------------------------------------------------

  it('should not emit consumer chunks for hook_ subtype system events and should preserve correct sessionId', async () => {
    // Arrange — SSE stream containing:
    //   - An assistant text event with "hello"
    //   - A system event with subtype 'hook_preToolUse' that carries a fake sessionId
    //   - An assistant text event with " world"
    //   - A result event with the real conversationSessionId
    //   - An exit event (code 0)
    // Expected: only "hello" and " world" text chunks; done.sessionId = real session ID.
    const REAL_SESSION_ID = 'real-session-abc123';
    const HOOK_SESSION_ID = 'hook-context-xyz999';

    const ndjsonLines = [
      // 1. Text from assistant
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [{ type: 'text', text: 'hello' }],
        },
      }),
      // 2. Hook system event — must be filtered (should not affect sessionId or emit chunks)
      JSON.stringify({
        type: 'system',
        subtype: 'hook_preToolUse',
        sessionId: HOOK_SESSION_ID,
      }),
      // 3. More assistant text
      JSON.stringify({
        type: 'assistant',
        message: {
          content: [{ type: 'text', text: ' world' }],
        },
      }),
      // 4. Result event carrying the real session ID
      JSON.stringify({
        type: 'result',
        sessionId: REAL_SESSION_ID,
        result: 'success',
      }),
    ].join('\n');

    const sseBody =
      `data: ${JSON.stringify({ type: 'stdout', data: ndjsonLines + '\n' })}\n\n` +
      `data: ${JSON.stringify({ type: 'exit', code: 0 })}\n\n`;

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(sseBody));
        controller.close();
      },
    });

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stream,
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('hello world', 'conv-hooks'));

    // Assert — text chunks contain only assistant output (no hook-related text)
    const textChunks = chunks.filter((c): c is StreamChunk & { type: 'text'; text: string } => c.type === 'text');
    const assembledText = textChunks.map((c) => c.text).join('');
    expect(assembledText).toBe('hello world');

    // Assert — no chunk has content referencing the hook context
    const hasHookChunk = chunks.some((c) => JSON.stringify(c).includes(HOOK_SESSION_ID));
    expect(hasHookChunk).toBe(false);

    // Assert — done chunk carries the real session ID (not the hook context ID)
    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
    if (doneChunk?.type === 'done') {
      expect(doneChunk.sessionId).toBe(REAL_SESSION_ID);
    }
  });
});
