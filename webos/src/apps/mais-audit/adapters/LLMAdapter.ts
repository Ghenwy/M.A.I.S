/**
 * MAIS Audit - LLM Adapter
 *
 * Adapter that invokes Claude CLI via SSE streaming.
 * Uses the same pattern as MaiStack's ClaudeCLIAdapter.
 */

import type { LLMPort } from '../domain/ports';
import type { GapAnalysis, Finding, Gap, Drift, Recommendation } from '../domain/types';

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
export class LLMAdapter implements LLMPort {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = '', timeout: number = 60000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  /**
   * Analyze gaps using Claude
   * Uses: POST /api/shell/stream with claude CLI
   */
  async analyzeGaps(request: GapAnalysisRequest): Promise<GapAnalysis> {
    const prompt = this.buildGapAnalysisPrompt(request);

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
   * Execute Claude CLI via SSE stream
   */
  private async executeClaude(prompt: string, cwd: string): Promise<string> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/shell/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args: [
            '-p', prompt,
            '--dangerously-skip-permissions',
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

      // Parse SSE stream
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
        fullOutput += this.parseSSEChunk(chunk);
      }

      return fullOutput;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Parse SSE chunk and extract content
   */
  private parseSSEChunk(chunk: string): string {
    let content = '';
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === 'assistant' && data.content) {
            for (const block of data.content) {
              if (block.type === 'text') {
                content += block.text;
              }
            }
          }
        } catch {
          // Not JSON, might be raw text output
          if (line.startsWith('data: ')) {
            content += line.slice(6);
          }
        }
      } else if (line.startsWith('event: ') || line === '') {
        // Skip event markers and empty lines
        continue;
      } else if (!line.startsWith(':')) {
        // Raw output line (not a comment)
        content += line + '\n';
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
   * Parse gap analysis response
   */
  private parseGapAnalysis(output: string): GapAnalysis {
    try {
      // Try to extract JSON from the output
      const jsonMatch = output.match(/\{[\s\S]*"gaps"[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          gaps: (parsed.gaps ?? []).map((g: Partial<Gap>, i: number) => ({
            id: g.id || `G-${String(i + 1).padStart(3, '0')}`,
            type: g.type || 'missing_error_handling',
            severity: g.severity || 'medium',
            description: g.description || '',
            location: g.location,
            impact: g.impact || '',
            suggestedFix: g.suggestedFix
          })),
          drifts: (parsed.drifts ?? []).map((d: Partial<Drift>, i: number) => ({
            id: d.id || `D-${String(i + 1).padStart(3, '0')}`,
            type: d.type || 'config_drift',
            expected: d.expected || '',
            actual: d.actual || '',
            description: d.description || '',
            severity: d.severity || 'medium'
          })),
          recommendations: (parsed.recommendations ?? []).map((r: Partial<Recommendation>, i: number) => ({
            priority: r.priority ?? i + 1,
            action: r.action || '',
            impact: r.impact || '',
            effort: r.effort || 'medium',
            category: r.category || 'quality'
          })),
          summary: parsed.summary || 'Analysis completed'
        };
      }
    } catch (error) {
      console.error('Failed to parse gap analysis JSON:', error);
    }

    // Fallback: return empty analysis
    return {
      gaps: [],
      drifts: [],
      recommendations: [],
      summary: output.slice(0, 500) // Return partial output as summary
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
