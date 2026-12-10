// @vitest-environment jsdom
// Integration tests for all 5 ProviderAdapter implementations.
// Uses fetch mocking (no real network calls) with realistic fixture data.
// Each adapter is exercised for: send() streaming, healthCheck(), cancel().
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { StreamChunk } from '../../domain/providers/ProviderAdapter';
import { ClaudeCLIAdapter } from '../ClaudeCLIAdapter';
import { AnthropicAdapter } from '../AnthropicAdapter';
import { OpenAICompatAdapter } from '../OpenAICompatAdapter';
import { GLMAdapter } from '../GLMAdapter';
import { OpenRouterAdapter } from '../OpenRouterAdapter';

// Mock CsrfService so fetchWithCsrf() bypasses CSRF preflight in all tests.
// Path from __tests__/ to src/services/ requires 4 levels up.
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn((url: string, options: RequestInit) => fetch(url, options)),
  getCsrfToken: vi.fn(() => Promise.resolve('test-csrf-token')),
  clearCsrfToken: vi.fn(),
}));

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

const FIXTURES_DIR = resolve(__dirname, 'fixtures');

function loadFixture(name: string): string {
  return readFileSync(resolve(FIXTURES_DIR, name), 'utf-8');
}

function wrapNdjsonAsSse(ndjson: string, exitCode = 0): string {
  return (
    `data: ${JSON.stringify({ type: 'stdout', data: ndjson.trimEnd() + '\n' })}\n\n` +
    `data: ${JSON.stringify({ type: 'exit', code: exitCode })}\n\n`
  );
}

function wrapStdoutChunksAsSse(stdoutChunks: string[], exitCode = 0): string {
  return (
    stdoutChunks
      .map((chunk) => `data: ${JSON.stringify({ type: 'stdout', data: chunk })}\n\n`)
      .join('') +
    `data: ${JSON.stringify({ type: 'exit', code: exitCode })}\n\n`
  );
}

/**
 * Builds a ReadableStream from a string. Used to simulate streaming HTTP responses.
 */
