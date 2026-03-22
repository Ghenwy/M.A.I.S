import { describe, it, expect } from 'vitest';
import type { Message, CompactMeta } from '../Message';
import { formatTokenCount } from '../../state/useContextMetrics';

// ── Helper ─────────────────────────────────────────────────────────────────

function buildCompactNotice(tokensBefore: number, tokensAfter: number): Message {
  return {
    id: `compact-${Date.now()}`,
    role: 'assistant',
    content: `Context compacted: ${formatTokenCount(tokensBefore)} -> ${formatTokenCount(tokensAfter)} tokens`,
    timestamp: Date.now(),
    conversationId: 'conv-test',
    isCompactNotice: true,
    compactMeta: { tokensBefore, tokensAfter },
  };
}

function isCompactCommand(text: string): boolean {
  return text.trim().toLowerCase() === '/compact';
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe('Compact detection', () => {
  describe('isCompactCommand', () => {
    it('should detect exact /compact command', () => {
      expect(isCompactCommand('/compact')).toBe(true);
    });

    it('should detect /compact with leading/trailing whitespace', () => {
      expect(isCompactCommand('  /compact  ')).toBe(true);
    });

    it('should detect /compact case-insensitively', () => {
      expect(isCompactCommand('/COMPACT')).toBe(true);
      expect(isCompactCommand('/Compact')).toBe(true);
    });

    it('should NOT match /compact with additional text', () => {
      expect(isCompactCommand('/compact now')).toBe(false);
      expect(isCompactCommand('/compact123')).toBe(false);
    });

    it('should NOT match other slash commands', () => {
      expect(isCompactCommand('/clear')).toBe(false);
      expect(isCompactCommand('/help')).toBe(false);
    });

    it('should NOT match plain messages', () => {
      expect(isCompactCommand('compact')).toBe(false);
      expect(isCompactCommand('hello world')).toBe(false);
    });
  });

  describe('compact notice message structure', () => {
    it('should have role assistant', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect(notice.role).toBe('assistant');
    });

    it('should have isCompactNotice true', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect(notice.isCompactNotice).toBe(true);
    });

    it('should include tokensBefore in compactMeta', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect((notice.compactMeta as CompactMeta).tokensBefore).toBe(5000);
    });

    it('should include tokensAfter in compactMeta', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect((notice.compactMeta as CompactMeta).tokensAfter).toBe(1200);
    });

    it('should include formatted token counts in content', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect(notice.content).toContain('5.0K');
      expect(notice.content).toContain('1.2K');
    });

    it('should include before arrow after in content', () => {
      const notice = buildCompactNotice(5000, 1200);
      expect(notice.content).toMatch(/5\.0K\s*->\s*1\.2K/);
    });

    it('should have a non-empty id', () => {
      const notice = buildCompactNotice(500, 100);
      expect(notice.id).toBeTruthy();
      expect(notice.id).toContain('compact-');
    });

    it('should have a valid timestamp', () => {
      const before = Date.now();
      const notice = buildCompactNotice(500, 100);
      const after = Date.now();
      expect(notice.timestamp).toBeGreaterThanOrEqual(before);
      expect(notice.timestamp).toBeLessThanOrEqual(after + 5);
    });
  });

  describe('compactMeta field', () => {
    it('should handle zero tokensBefore (fresh session edge case)', () => {
      const notice = buildCompactNotice(0, 0);
      expect((notice.compactMeta as CompactMeta).tokensBefore).toBe(0);
      expect((notice.compactMeta as CompactMeta).tokensAfter).toBe(0);
    });

    it('should handle large token counts', () => {
      const notice = buildCompactNotice(195_000, 12_000);
      const meta = notice.compactMeta as CompactMeta;
      expect(meta.tokensBefore).toBe(195_000);
      expect(meta.tokensAfter).toBe(12_000);
      expect(notice.content).toContain('195.0K');
      expect(notice.content).toContain('12.0K');
    });

    it('should not have toolUses set', () => {
      const notice = buildCompactNotice(1000, 400);
      expect(notice.toolUses).toBeUndefined();
    });

    it('should not have renderBlocks set', () => {
      const notice = buildCompactNotice(1000, 400);
      expect(notice.renderBlocks).toBeUndefined();
    });
  });
});
