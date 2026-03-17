/**
 * MAIS Audit - LLM Adapter
 *
 * Adapter that invokes Claude CLI via SSE streaming.
 * Uses the same pattern as MaiStack's ClaudeCLIAdapter.
 */

import type { LLMPort } from '../domain/ports';
import type { GapAnalysis, Finding, Gap, Drift, Recommendation } from '../domain/types';
import { GapAnalysisSchema } from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

interface GapAnalysisRequest {
  scope: { type: string; paths: string[] };
  findings: Finding[];
  projectRoot: string;
}

interface RemediationRequest {
  findings: Finding[];
  gaps: GapAnalysis;
}

/**
 * LLMAdapter
 *
 * Invokes Claude CLI via /api/shell/stream SSE endpoint.
 * Follows MaiStack pattern for LLM integration.
 */
const SAFE_PATH = /^[a-zA-Z0-9._\/-]+$/;

export class LLMAdapter implements LLMPort {
  private baseUrl: string;
  private timeout: number;
  private sseBuffer = '';

  constructor(baseUrl: string = '', timeout: number = 60000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  private sanitizePaths(paths: string[]): string[] {
    return paths.filter(p => SAFE_PATH.test(p) && !p.includes('..'));
  }

  /**
   * Analyze gaps using Claude
   * Uses: POST /api/shell/stream with claude CLI
   */
  async analyzeGaps(request: GapAnalysisRequest): Promise<GapAnalysis> {
    const sanitizedPaths = this.sanitizePaths(request.scope.paths);
    const safeRequest = { ...request, scope: { ...request.scope, paths: sanitizedPaths } };
    const prompt = this.buildGapAnalysisPrompt(safeRequest);

    try {
      const output = await this.executeClaude(prompt, request.projectRoot);
      return this.parseGapAnalysis(output);
    } catch (error) {
      console.error('LLMAdapter.analyzeGaps failed:', error);
      // Return empty analysis on failure
      return {
        gaps: [],
        drifts: [],
        recommendations: [],
        summary: 'LLM analysis unavailable'
      };
    }
  }

  /**
   * Generate remediation suggestions using Claude
   * Uses: POST /api/shell/stream with claude CLI
   */
  async generateRemediation(request: RemediationRequest): Promise<Recommendation[]> {
    const prompt = this.buildRemediationPrompt(request);

    try {
      const output = await this.executeClaude(prompt, process.cwd());
      return this.parseRemediation(output);
    } catch (error) {
      console.error('LLMAdapter.generateRemediation failed:', error);
      return [];
    }
  }

  /**
   * Execute Claude CLI via SSE stream.
   * Uses --print only (read-only analysis, no dangerously-skip-permissions).
   */
  private async executeClaude(prompt: string, cwd: string): Promise<string> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    // Reset SSE buffer for this execution
    this.sseBuffer = '';

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args: [
            '-p', prompt,
            '--output-format', 'stream-json',
            '--verbose', '--print'
          ],
          cwd
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Shell stream API failed: ${response.status}`);
      }

      // Parse SSE stream using buffered approach
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let fullOutput = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        fullOutput += this.parseSSEStream(chunk);
      }

      return fullOutput;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Buffered SSE stream parser.
   * Accumulates chunks and processes complete SSE events (split by double newline).
   * Handles chunk boundaries correctly — avoids JSON parse errors on partial data.
   */
  private parseSSEStream(rawChunk: string): string {
    this.sseBuffer += rawChunk;
    const events = this.sseBuffer.split('\n\n');
    // Keep the last (potentially incomplete) fragment in the buffer
    this.sseBuffer = events.pop() ?? '';

    let content = '';
    for (const event of events) {
      content += this.extractContentFromSSEEvent(event);
    }
    return content;
  }

  /**
   * Extract text content from a single SSE event block.
   */
  private extractContentFromSSEEvent(event: string): string {
    let content = '';
    const lines = event.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const raw = line.slice(6).trim();
        if (!raw || raw === '[DONE]') continue;

        try {
          const data = JSON.parse(raw) as {
            type?: string;
            content?: Array<{ type?: string; text?: string }>;
            message?: { content?: Array<{ type?: string; text?: string }> };
          };

          // Handle assistant event with message.content blocks
          const blocks = data.content ?? data.message?.content ?? [];
          for (const block of blocks) {
            if (block.type === 'text' && block.text) {
              content += block.text;
            }
          }
        } catch {
          // Non-JSON data line — use as raw text
          content += raw + '\n';
        }
      }
    }

    return content;
  }

  /**
   * Build gap analysis prompt
   */
  private buildGapAnalysisPrompt(request: GapAnalysisRequest): string {
    const findingsSummary = request.findings
      .slice(0, 20) // Limit to avoid token bloat
      .map(f => `- [${f.severity}] ${f.category}: ${f.message}`)
      .join('\n');

    return `Analyze this codebase for gaps, drifts, and missing quality practices.

SCOPE: ${request.scope.type}
PATHS: ${request.scope.paths.join(', ')}

CURRENT FINDINGS:
${findingsSummary || 'No findings yet'}

Identify:
1. GAPS - Missing features, tests, error handling, documentation
2. DRIFTS - Configuration drift, API drift, dependency drift
3. RECOMMENDATIONS - Prioritized actionable fixes

Output as JSON:
{
  "gaps": [{ "id": "G-001", "type": "missing_error_handling", "severity": "high", "description": "...", "location": "file.ts", "suggestedFix": "..." }],
  "drifts": [{ "id": "D-001", "type": "config_drift", "expected": "...", "actual": "...", "severity": "medium" }],
  "recommendations": [{ "priority": 1, "action": "...", "impact": "...", "effort": "low" }],
  "summary": "..."
}`;
  }

  /**
   * Build remediation prompt
   */
  private buildRemediationPrompt(request: RemediationRequest): string {
    const findingsSummary = request.findings
      .slice(0, 15)
      .map(f => `- [${f.severity}] ${f.message}`)
      .join('\n');

    const gapsSummary = request.gaps.gaps
      .slice(0, 10)
      .map(g => `- ${g.type}: ${g.description}`)
      .join('\n');

    return `Generate remediation suggestions for these audit findings.

FINDINGS:
${findingsSummary}

GAPS IDENTIFIED:
${gapsSummary}

Output as JSON array of prioritized recommendations:
[
  { "priority": 1, "action": "...", "impact": "...", "effort": "low", "category": "cleancode" }
]`;
  }

  /**
   * Parse gap analysis response with Zod validation.
   */
  private parseGapAnalysis(output: string): GapAnalysis {
    try {
      const jsonMatch = output.match(/\{[\s\S]*"gaps"[\s\S]*\}/);
      if (jsonMatch) {
        const rawObj = JSON.parse(jsonMatch[0]) as unknown;
        const parsed = GapAnalysisSchema.safeParse(rawObj);

        if (!parsed.success) {
          console.warn('[LLMAdapter] Invalid gap analysis JSON:', parsed.error.message);
          return { gaps: [], drifts: [], recommendations: [], summary: '' };
        }

        const data = parsed.data;
        return {
          gaps: data.gaps.map((g, i) => ({
            id: g.id || `G-${String(i + 1).padStart(3, '0')}`,
            type: g.type as Gap['type'] || 'missing_error_handling',
            severity: g.severity as Gap['severity'] || 'medium',
            description: g.description || '',
            location: g.location,
            impact: g.impact || '',
            suggestedFix: g.suggestedFix
          })),
          drifts: data.drifts.map((d, i) => ({
            id: d.id || `D-${String(i + 1).padStart(3, '0')}`,
            type: d.type as Drift['type'] || 'config_drift',
            expected: d.expected || '',
            actual: d.actual || '',
            description: d.description || '',
            severity: d.severity as Drift['severity'] || 'medium'
          })),
          recommendations: data.recommendations.map((r, i) => ({
            priority: r.priority ?? i + 1,
            action: r.action || '',
            impact: r.impact || '',
            effort: r.effort || 'medium',
            category: r.category as Recommendation['category'] || 'quality'
          })),
          summary: data.summary || 'Analysis completed'
        };
      }
    } catch (error) {
      console.error('Failed to parse gap analysis JSON:', error);
    }

    return {
      gaps: [],
      drifts: [],
      recommendations: [],
      summary: output.slice(0, 500)
    };
  }

  /**
   * Parse remediation response
   */
  private parseRemediation(output: string): Recommendation[] {
    try {
      // Try to extract JSON array from the output
      const jsonMatch = output.match(/\[[\s\S]*"priority"[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed)) {
          return parsed.map((r: Partial<Recommendation>, i: number) => ({
            priority: r.priority ?? i + 1,
            action: r.action || '',
            impact: r.impact || '',
            effort: r.effort || 'medium',
            category: r.category || 'quality'
          }));
        }
      }
    } catch (error) {
      console.error('Failed to parse remediation JSON:', error);
    }

    return [];
  }
}