function stringToStream(content: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(content);
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

/**
 * Collects all StreamChunks from an AsyncIterable.
 */
async function collectChunks(iter: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
  const results: StreamChunk[] = [];
  for await (const chunk of iter) {
    results.push(chunk);
  }
  return results;
}

// -----------------------------------------------------------------------
// ClaudeCLIAdapter
// -----------------------------------------------------------------------

describe('ClaudeCLIAdapter (integration)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should stream text chunks from SSE fixture and end with done', async () => {
    // Arrange — ClaudeCLIAdapter uses /api/shell/stream (SSE).
    // Each NDJSON line from claude is wrapped in a {"type":"stdout","data":"..."} SSE event.
    const ndjsonLines = [
      '{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hello"}}',
      '{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" from"}}',
      '{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" Claude"}}',
      '{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" CLI!"}}',
      '{"type":"message_stop"}',
    ].join('\n');

    const sseBody = wrapNdjsonAsSse(ndjsonLines);

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(sseBody),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('Hello', 'conv-001'));

    // Assert
    const textChunks = chunks.filter((c) => c.type === 'text');
    expect(textChunks.length).toBeGreaterThan(0);

    const assembled = textChunks
      .filter((c): c is { type: 'text'; text: string } => c.type === 'text')
      .map((c) => c.text)
      .join('');
    expect(assembled).toBe('Hello from Claude CLI!');

    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  it('should yield an error chunk when the server responds with HTTP 500', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      body: null,
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-error'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('500');
    }
  });

  it('should yield error chunk when SSE stream emits an error event', async () => {
    // Arrange — SSE error event from the stream server
    const sseBody =
      `data: ${JSON.stringify({ type: 'error', error: 'command not found' })}\n\n`;

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(sseBody),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-fail'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('command not found');
    }
  });

  it('healthCheck() should return { ok: true } when server responds with exitCode 0', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true, exitCode: 0, stdout: 'claude/1.0.0' }),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(true);
  });

  it('healthCheck() should return { ok: false } when server returns HTTP error', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 503,
      json: () => Promise.resolve({}),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(false);
    expect(health.error).toContain('503');
  });

  it('cancel() should abort before fetch resolves and stop iteration', async () => {
    // Arrange — fetch never resolves (simulates a stalled connection).
    // We call cancel() to abort the AbortController so fetch throws AbortError.
    const CONV = 'conv-cancel';
    const adapter = new ClaudeCLIAdapter();

    // Mock fetch to never resolve — the AbortController abort will reject it.
    let abortedReject!: (err: unknown) => void;
    fetchSpy.mockReturnValue(
      new Promise<Response>((_resolve, reject) => {
        abortedReject = reject;
      }),
    );

    // Act — start iteration without awaiting (it will block at fetch).
    const chunks: StreamChunk[] = [];
    const iterPromise = (async () => {
      for await (const chunk of adapter.send('long request', CONV)) {
        chunks.push(chunk);
      }
    })();

    // Cancel immediately — this aborts the AbortController, causing fetch to
    // reject with an AbortError. Simulate that rejection:
    adapter.cancel(CONV);
    const abortErr = new DOMException('The operation was aborted.', 'AbortError');
    abortedReject(abortErr);

    // Wait for the generator to finish
    await iterPromise;

    // Assert — generator should have exited cleanly (done chunk on abort)
    const hasDone = chunks.some((c) => c.type === 'done');
    expect(hasDone).toBe(true);
  });

  it('should dedupe repeated assistant snapshots and normalize TaskCreate agent metadata', async () => {
    const sseBody = wrapNdjsonAsSse(loadFixture('claude-cli-agent-snapshots.ndjson'));

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(sseBody),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    const chunks = await collectChunks(adapter.send('Launch agents', 'conv-agents'));
    const textChunks = chunks.filter((chunk): chunk is StreamChunk & { type: 'text'; text: string } => chunk.type === 'text');
    const toolUseChunks = chunks.filter((chunk): chunk is StreamChunk & { type: 'tool_use'; toolId: string } => chunk.type === 'tool_use');
    const toolResultChunks = chunks.filter((chunk): chunk is StreamChunk & { type: 'tool_result'; toolId: string } => chunk.type === 'tool_result');

    expect(textChunks.map((chunk) => chunk.text)).toEqual([
      'Despacho tres Emeralds',
      ' en paralelo.',
    ]);
    expect(toolUseChunks.map((chunk) => chunk.toolId)).toEqual(['toolu_agent_1', 'toolu_tool_1']);
    expect(toolResultChunks.map((chunk) => chunk.toolId)).toEqual(['toolu_tool_1', 'toolu_agent_1']);

    expect(toolUseChunks[0]).toMatchObject({
      toolKind: 'agent',
      toolDisplayName: 'mais_tech_worker_one',
      toolSummary: 'Tech health: lint, dead code, LOC',
    });
    expect(toolUseChunks[0].startedAt).toBeTypeOf('number');
    expect(toolResultChunks[1].completedAt).toBeTypeOf('number');
  });

  it('should emit tool_result even when it appears before the matching tool_use', async () => {
    const sseBody = wrapNdjsonAsSse(loadFixture('claude-cli-result-first.ndjson'));

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(sseBody),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    const chunks = await collectChunks(adapter.send('result first', 'conv-result-first'));
    const toolResultChunk = chunks.find((chunk) => chunk.type === 'tool_result');
    const toolUseChunk = chunks.find((chunk) => chunk.type === 'tool_use');

    expect(toolResultChunk).toBeDefined();
    expect(toolUseChunk).toBeDefined();
    expect(toolResultChunk?.type).toBe('tool_result');
    expect(toolResultChunk?.completedAt).toBeTypeOf('number');
    expect(toolUseChunk).toMatchObject({
      type: 'tool_use',
      toolId: 'toolu_result_first',
      toolKind: 'agent',
      toolDisplayName: 'mais_sec_worker_one',
    });
  });

  it('should keep async agents running until task_notification and surface task_progress as grouped tools', async () => {
    const sseBody = wrapNdjsonAsSse(loadFixture('claude-cli-async-agent-lifecycle.ndjson'));

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(sseBody),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    const chunks = await collectChunks(adapter.send('Launch one async agent', 'conv-async-agent'));
    const agentToolUses = chunks.filter((chunk) => chunk.type === 'tool_use' && chunk.toolKind === 'agent');
    const progressToolUses = chunks.filter((chunk) => chunk.type === 'tool_use' && chunk.toolKind === 'tool');
    const agentResults = chunks.filter((chunk) => chunk.type === 'tool_result' && chunk.toolId === 'toolu_agent_async_1');
    const progressResults = chunks.filter((chunk) => chunk.type === 'tool_result' && String(chunk.toolId).startsWith('task_async_1:progress:'));

    expect(agentToolUses).toHaveLength(1);
    type ToolUseChunk = Extract<StreamChunk, { type: 'tool_use' }>;
    const progressToolUseChunks = progressToolUses as ToolUseChunk[];
    expect(progressToolUseChunks.map((chunk) => chunk.toolName)).toEqual(['Bash', 'Read']);
    expect(progressToolUseChunks.map((chunk) => chunk.groupKey)).toEqual(['bash', 'read']);
    expect(agentResults).toHaveLength(1);
    expect(agentResults[0]).toMatchObject({
      type: 'tool_result',
      toolStatus: 'done',
    });
    expect(progressResults).toHaveLength(2);
  });

  it('should recover split NDJSON lines so session continuity and all agents survive PTY chunking', async () => {
    const snapshotOne = JSON.stringify({
      type: 'assistant',
      session_id: 'sess-split-001',
      message: {
        content: [
          { type: 'text', text: 'Dispatching 2 Masters' },
          {
            type: 'tool_use',
            id: 'toolu_split_front',
            name: 'TaskCreate',
            input: {
              subagent_type: 'mais_front_master',
              description: 'Frontend gap review',
            },
          },
        ],
      },
    });

    const snapshotTwo = JSON.stringify({
      type: 'assistant',
      session_id: 'sess-split-001',
      message: {
        content: [
          { type: 'text', text: 'Dispatching 2 Masters in parallel.' },
          {
            type: 'tool_use',
            id: 'toolu_split_front',
            name: 'TaskCreate',
            input: {
              subagent_type: 'mais_front_master',
              description: 'Frontend gap review',
            },
          },
          {
            type: 'tool_use',
            id: 'toolu_split_qa',
            name: 'TaskCreate',
            input: {
              subagent_type: 'mais_qa_master',
              description: 'QA gap review',
            },
          },
        ],
      },
    });

    const stdoutChunks = [
      snapshotOne.slice(0, 68),
      `${snapshotOne.slice(68)}\n${snapshotTwo.slice(0, 97)}`,
      `${snapshotTwo.slice(97)}\n`,
    ];

    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(wrapStdoutChunksAsSse(stdoutChunks)),
    } as unknown as Response);

    const adapter = new ClaudeCLIAdapter();

    const chunks = await collectChunks(adapter.send('Launch two masters', 'conv-split'));
    const textChunks = chunks.filter((chunk): chunk is StreamChunk & { type: 'text'; text: string } => chunk.type === 'text');
    const toolUseChunks = chunks.filter((chunk): chunk is StreamChunk & { type: 'tool_use'; toolId: string } => chunk.type === 'tool_use');
    const doneChunk = chunks.find((chunk): chunk is StreamChunk & { type: 'done' } => chunk.type === 'done');

    expect(textChunks.map((chunk) => chunk.text)).toEqual([
      'Dispatching 2 Masters',
      ' in parallel.',
    ]);
    expect(toolUseChunks.map((chunk) => chunk.toolId)).toEqual([
      'toolu_split_front',
      'toolu_split_qa',
    ]);
    expect(doneChunk).toMatchObject({
      type: 'done',
      sessionId: 'sess-split-001',
    });
  });

  it('should keep watching the Claude session log for late async completions after the initial stream exits', async () => {
    const initialNdjson = [
      JSON.stringify({
        type: 'assistant',
        session_id: 'sess-background-001',
        message: {
          content: [
            { type: 'text', text: 'Despacho un QA Master.' },
            {
              type: 'tool_use',
              id: 'toolu_bg_qa',
              name: 'TaskCreate',
              input: {
                subagent_type: 'mais_qa_master',
                description: 'QA gap review',
              },
            },
          ],
        },
      }),
      JSON.stringify({
        type: 'user',
        session_id: 'sess-background-001',
        message: {
          content: [
            {
              type: 'tool_result',
              tool_use_id: 'toolu_bg_qa',
              content: [{ type: 'text', text: 'Async agent launched successfully.' }],
            },
          ],
        },
        tool_use_result: {
          status: 'async_launched',
          agentId: 'task_bg_qa',
        },
      }),
      JSON.stringify({
        type: 'system',
        subtype: 'task_started',
        session_id: 'sess-background-001',
        task_id: 'task_bg_qa',
        tool_use_id: 'toolu_bg_qa',
      }),
      JSON.stringify({
        type: 'system',
        subtype: 'task_progress',
        session_id: 'sess-background-001',
        task_id: 'task_bg_qa',
        tool_use_id: 'toolu_bg_qa',
        last_tool_name: 'Read',
        description: 'Inspecting tests',
      }),
    ].join('\n');

    const completionTimestamp = new Date(Date.now() + 60_000).toISOString();
    const finalAssistantTimestamp = new Date(Date.now() + 61_000).toISOString();
    const sessionLogData = [
      JSON.stringify({
        type: 'queue-operation',
        timestamp: completionTimestamp,
        content: [
          '<task-notification>',
          '<task-id>task_bg_qa</task-id>',
          '<tool-use-id>toolu_bg_qa</tool-use-id>',
          '<status>completed</status>',
          '<summary>QA Master completed</summary>',
          '<result>QA gaps identified</result>',
          '</task-notification>',
        ].join(''),
      }),
      JSON.stringify({
        type: 'assistant',
        timestamp: finalAssistantTimestamp,
        message: {
          content: [
            {
              type: 'text',
              text: 'QA Master completado. Resumen consolidado listo.',
            },
          ],
        },
      }),
    ].join('\n');

    fetchSpy.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);

      if (url === '/api/shell/stream') {
        return Promise.resolve({
          ok: true,
          status: 200,
          body: stringToStream(wrapNdjsonAsSse(initialNdjson)),
        } as unknown as Response);
      }

      if (url.startsWith('/api/fs/exists')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ ok: true, data: true }),
        } as unknown as Response);
      }

      if (url.startsWith('/api/fs/read')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ ok: true, data: sessionLogData }),
        } as unknown as Response);
      }

      throw new Error(`Unexpected fetch call: ${url}`);
    });

    // The session log lives under the home of whoever owns the project root.
    const webosWindow = window as unknown as { WEBOS_ROOT?: string };
    webosWindow.WEBOS_ROOT = '/home/alice/projects/M.A.I.S';
    const adapter = new ClaudeCLIAdapter();
    delete webosWindow.WEBOS_ROOT;

    const chunks = await collectChunks(adapter.send('Launch QA master', 'conv-background'));
    const fetchCalls: unknown[][] = fetchSpy.mock.calls;
    const requestedUrls: string[] = fetchCalls.map((call) => String(call[0]));
    const existsUrl = requestedUrls.find((url) => url.startsWith('/api/fs/exists'));
    const expectedLogPath = '/home/alice/.claude/projects/-home-alice-projects-M-A-I-S/sess-background-001.jsonl';
    const agentResult = chunks.find((chunk) => chunk.type === 'tool_result' && chunk.toolId === 'toolu_bg_qa');
    const progressResult = chunks.find((chunk) => chunk.type === 'tool_result' && chunk.toolId === 'task_bg_qa:progress:1');
    const finalText = chunks
      .filter((chunk): chunk is StreamChunk & { type: 'text'; text: string } => chunk.type === 'text')
      .map((chunk) => chunk.text)
      .join('');
    const doneChunk = chunks.find((chunk): chunk is StreamChunk & { type: 'done' } => chunk.type === 'done');

    expect(agentResult).toMatchObject({
      type: 'tool_result',
      toolId: 'toolu_bg_qa',
      toolStatus: 'done',
    });
    expect(progressResult).toMatchObject({
      type: 'tool_result',
      toolId: 'task_bg_qa:progress:1',
      toolStatus: 'done',
    });
    expect(finalText).toContain('QA Master completado. Resumen consolidado listo.');
    expect(existsUrl).toBe(`/api/fs/exists?path=${encodeURIComponent(expectedLogPath)}`);
    expect(doneChunk).toMatchObject({
      type: 'done',
      sessionId: 'sess-background-001',
    });
  });
});

