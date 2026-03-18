import { describe, it, expect, beforeEach } from 'vitest';
import { CliStreamParser } from '../CliStreamParser';
import type { StreamChunk } from '../ProviderAdapter';

// AC-1.1: message_start event with usage.input_tokens -> StreamChunk type='usage'
// AC-1.2: message_delta event with usage.output_tokens -> StreamChunk type='usage'

describe('CliStreamParser — usage chunks', () => {
  let parser: CliStreamParser;

  beforeEach(() => {
    parser = new CliStreamParser();
  });

  describe('parseChunks with message_start', () => {
    it('emits a usage chunk with inputTokens from message_start (AC-1.1)', () => {
      const event: Record<string, unknown> = {
        type: 'message_start',
        message: {
          id: 'msg_01',
          role: 'assistant',
          content: [],
          model: 'claude-opus-4',
          usage: {
            input_tokens: 1500,
            output_tokens: 0,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c): c is StreamChunk & { type: 'usage' } => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(1500);
      expect(usageChunk?.usage?.outputTokens).toBe(0);
    });

    it('emits outputTokens from message_start usage when non-zero', () => {
      const event: Record<string, unknown> = {
        type: 'message_start',
        message: {
          usage: {
            input_tokens: 800,
            output_tokens: 25,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(800);
      expect(usageChunk?.usage?.outputTokens).toBe(25);
    });

    it('returns no usage chunk when message_start has no usage field', () => {
      const event: Record<string, unknown> = {
        type: 'message_start',
        message: {
          id: 'msg_02',
          content: [],
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeUndefined();
    });
  });

  describe('parseChunks with message_delta', () => {
    it('emits a usage chunk with outputTokens from message_delta (AC-1.2)', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn' },
        usage: {
          output_tokens: 250,
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.outputTokens).toBe(250);
    });

    it('emits inputTokens=0 for message_delta usage (output-only event)', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        usage: {
          output_tokens: 150,
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(0);
      expect(usageChunk?.usage?.outputTokens).toBe(150);
    });

    it('returns no usage chunk when message_delta has no usage field', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn' },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeUndefined();
    });
  });

  describe('regression — existing event types still work', () => {
    it('ping emits heartbeat chunk', () => {
      const event: Record<string, unknown> = { type: 'ping' };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].type).toBe('heartbeat');
    });

    it('message_stop emits done chunk', () => {
      const event: Record<string, unknown> = { type: 'message_stop' };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].type).toBe('done');
    });

    it('error event emits error chunk', () => {
      const event: Record<string, unknown> = {
        type: 'error',
        error: { message: 'rate_limit' },
      };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].type).toBe('error');
      expect(chunks[0].error).toBe('rate_limit');
    });

    it('content_block_delta emits text chunk', () => {
      const event: Record<string, unknown> = {
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: 'hello' },
      };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].type).toBe('text');
      expect(chunks[0].text).toBe('hello');
    });

    it('unknown type returns empty array', () => {
      const event: Record<string, unknown> = { type: 'something_new_unknown' };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(0);
    });
  });
});
