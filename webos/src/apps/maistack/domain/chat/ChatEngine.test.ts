// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { ChatEngine } from './ChatEngine';
import type { Message as ChatMessage } from './Message';
import type { ProviderAdapter, StreamChunk, HealthStatus } from '../providers/ProviderAdapter';

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

function makeMockProvider(chunks: StreamChunk[]): ProviderAdapter {
  return {
    id: 'mock',
    name: 'Mock Provider',
    async *send(_message: string, _conversationId: string) {
      for (const chunk of chunks) {
        yield chunk;
      }
    },
    healthCheck(): Promise<HealthStatus> {
      return Promise.resolve({ ok: true, latencyMs: 1 });
    },
    cancel: vi.fn(),
  };
}

function makeErrorProvider(message: string): ProviderAdapter {
  return {
    id: 'error-provider',
    name: 'Error Provider',
    async *send() {
      yield { type: 'error' as const, error: message };
      yield { type: 'done' as const };
    },
    healthCheck(): Promise<HealthStatus> {
      return Promise.resolve({ ok: false, error: 'not available' });
    },
    cancel: vi.fn(),
  };
}

// -----------------------------------------------------------------------
// Tests
// -----------------------------------------------------------------------

describe('ChatEngine', () => {
  const CONV_ID = 'conv-001';

  describe('sendMessage()', () => {
    it('should emit message:start event before streaming begins', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'Hi' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      const events: string[] = [];
      engine.onEvent((ev) => events.push(ev.type));

      // Act
      await engine.sendMessage('Hello', CONV_ID);

      // Assert
      expect(events[0]).toBe('message:start');
    });

    it('should emit message:chunk events for each text chunk yielded by the provider', async () => {
      // Arrange
      const provider = makeMockProvider([
        { type: 'text', text: 'Hello' },
        { type: 'text', text: ' world' },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);
      const chunkTexts: string[] = [];
      engine.onEvent((ev) => {
        if (ev.type === 'message:chunk' && ev.chunk?.type === 'text') {
          chunkTexts.push(ev.chunk.text ?? '');
        }
      });

      // Act
      await engine.sendMessage('Test', CONV_ID);

      // Assert
      expect(chunkTexts).toEqual(['Hello', ' world']);
    });

    it('should emit message:done event with the fully assembled message', async () => {
      // Arrange
      const provider = makeMockProvider([
        { type: 'text', text: 'First ' },
        { type: 'text', text: 'second.' },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);
      let doneMessage: { content: string } | undefined;
      engine.onEvent((ev) => {
        if (ev.type === 'message:done') doneMessage = ev.message;
      });

      // Act
      await engine.sendMessage('Question', CONV_ID);

      // Assert
      expect(doneMessage).toBeDefined();
      expect(doneMessage?.content).toBe('First second.');
    });

    it('should store user and assistant messages in history after a successful send', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'pong' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);

      // Act
      await engine.sendMessage('ping', CONV_ID);
      const history = engine.getHistory(CONV_ID);

      // Assert
      expect(history).toHaveLength(2);
      expect(history[0].role).toBe('user');
      expect(history[0].content).toBe('ping');
      expect(history[1].role).toBe('assistant');
      expect(history[1].content).toBe('pong');
    });

    it('should emit message:error and throw when provider yields an error chunk', async () => {
      // Arrange
      const engine = new ChatEngine(makeErrorProvider('Something went wrong'));
      let errorEmitted: string | undefined;
      let errorCount = 0;
      engine.onEvent((ev) => {
        if (ev.type === 'message:error') {
          errorEmitted = ev.error;
          errorCount += 1;
        }
      });

      // Act & Assert
      await expect(engine.sendMessage('Bad request', CONV_ID)).rejects.toThrow('Something went wrong');
      expect(errorEmitted).toBe('Something went wrong');
      expect(errorCount).toBe(1);
    });

    it('should assign unique ids to user and assistant messages', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'Reply' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);

      // Act
      await engine.sendMessage('Hello', CONV_ID);
      const history = engine.getHistory(CONV_ID);

      // Assert
      expect(history[0].id).toBeTruthy();
      expect(history[1].id).toBeTruthy();
      expect(history[0].id).not.toBe(history[1].id);
    });

    it('should include conversationId on emitted events', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'done' }]);
      const engine = new ChatEngine(provider);
      const ids: string[] = [];
      engine.onEvent((ev) => { if (ev.conversationId) ids.push(ev.conversationId); });

      // Act
      await engine.sendMessage('hi', CONV_ID);

      // Assert
      expect(ids.every((id) => id === CONV_ID)).toBe(true);
      expect(ids.length).toBeGreaterThan(0);
    });

    it('should build renderBlocks in text-dispatch-text order and keep agents running until tool_result', async () => {
      const provider = makeMockProvider([
        { type: 'text', text: 'Despacho tres Emeralds.' },
        {
          type: 'tool_use',
          toolId: 'agent-1',
          toolName: 'TaskCreate',
          toolKind: 'agent',
          toolDisplayName: 'mais_tech_worker_one',
          toolSummary: 'Tech health: lint, dead code, LOC',
          groupKey: 'mais_tech_worker_one',
          startedAt: 1_000,
          toolInput: { subagent_type: 'mais_tech_worker_one' },
        },
        {
          type: 'tool_use',
          toolId: 'tool-1',
          toolName: 'Read',
          toolKind: 'tool',
          toolDisplayName: 'Read',
          groupKey: 'read',
          startedAt: 1_100,
          toolInput: { file_path: 'src/main.ts' },
        },
        { type: 'text', text: 'Resumen final.' },
        {
          type: 'tool_result',
          toolId: 'tool-1',
          toolName: 'Read',
          toolKind: 'tool',
          groupKey: 'read',
          toolResult: 'ok',
          toolStatus: 'done',
          completedAt: 1_200,
        },
        {
          type: 'tool_result',
          toolId: 'agent-1',
          toolName: 'TaskCreate',
          toolKind: 'agent',
          toolDisplayName: 'mais_tech_worker_one',
          toolSummary: 'Tech health: lint, dead code, LOC',
          toolResult: 'done',
          toolStatus: 'done',
          completedAt: 2_000,
        },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);
      const updates: ChatMessage[] = [];
      engine.onEvent((ev) => {
        if (ev.type === 'message:update' && ev.message) {
          updates.push(ev.message);
        }
      });

      const finalMessage = await engine.sendMessage('Launch agents', CONV_ID);
      const runningUpdate = updates.find((message) =>
        message.renderBlocks?.some(
          (block) => block.type === 'dispatch' && block.agents.some((agent) => agent.status === 'running'),
        ),
      );

      expect(runningUpdate).toBeDefined();
      const runningDispatch = runningUpdate?.renderBlocks?.find((block) => block.type === 'dispatch');
      expect(runningDispatch?.type).toBe('dispatch');
      if (runningDispatch?.type === 'dispatch') {
        expect(runningDispatch.agents[0]?.status).toBe('running');
      }

      expect(finalMessage.renderBlocks?.map((block) => block.type)).toEqual(['text', 'dispatch', 'text']);
      expect(finalMessage.renderBlocks?.[0]).toMatchObject({
        type: 'text',
        content: 'Despacho tres Emeralds.',
      });
      expect(finalMessage.renderBlocks?.[2]).toMatchObject({
        type: 'text',
        content: 'Resumen final.',
      });

      const finalDispatch = finalMessage.renderBlocks?.[1];
      expect(finalDispatch?.type).toBe('dispatch');
      if (finalDispatch?.type === 'dispatch') {
        expect(finalDispatch.status).toBe('done');
        expect(finalDispatch.collapsed).toBe(true);
        expect(finalDispatch.agents[0]).toMatchObject({
          displayName: 'mais_tech_worker_one',
          status: 'done',
          completedAt: 2_000,
        });
        expect(finalDispatch.toolGroups[0]).toMatchObject({
          groupKey: 'read',
          status: 'done',
          count: 1,
        });
      }
    });

    it('should reconcile tool_result chunks that arrive before tool_use', async () => {
      const provider = makeMockProvider([
        {
          type: 'tool_result',
          toolId: 'agent-early',
          toolResult: 'done',
          toolStatus: 'done',
          completedAt: 2_000,
        },
        {
          type: 'tool_use',
          toolId: 'agent-early',
          toolName: 'Task',
          toolKind: 'agent',
          toolDisplayName: 'mais_sec_worker_one',
          toolSummary: 'Security scan: secrets, OWASP patterns',
          groupKey: 'mais_sec_worker_one',
          toolInput: { subagent_type: 'mais_sec_worker_one' },
          startedAt: 1_000,
        },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);

      const finalMessage = await engine.sendMessage('Launch security agent', CONV_ID);
      expect(finalMessage.toolUses).toHaveLength(1);
      expect(finalMessage.toolUses?.[0]).toMatchObject({
        id: 'agent-early',
        kind: 'agent',
        displayName: 'mais_sec_worker_one',
        status: 'done',
        startedAt: 1_000,
        completedAt: 2_000,
      });
      expect(finalMessage.renderBlocks?.[0]?.type).toBe('dispatch');
      if (finalMessage.renderBlocks?.[0]?.type === 'dispatch') {
        expect(finalMessage.renderBlocks[0].agents[0]?.status).toBe('done');
      }
    });
  });

  describe('cancelMessage()', () => {
    it('should call provider.cancel() with the correct conversationId', () => {
      // Arrange
      const provider = makeMockProvider([]);
      const cancelSpy = vi.spyOn(provider, 'cancel');
      const engine = new ChatEngine(provider);

      // Act
      engine.cancelMessage(CONV_ID);

      // Assert
      expect(cancelSpy).toHaveBeenCalledWith(CONV_ID);
      expect(cancelSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('getHistory()', () => {
    it('should return an empty array for a conversation with no messages', () => {
      // Arrange
      const engine = new ChatEngine(makeMockProvider([]));

      // Act
      const history = engine.getHistory('nonexistent-conv');

      // Assert
      expect(history).toEqual([]);
    });

    it('should return all messages in insertion order for the requested conversationId', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'A1' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      await engine.sendMessage('Q1', CONV_ID);
      await engine.sendMessage('Q2', CONV_ID);

      // Act
      const history = engine.getHistory(CONV_ID);

      // Assert
      expect(history).toHaveLength(4);
      expect(history[0].content).toBe('Q1');
      expect(history[2].content).toBe('Q2');
    });

    it('should not mix messages from different conversationIds', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'reply' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      await engine.sendMessage('conv-A message', 'conv-A');
      await engine.sendMessage('conv-B message', 'conv-B');

      // Act
      const histA = engine.getHistory('conv-A');
      const histB = engine.getHistory('conv-B');

      // Assert
      expect(histA).toHaveLength(2);
      expect(histA[0].conversationId).toBe('conv-A');
      expect(histB).toHaveLength(2);
      expect(histB[0].conversationId).toBe('conv-B');
    });
  });

  describe('clearHistory()', () => {
    it('should remove all messages for the given conversationId', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'ok' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      await engine.sendMessage('ping', CONV_ID);
      expect(engine.getHistory(CONV_ID)).toHaveLength(2);

      // Act
      engine.clearHistory(CONV_ID);

      // Assert
      expect(engine.getHistory(CONV_ID)).toHaveLength(0);
    });

    it('should emit a history:clear event with the conversationId', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'ok' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      await engine.sendMessage('ping', CONV_ID);
      let clearEvent: { type: string; conversationId?: string } | undefined;
      engine.onEvent((ev) => { if (ev.type === 'history:clear') clearEvent = ev; });

      // Act
      engine.clearHistory(CONV_ID);

      // Assert
      expect(clearEvent).toBeDefined();
      expect(clearEvent?.conversationId).toBe(CONV_ID);
    });

    it('should not affect history for other conversations when clearing one', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'r' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      await engine.sendMessage('msg', 'conv-keep');
      await engine.sendMessage('msg', 'conv-clear');

      // Act
      engine.clearHistory('conv-clear');

      // Assert
      expect(engine.getHistory('conv-keep')).toHaveLength(2);
      expect(engine.getHistory('conv-clear')).toHaveLength(0);
    });
  });

  describe('onEvent() unsubscribe', () => {
    it('should stop delivering events after the returned unsubscribe function is called', async () => {
      // Arrange
      const provider = makeMockProvider([{ type: 'text', text: 'x' }, { type: 'done' }]);
      const engine = new ChatEngine(provider);
      const received: string[] = [];
      const unsubscribe = engine.onEvent((ev) => received.push(ev.type));

      // Act — unsubscribe before first send
      unsubscribe();
      await engine.sendMessage('hi', CONV_ID);

      // Assert
      expect(received).toHaveLength(0);
    });
  });

  describe('setProvider()', () => {
    it('should switch provider so subsequent sendMessage calls use the new provider', async () => {
      // Arrange
      const providerA = makeMockProvider([{ type: 'text', text: 'from-A' }, { type: 'done' }]);
      const providerB = makeMockProvider([{ type: 'text', text: 'from-B' }, { type: 'done' }]);
      const engine = new ChatEngine(providerA);

      // Act
      await engine.sendMessage('first', CONV_ID);
      engine.setProvider(providerB);
      await engine.sendMessage('second', CONV_ID);

      // Assert
      const history = engine.getHistory(CONV_ID);
      expect(history[1].content).toBe('from-A');
      expect(history[3].content).toBe('from-B');
    });
  });

  describe('upsertTool() edge cases', () => {
    it('should finalize orphan tool_use as error when stream ends without tool_result', async () => {
      // Arrange — provider yields a tool_use with no matching tool_result before done
      const provider = makeMockProvider([
        {
          type: 'tool_use',
          toolId: 'orphan-1',
          toolName: 'Read',
          toolKind: 'tool' as const,
          toolDisplayName: 'Read',
          groupKey: 'read',
          startedAt: 1_000,
          toolInput: { file_path: '/test' },
        },
        { type: 'text', text: 'reading file...' },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);

      // Act
      const finalMessage = await engine.sendMessage('read file', CONV_ID);

      // Assert — engine finalizes orphan tools with status 'error' and assigns completedAt
      expect(finalMessage.toolUses).toHaveLength(1);
      expect(finalMessage.toolUses?.[0]).toMatchObject({
        id: 'orphan-1',
        rawName: 'Read',
        status: 'error',
      });
      expect(finalMessage.toolUses?.[0]?.completedAt).toBeGreaterThan(0);
      expect(finalMessage.renderBlocks?.some((block) => block.type === 'dispatch')).toBe(true);
    });

    it('should handle tool_use with undefined toolSummary without crash', async () => {
      // Arrange
      const provider = makeMockProvider([
        {
          type: 'tool_use',
          toolId: 'no-summary-1',
          toolName: 'Agent',
          toolKind: 'agent' as const,
          toolDisplayName: 'Agent',
          toolSummary: undefined,
          groupKey: 'agent',
          startedAt: 1_000,
          toolInput: {},
        },
        {
          type: 'tool_result',
          toolId: 'no-summary-1',
          toolName: 'Agent',
          toolKind: 'agent' as const,
          toolResult: 'done',
          toolStatus: 'done' as const,
          completedAt: 2_000,
        },
        { type: 'done' },
      ]);
      const engine = new ChatEngine(provider);

      // Act
      const finalMessage = await engine.sendMessage('run agent', CONV_ID);

      // Assert
      expect(finalMessage.toolUses).toHaveLength(1);
      const tool = finalMessage.toolUses?.[0];
      expect(tool).toBeDefined();
      expect(tool?.displayName ?? tool?.rawName).toBeTruthy();
      expect(tool?.status).toBe('done');
    });
  });
});