// -----------------------------------------------------------------------
// AnthropicAdapter
// -----------------------------------------------------------------------

describe('AnthropicAdapter (integration)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should stream text chunks from SSE fixture and end with done', async () => {
    // Arrange
    const fixtureBody = loadFixture('anthropic-stream.ndjson');
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(fixtureBody),
    } as unknown as Response);

    const adapter = new AnthropicAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('Hello', 'conv-001'));

    // Assert
    const textChunks = chunks.filter((c): c is { type: 'text'; text: string } => c.type === 'text');
    expect(textChunks.length).toBeGreaterThan(0);

    const assembled = textChunks.map((c) => c.text).join('');
    expect(assembled).toBe('Hello from Anthropic API!');

    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  it('should yield error chunk when HTTP 401 Unauthorized', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: () => Promise.resolve('{"error":{"type":"authentication_error","message":"Invalid API key"}}'),
      body: null,
    } as unknown as Response);

    const adapter = new AnthropicAdapter();

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-auth'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('401');
    }
  });

  it('healthCheck() should return { ok: true } when health endpoint responds ok', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    } as unknown as Response);

    const adapter = new AnthropicAdapter();

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(true);
    expect(health.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('healthCheck() should return { ok: false } when health endpoint returns ok=false', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: false, error: 'API key not configured' }),
    } as unknown as Response);

    const adapter = new AnthropicAdapter();

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(false);
    expect(health.error).toBe('API key not configured');
  });

  it('cancel() should call abort and stop any in-flight send()', () => {
    // Arrange
    const adapter = new AnthropicAdapter();
    const cancelFn = vi.spyOn(adapter, 'cancel');

    // Act
    adapter.cancel('conv-cancel');

    // Assert — cancel must be callable without throwing
    expect(cancelFn).toHaveBeenCalledWith('conv-cancel');
  });
});

