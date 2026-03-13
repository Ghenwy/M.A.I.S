// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { ChatEngine } from './ChatEngine';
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
      engine.onEvent((ev) => {
        if (ev.type === 'message:error') errorEmitted = ev.error;
      });

      // Act & Assert
      await expect(engine.sendMessage('Bad request', CONV_ID)).rejects.toThrow('Something went wrong');
      expect(errorEmitted).toBe('Something went wrong');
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
});
