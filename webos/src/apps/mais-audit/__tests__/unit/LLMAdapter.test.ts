/**
 * MAIS Audit - LLMAdapter Unit Tests
 *
 * Focuses on: buffered SSE chunk-boundary handling, Zod schema validation,
 * path sanitization, and graceful fallback on parse failure.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock CsrfService ────────────────────────────────────────────────────────
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';
import { LLMAdapter } from '../../adapters/LLMAdapter';

const mockFetch = fetchWithCsrf as ReturnType<typeof vi.fn>;

// ── SSE stream helpers ─────────────────────────────────────────────────────

/**
 * Build a ReadableStream that emits chunks with a synthetic delay.
 * Useful for simulating chunk-boundary splits.
 */
function makeStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let index = 0;
  return new ReadableStream({
    pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(encoder.encode(chunks[index++]));
      } else {
        controller.close();
      }
    }
  });
}

/**
 * Build a full SSE event string for a given text payload.
 */
function sseEvent(text: string): string {
  const payload = JSON.stringify({
    type: 'assistant',
    message: {
      content: [{ type: 'text', text }]
    }
  });
  return `data: ${payload}\n\n`;
}

/**
 * Build a full SSE event with content blocks at top-level (alternate format).
 */
function sseContentEvent(text: string): string {
  const payload = JSON.stringify({
    type: 'content_block_delta',
    content: [{ type: 'text', text }]
  });
  return `data: ${payload}\n\n`;
}

function makeStreamResponse(chunks: string[]): Response {
  return {
    ok: true,
    status: 200,
    body: makeStream(chunks)
  } as unknown as Response;
}