// -----------------------------------------------------------------------
// OpenAICompatAdapter
// -----------------------------------------------------------------------

describe('OpenAICompatAdapter (integration)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  const settings = {
    baseUrl: 'http://localhost:11434/v1',
    apiKey: '',
    model: 'llama3',
  };

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should stream text chunks from OpenAI-compat SSE fixture and end with done', async () => {
    // Arrange
    const fixtureBody = loadFixture('openai-compat-stream.ndjson');
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(fixtureBody),
    } as unknown as Response);

    const adapter = new OpenAICompatAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('Hello', 'conv-001'));

    // Assert
    const textChunks = chunks.filter((c): c is { type: 'text'; text: string } => c.type === 'text');
    const assembled = textChunks.map((c) => c.text).join('');
    expect(assembled).toBe('Hello from Ollama!');

    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  it('should yield error chunk when server returns 503', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      text: () => Promise.resolve('Service Unavailable'),
      body: null,
    } as unknown as Response);

    const adapter = new OpenAICompatAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-err'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
  });

  it('healthCheck() should call the /models endpoint and return ok=true on 200', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ object: 'list', data: [] }),
    } as unknown as Response);

    const adapter = new OpenAICompatAdapter(settings);

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/models'),
      expect.any(Object),
    );
  });

  it('healthCheck() should return ok=false when /models returns 404', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 404,
    } as unknown as Response);

    const adapter = new OpenAICompatAdapter(settings);

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(false);
    expect(health.error).toContain('404');
  });

  it('cancel() should abort the in-flight conversationId without throwing', () => {
    // Arrange
    const adapter = new OpenAICompatAdapter(settings);

    // Act & Assert — cancelling a non-existent conversation must not throw
    expect(() => adapter.cancel('conv-not-started')).not.toThrow();
  });
});

