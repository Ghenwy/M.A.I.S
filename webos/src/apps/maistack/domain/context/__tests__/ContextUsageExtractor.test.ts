import { describe, it, expect } from 'vitest';
import {
  extractContextUsage,
  type ContextUsage,
} from '../ContextUsageExtractor';
import type { SessionLogRecord } from '../../providers/CliBackgroundWatcher';

function expectContextUsage(result: ContextUsage | null): ContextUsage {
  expect(result).not.toBeNull();
  return result as ContextUsage;
}

// ATDD: ContextUsageExtractor — pure domain service
// Extracts real token usage from Claude CLI session JSONL records.
// Formula: totalContext = input_tokens + cache_creation_input_tokens + cache_read_input_tokens

describe('ContextUsageExtractor', () => {
  describe('extractContextUsage', () => {
    it('returns null for empty records', () => {
      const result = extractContextUsage([]);
      expect(result).toBeNull();
    });

    it('returns null when no assistant entries exist', () => {
      const records: SessionLogRecord[] = [
        { type: 'user', message: { content: 'Hello' } },
        { type: 'system', message: { content: 'init' } },
      ];
      const result = extractContextUsage(records);
      expect(result).toBeNull();
    });

    it('extracts usage from last assistant entry correctly', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [{ type: 'text', text: 'First response' }],
            usage: {
              input_tokens: 5,
              cache_creation_input_tokens: 500,
              cache_read_input_tokens: 50000,
              output_tokens: 200,
            },
          },
        },
        { type: 'user', message: { content: 'Follow up' } },
        {
          type: 'assistant',
          message: {
            content: [{ type: 'text', text: 'Second response' }],
            usage: {
              input_tokens: 1,
              cache_creation_input_tokens: 623,
              cache_read_input_tokens: 111592,
              output_tokens: 340,
            },
          },
        },
      ];

      const result = extractContextUsage(records);
      const usage = expectContextUsage(result);

      expect(usage.inputTokens).toBe(1);
      expect(usage.cacheCreationTokens).toBe(623);
      expect(usage.cacheReadTokens).toBe(111592);
      expect(usage.outputTokens).toBe(340);
    });

    it('computes totalContext = input + cache_creation + cache_read', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [],
            usage: {
              input_tokens: 1,
              cache_creation_input_tokens: 623,
              cache_read_input_tokens: 111592,
              output_tokens: 340,
            },
          },
        },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      // 1 + 623 + 111592 = 112216
      expect(result.totalContext).toBe(112216);
    });

    it('handles missing cache fields by defaulting to 0', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [],
            usage: {
              input_tokens: 1500,
              output_tokens: 250,
              // cache fields missing entirely
            },
          },
        },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      expect(result.inputTokens).toBe(1500);
      expect(result.cacheCreationTokens).toBe(0);
      expect(result.cacheReadTokens).toBe(0);
      expect(result.outputTokens).toBe(250);
      expect(result.totalContext).toBe(1500); // 1500 + 0 + 0
    });

    it('ignores user entries and only reads assistant entries', () => {
      const records: SessionLogRecord[] = [
        { type: 'user', message: { content: 'question' } },
        {
          type: 'assistant',
          message: {
            content: [],
            usage: {
              input_tokens: 10,
              cache_creation_input_tokens: 100,
              cache_read_input_tokens: 1000,
              output_tokens: 50,
            },
          },
        },
        { type: 'user', message: { content: 'another question' } },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      expect(result.totalContext).toBe(1110); // 10 + 100 + 1000
      expect(result.outputTokens).toBe(50);
    });

    it('handles records with no message.usage gracefully', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [{ type: 'text', text: 'response without usage' }],
            // usage field is absent
          },
        },
      ];

      const result = extractContextUsage(records);
      expect(result).toBeNull();
    });

    it('skips assistant entries without usage and uses last one that has usage', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [],
            usage: {
              input_tokens: 500,
              cache_creation_input_tokens: 1000,
              cache_read_input_tokens: 5000,
              output_tokens: 100,
            },
          },
        },
        {
          type: 'assistant',
          message: {
            content: [{ type: 'text', text: 'no usage here' }],
            // no usage
          },
        },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      // Should use the first assistant entry since the last one has no usage
      expect(result.inputTokens).toBe(500);
      expect(result.totalContext).toBe(6500); // 500 + 1000 + 5000
    });

    it('handles assistant entry with message but no content', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            usage: {
              input_tokens: 2,
              cache_creation_input_tokens: 0,
              cache_read_input_tokens: 80000,
              output_tokens: 150,
            },
          },
        },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      expect(result.totalContext).toBe(80002); // 2 + 0 + 80000
      expect(result.outputTokens).toBe(150);
    });

    it('handles assistant entry with zero for all usage fields', () => {
      const records: SessionLogRecord[] = [
        {
          type: 'assistant',
          message: {
            content: [],
            usage: {
              input_tokens: 0,
              cache_creation_input_tokens: 0,
              cache_read_input_tokens: 0,
              output_tokens: 0,
            },
          },
        },
      ];

      const result = extractContextUsage(records) as ContextUsage;

      expect(result.totalContext).toBe(0);
      expect(result.outputTokens).toBe(0);
    });
  });
});
