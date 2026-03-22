import { describe, it, expect } from 'vitest';
import {
  estimateTokens,
  estimateConversationTokens,
  contextRatio,
  getContextLimit,
  contextWarningLevel,
  formatTokenCount,
  formatContextLabel,
  preferRealTokens,
} from '../useContextMetrics';
import type { Message } from '../../chat/Message';

describe('useContextMetrics', () => {
  describe('estimateTokens', () => {
    it('returns approximately chars/4 for a string', () => {
      const text = 'Hello, World!';
      const tokens = estimateTokens(text);
      expect(tokens).toBe(Math.ceil(text.length / 4));
    });

    it('returns 0 for empty string', () => {
      const tokens = estimateTokens('');
      expect(tokens).toBe(0);
    });

    it('handles long text correctly', () => {
      const text = 'a'.repeat(1000);
      const tokens = estimateTokens(text);
      expect(tokens).toBe(250); // 1000 / 4
    });
  });

  describe('estimateConversationTokens', () => {
    it('sums all messages content tokens', () => {
      const messages: Message[] = [
        {
          id: '1',
          role: 'user',
          content: 'Hello',
          timestamp: Date.now(),
          conversationId: 'conv1',
        },
        {
          id: '2',
          role: 'assistant',
          content: 'Hi there',
          timestamp: Date.now(),
          conversationId: 'conv1',
        },
      ];
      const total = estimateConversationTokens(messages);
      const expected = Math.ceil(5 / 4) + Math.ceil(8 / 4);
      expect(total).toBe(expected);
    });

    it('returns 0 for empty array', () => {
      const total = estimateConversationTokens([]);
      expect(total).toBe(0);
    });
  });

  describe('contextRatio', () => {
    it('returns used/limit between 0 and 1', () => {
      const ratio = contextRatio(50000, 200000);
      expect(ratio).toBe(0.25);
    });

    it('returns 0 when no messages', () => {
      const ratio = contextRatio(0, 200000);
      expect(ratio).toBe(0);
    });

    it('caps at 1.0 and never exceeds', () => {
      const ratio = contextRatio(250000, 200000);
      expect(ratio).toBe(1.0);
    });

    it('returns 0 for zero or negative limit', () => {
      const ratio = contextRatio(100, 0);
      expect(ratio).toBe(0);
    });
  });

  describe('getContextLimit', () => {
    it('returns 200000 for claude-cli', () => {
      expect(getContextLimit('claude-cli')).toBe(200000);
    });

    it('returns 200000 for anthropic', () => {
      expect(getContextLimit('anthropic')).toBe(200000);
    });

    it('returns 128000 for openai-compat', () => {
      expect(getContextLimit('openai-compat')).toBe(128000);
    });

    it('returns 128000 for glm', () => {
      expect(getContextLimit('glm')).toBe(128000);
    });

    it('returns 200000 for openrouter', () => {
      expect(getContextLimit('openrouter')).toBe(200000);
    });

    it('returns 128000 for zai-claude-cli', () => {
      expect(getContextLimit('zai-claude-cli')).toBe(128000);
    });

    it('returns 128000 as default for unknown providers', () => {
      expect(getContextLimit('unknown')).toBe(128000);
    });
  });

  describe('contextWarningLevel', () => {
    it('returns ok for ratio < 0.7', () => {
      expect(contextWarningLevel(0.5)).toBe('ok');
    });

    it('returns warning for ratio > 0.7 and <= 0.9', () => {
      expect(contextWarningLevel(0.8)).toBe('warning');
    });

    it('returns critical for ratio > 0.9', () => {
      expect(contextWarningLevel(0.95)).toBe('critical');
    });

    it('returns critical for ratio at exactly 0.9', () => {
      expect(contextWarningLevel(0.91)).toBe('critical');
    });
  });

  describe('formatTokenCount', () => {
    it('formats large numbers with K suffix', () => {
      expect(formatTokenCount(1500)).toBe('1.5K');
      expect(formatTokenCount(128000)).toBe('128.0K');
      expect(formatTokenCount(200000)).toBe('200.0K');
    });

    it('formats small numbers as is', () => {
      expect(formatTokenCount(500)).toBe('500');
      expect(formatTokenCount(999)).toBe('999');
    });

    it('handles 0', () => {
      expect(formatTokenCount(0)).toBe('0');
    });
  });

  describe('formatContextLabel', () => {
    it('formats context label correctly', () => {
      expect(formatContextLabel(50000, 200000)).toBe('50.0K / 200.0K');
      expect(formatContextLabel(500, 128000)).toBe('500 / 128.0K');
      expect(formatContextLabel(0, 200000)).toBe('0 / 200.0K');
    });
  });

  describe('preferRealTokens', () => {
    it('returns real value when real is a positive number (AC-1.4)', () => {
      expect(preferRealTokens(1500, 2000)).toBe(1500);
    });

    it('returns estimated when real is null (AC-1.4 fallback)', () => {
      expect(preferRealTokens(null, 2000)).toBe(2000);
    });

    it('returns estimated when real is 0 (treat zero as no data)', () => {
      expect(preferRealTokens(0, 2000)).toBe(2000);
    });

    it('returns large real value correctly', () => {
      expect(preferRealTokens(50000, 1000)).toBe(50000);
    });

    it('returns estimated when real is null and estimated is 0', () => {
      expect(preferRealTokens(null, 0)).toBe(0);
    });
  });
});