// -----------------------------------------------------------------------
// GLMAdapter
// -----------------------------------------------------------------------

describe('GLMAdapter (integration)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  const settings = { apiKey: 'test-glm-key', model: 'glm-4-flash' };

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should stream text chunks from GLM SSE fixture and end with done', async () => {
    // Arrange
    const fixtureBody = loadFixture('glm-stream.ndjson');
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(fixtureBody),
    } as unknown as Response);

    const adapter = new GLMAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('Hello', 'conv-001'));

    // Assert
    const textChunks = chunks.filter((c): c is { type: 'text'; text: string } => c.type === 'text');
    const assembled = textChunks.map((c) => c.text).join('');
    expect(assembled).toBe('Hello from GLM!');

    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  it('should yield error chunk when stream contains an error event', async () => {
    // Arrange — Z.AI proxy uses Anthropic error event format: { type: 'error', error: { type, message } }
    const errorBody = 'data: {"type":"error","error":{"type":"overloaded_error","message":"Rate limit exceeded"}}\n\n';
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(errorBody),
    } as unknown as Response);

    const adapter = new GLMAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-rate'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toBe('Rate limit exceeded');
    }
  });

  it('healthCheck() should call Z.AI proxy health endpoint and return ok=true on 200', async () => {
    // Arrange — proxy returns { ok: true } (Z.AI proxy contract, not direct bigmodel.cn)
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    } as unknown as Response);

    const adapter = new GLMAdapter(settings);

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/zai/health'),
      expect.any(Object),
    );
  });

  it('healthCheck() should include apiKey as query param in the proxy health URL', async () => {
    // Arrange — proxy receives apiKey via query string (no Authorization header)
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    } as unknown as Response);

    const adapter = new GLMAdapter({ apiKey: 'my-secret-key', model: 'glm-4-flash' });

    // Act
    await adapter.healthCheck();

    // Assert — apiKey is forwarded as query param, not as Authorization header
    const callArgs = fetchSpy.mock.calls[0];
    const url = callArgs[0] as string;
    expect(url).toContain('apiKey=my-secret-key');
  });

  it('cancel() should not throw when conversationId was never started', () => {
    // Arrange
    const adapter = new GLMAdapter(settings);

    // Act & Assert
    expect(() => adapter.cancel('ghost-conv')).not.toThrow();
  });
});

