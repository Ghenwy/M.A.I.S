import { describe, it, expect, beforeEach } from 'vitest';
import { CliStreamParser } from '../CliStreamParser';
import type { StreamChunk } from '../ProviderAdapter';

// AC-1.1: message_start event with usage.input_tokens -> StreamChunk type='usage'
// AC-1.2: message_delta event with usage.output_tokens -> StreamChunk type='usage'
// AC-1.3: assistant event (Claude Code format) with message.usage -> StreamChunk type='usage'

describe('CliStreamParser — usage chunks', () => {
  let parser: CliStreamParser;

  beforeEach(() => {
    parser = new CliStreamParser();
  });

  describe('parseChunks with message_start', () => {
    it('emits totalContext = input + cache_creation + cache_read (AC-1.1)', () => {
      const event: Record<string, unknown> = {
        type: 'message_start',
        message: {
          id: 'msg_01',
          role: 'assistant',
          content: [],
          model: 'claude-opus-4',
          usage: {
            input_tokens: 2,
            cache_creation_input_tokens: 43205,
            cache_read_input_tokens: 0,
            output_tokens: 0,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c): c is StreamChunk & { type: 'usage' } => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(43207); // 2 + 43205 + 0
      expect(usageChunk?.usage?.outputTokens).toBe(0);
    });

    it('computes totalContext without cache fields (uncached session)', () => {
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
      // No cache fields → totalContext = input_tokens only
      expect(usageChunk?.usage?.inputTokens).toBe(800);
      // outputTokens always 0 for context bar (input side only)
      expect(usageChunk?.usage?.outputTokens).toBe(0);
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

    it('includes cache_read_input_tokens in totalContext', () => {
      const event: Record<string, unknown> = {
        type: 'message_start',
        message: {
          usage: {
            input_tokens: 1,
            cache_creation_input_tokens: 2000,
            cache_read_input_tokens: 100000,
            output_tokens: 0,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk?.usage?.inputTokens).toBe(102001); // 1 + 2000 + 100000
    });
  });

  describe('parseChunks with message_delta', () => {
    it('returns empty array — message_delta does not emit usage (AC-1.2)', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn' },
        usage: {
          output_tokens: 250,
        },
      };

      const chunks = parser.parseChunks(event);
      // message_delta skips usage to avoid overwriting totalContext from message_start
      expect(chunks).toHaveLength(0);
    });

    it('returns empty array even with large output_tokens', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        usage: {
          output_tokens: 150,
        },
      };

      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(0);
    });

    it('returns empty array when message_delta has no usage field', () => {
      const event: Record<string, unknown> = {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn' },
      };

      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(0);
    });
  });

  describe('parseChunks with assistant event (Claude Code stream format)', () => {
    it('emits usage chunk with totalContext from message.usage (AC-1.3)', () => {
      // Real Claude Code stream-json format: type=assistant with message.usage
      const event: Record<string, unknown> = {
        type: 'assistant',
        message: {
          id: 'msg_01HBpBC4QcMFbQpkJmWHUQUT',
          role: 'assistant',
          content: [{ type: 'text', text: 'OK' }],
          model: 'claude-sonnet-4-6',
          usage: {
            input_tokens: 3,
            cache_creation_input_tokens: 28652,
            cache_read_input_tokens: 12746,
            output_tokens: 1,
          },
        },
        session_id: 'a68f86f3-2c45-4ce4-9e5b-1c1f56ec7304',
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');
      const textChunk = chunks.find((c) => c.type === 'text');

      // Usage: 3 + 28652 + 12746 = 41401
      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(41401);
      expect(usageChunk?.usage?.outputTokens).toBe(0);
      // Text should also be emitted
      expect(textChunk).toBeDefined();
      expect(textChunk?.text).toBe('OK');
    });

    it('emits usage chunk even when content is empty', () => {
      const event: Record<string, unknown> = {
        type: 'assistant',
        message: {
          content: [],
          usage: {
            input_tokens: 500,
            cache_creation_input_tokens: 0,
            cache_read_input_tokens: 80000,
            output_tokens: 50,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(80500); // 500 + 0 + 80000
      expect(usageChunk?.usage?.outputTokens).toBe(0);
    });

    it('emits usage chunk when content is not an array (usage-only record)', () => {
      const event: Record<string, unknown> = {
        type: 'assistant',
        message: {
          usage: {
            input_tokens: 10,
            cache_creation_input_tokens: 1000,
            cache_read_input_tokens: 5000,
            output_tokens: 200,
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(6010); // 10 + 1000 + 5000
    });

    it('returns only text when assistant event has no usage field', () => {
      const event: Record<string, unknown> = {
        type: 'assistant',
        message: {
          content: [{ type: 'text', text: 'Hello' }],
          // no usage field
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');
      const textChunk = chunks.find((c) => c.type === 'text');

      expect(usageChunk).toBeUndefined();
      expect(textChunk).toBeDefined();
      expect(textChunk?.text).toBe('Hello');
    });

    it('handles missing cache fields by defaulting to 0', () => {
      const event: Record<string, unknown> = {
        type: 'assistant',
        message: {
          content: [{ type: 'text', text: 'test' }],
          usage: {
            input_tokens: 2000,
            output_tokens: 100,
            // no cache fields
          },
        },
      };

      const chunks = parser.parseChunks(event);
      const usageChunk = chunks.find((c) => c.type === 'usage');

      expect(usageChunk).toBeDefined();
      expect(usageChunk?.usage?.inputTokens).toBe(2000); // 2000 + 0 + 0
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
      expect(chunks[0]).toMatchObject({ error: 'rate_limit' });
    });

    it('content_block_delta emits text chunk', () => {
      const event: Record<string, unknown> = {
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: 'hello' },
      };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].type).toBe('text');
      expect(chunks[0]).toMatchObject({ text: 'hello' });
    });

    it('unknown type returns empty array', () => {
      const event: Record<string, unknown> = { type: 'something_new_unknown' };
      const chunks = parser.parseChunks(event);
      expect(chunks).toHaveLength(0);
    });
  });
});