describe('LLMAdapter', () => {
  let adapter: LLMAdapter;

  beforeEach(() => {
    adapter = new LLMAdapter('', 5000);
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── Buffered SSE chunk boundary ────────────────────────────────────────────

  describe('Buffered SSE chunk-boundary handling', () => {
    it('should correctly concatenate text when event is delivered in one chunk', async () => {
      const fullEvent = sseEvent('Hello world');
      mockFetch.mockResolvedValueOnce(makeStreamResponse([fullEvent]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      // Text was not valid JSON gap analysis — fallback returns summary = raw output slice
      expect(result.summary).toContain('Hello world');
    });

    it('should handle event split across two chunks at the double-newline boundary', async () => {
      // Split the `\n\n` separator across chunks
      const eventStr = sseEvent('Chunk boundary text');
      const splitAt = eventStr.indexOf('\n\n');
      const chunk1 = eventStr.slice(0, splitAt + 1);  // up to first \n
      const chunk2 = eventStr.slice(splitAt + 1);      // second \n onward

      mockFetch.mockResolvedValueOnce(makeStreamResponse([chunk1, chunk2]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.summary).toContain('Chunk boundary text');
    });

    it('should handle event split mid-JSON data line', async () => {
      const eventStr = sseEvent('Partial JSON text');
      const midpoint = Math.floor(eventStr.length / 2);
      const chunk1 = eventStr.slice(0, midpoint);
      const chunk2 = eventStr.slice(midpoint);

      mockFetch.mockResolvedValueOnce(makeStreamResponse([chunk1, chunk2]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.summary).toContain('Partial JSON text');
    });

    it('should accumulate text from multiple SSE events', async () => {
      const chunks = [
        sseEvent('Part one. '),
        sseEvent('Part two. '),
        sseEvent('Part three.')
      ];

      mockFetch.mockResolvedValueOnce(makeStreamResponse(chunks));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.summary).toContain('Part one.');
      expect(result.summary).toContain('Part two.');
      expect(result.summary).toContain('Part three.');
    });

    it('should ignore [DONE] SSE sentinel', async () => {
      const events = sseEvent('Final text') + 'data: [DONE]\n\n';
      mockFetch.mockResolvedValueOnce(makeStreamResponse([events]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.summary).toContain('Final text');
      expect(result.summary).not.toContain('[DONE]');
    });

    it('should handle content blocks at top-level (alternate SSE format)', async () => {
      const chunk = sseContentEvent('Top-level content');
      mockFetch.mockResolvedValueOnce(makeStreamResponse([chunk]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.summary).toContain('Top-level content');
    });
  });

  // ── Zod validation ─────────────────────────────────────────────────────────

  describe('Zod schema validation on gap analysis response', () => {
    it('should parse valid JSON gap analysis and return structured result', async () => {
      const validGapAnalysis = {
        gaps: [
          {
            id: 'G-001',
            type: 'missing_error_handling',
            severity: 'high',
            description: 'Missing try/catch in adapter',
            location: 'src/adapters/Foo.ts',
            suggestedFix: 'Wrap with try/catch'
          }
        ],
        drifts: [],
        recommendations: [
          { priority: 1, action: 'Add error handling', impact: 'High', effort: 'low', category: 'cleancode' }
        ],
        summary: 'One gap found'
      };

      const sseChunk = sseEvent(JSON.stringify(validGapAnalysis));
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseChunk]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.gaps).toHaveLength(1);
      expect(result.gaps[0].id).toBe('G-001');
      expect(result.gaps[0].severity).toBe('high');
      expect(result.recommendations).toHaveLength(1);
      expect(result.summary).toBe('One gap found');
    });

    it('should reject invalid gap analysis JSON and return empty fallback', async () => {
      const invalidJson = JSON.stringify({
        // "gaps" is missing — Zod default([]) should still work
        // but let's provide completely wrong shape
        totally: 'wrong',
        structure: 42
      });

      const sseChunk = sseEvent(invalidJson);
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseChunk]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      // Zod .default([]) for gaps/drifts/recommendations means empty arrays
      // The schema is permissive for missing arrays, but returns structured result
      expect(result.gaps).toEqual([]);
      expect(result.drifts).toEqual([]);
    });

    it('should return empty fallback when stream response is not ok', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        body: null
      } as unknown as Response);

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.gaps).toEqual([]);
      expect(result.drifts).toEqual([]);
      expect(result.recommendations).toEqual([]);
      expect(result.summary).toBe('LLM analysis unavailable');
    });

    it('should return empty fallback when fetchWithCsrf rejects', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network timeout'));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.gaps).toEqual([]);
      expect(result.summary).toBe('LLM analysis unavailable');
    });

    it('should auto-generate gap IDs when id field is missing', async () => {
      // Zod schema requires id: z.string() — a gap without id fails validation.
      // The parseGapAnalysis fallback path returns empty gaps[].
      // Auto-generated IDs only apply in the map() after a successful safeParse.
      // To get G-001 auto-id, supply explicit empty-string id which passes Zod then
      // gets replaced in the map: `g.id || 'G-001'`.
      const gapEmptyId = {
        gaps: [
          { id: '', type: 'missing_tests', severity: 'medium', description: 'No unit tests' }
        ],
        drifts: [],
        recommendations: [],
        summary: 'Auto ID test'
      };

      const sseChunk = sseEvent(JSON.stringify(gapEmptyId));
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseChunk]));

      const result = await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['.claude/'] },
        findings: [],
        projectRoot: '.'
      });

      expect(result.gaps[0].id).toBe('G-001');
    });
  });

  // ── Path sanitization in analyzeGaps ──────────────────────────────────────

  describe('Path sanitization', () => {
    it('should strip unsafe paths before building prompt', async () => {
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseEvent('ok')]));

      await adapter.analyzeGaps({
        scope: { type: 'mais', paths: ['../etc/passwd', 'valid/path', '; rm -rf /'] },
        findings: [],
        projectRoot: '.'
      });

      // fetchWithCsrf was called — inspect the request body
      const callBody = JSON.parse(mockFetch.mock.calls[0][1].body as string);
      const promptArg: string = callBody.args[1] as string; // -p <prompt>

      expect(promptArg).toContain('valid/path');
      expect(promptArg).not.toContain('../etc/passwd');
      expect(promptArg).not.toContain('; rm -rf /');
    });
  });

  // ── generateRemediation ────────────────────────────────────────────────────

  describe('generateRemediation()', () => {
    it('should parse valid JSON array of recommendations', async () => {
      const recs = [
        { priority: 1, action: 'Add tests', impact: 'High coverage', effort: 'medium', category: 'quality' },
        { priority: 2, action: 'Fix linting', impact: 'Clean code', effort: 'low', category: 'cleancode' }
      ];
      const sseChunk = sseEvent(JSON.stringify(recs));
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseChunk]));

      const result = await adapter.generateRemediation({
        findings: [],
        gaps: { gaps: [], drifts: [], recommendations: [], summary: '' }
      });

      expect(result).toHaveLength(2);
      expect(result[0].priority).toBe(1);
      expect(result[0].action).toBe('Add tests');
    });

    it('should return empty array on parse failure', async () => {
      mockFetch.mockResolvedValueOnce(makeStreamResponse([sseEvent('not json')]));

      const result = await adapter.generateRemediation({
        findings: [],
        gaps: { gaps: [], drifts: [], recommendations: [], summary: '' }
      });

      expect(result).toEqual([]);
    });

    it('should return empty array on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const result = await adapter.generateRemediation({
        findings: [],
        gaps: { gaps: [], drifts: [], recommendations: [], summary: '' }
      });

      expect(result).toEqual([]);
    });
  });
});