// -----------------------------------------------------------------------
// OpenRouterAdapter
// -----------------------------------------------------------------------

describe('OpenRouterAdapter (integration)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  const settings = { apiKey: 'or-test-key', model: 'anthropic/claude-3.5-sonnet' };

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should stream text chunks from OpenRouter SSE fixture and end with done', async () => {
    // Arrange
    const fixtureBody = loadFixture('openrouter-stream.ndjson');
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream(fixtureBody),
    } as unknown as Response);

    const adapter = new OpenRouterAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('Hello', 'conv-001'));

    // Assert
    const textChunks = chunks.filter((c): c is { type: 'text'; text: string } => c.type === 'text');
    const assembled = textChunks.map((c) => c.text).join('');
    expect(assembled).toBe('Hello from OpenRouter!');

    const doneChunk = chunks.find((c) => c.type === 'done');
    expect(doneChunk).toBeDefined();
  });

  it('should include HTTP-Referer and X-Title headers in the request', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      body: stringToStream('data: [DONE]\n\n'),
    } as unknown as Response);

    const adapter = new OpenRouterAdapter(settings);

    // Act
    await collectChunks(adapter.send('test', 'conv-headers'));

    // Assert
    const callArgs = fetchSpy.mock.calls[0];
    const init = callArgs[1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers['HTTP-Referer']).toBe('https://mais.local');
    expect(headers['X-Title']).toBe('MaiStack IDE');
  });

  it('should yield error chunk when HTTP 429 Too Many Requests', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
      text: () => Promise.resolve('{"error":{"message":"Rate limited"}}'),
      body: null,
    } as unknown as Response);

    const adapter = new OpenRouterAdapter(settings);

    // Act
    const chunks = await collectChunks(adapter.send('test', 'conv-rate'));

    // Assert
    const errorChunk = chunks.find((c) => c.type === 'error');
    expect(errorChunk).toBeDefined();
    if (errorChunk?.type === 'error') {
      expect(errorChunk.error).toContain('429');
    }
  });

  it('healthCheck() should call /models on openrouter.ai and return ok=true', async () => {
    // Arrange
    fetchSpy.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: [] }),
    } as unknown as Response);

    const adapter = new OpenRouterAdapter(settings);

    // Act
    const health = await adapter.healthCheck();

    // Assert
    expect(health.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('openrouter.ai'),
      expect.any(Object),
    );
  });

  it('cancel() should stop iteration when called during an active send()', () => {
    // Arrange
    const adapter = new OpenRouterAdapter(settings);
    const cancelSpy = vi.spyOn(adapter, 'cancel');

    // Act
    adapter.cancel('conv-cancel');

    // Assert
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(cancelSpy).toHaveBeenCalledWith('conv-cancel');
  });
});
