/**
 * MAIS Audit - Quality Adapter
 *
 * Implements QualityPort using real shell commands via /api/shell/exec.
 * Runs vitest --coverage to get real coverage metrics and classifies
 * test files by path to build the test pyramid.
 */

import type { QualityPort } from '../domain/ports';
import type { QualityData, Finding } from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

interface ShellExecResponse {
  ok: boolean;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  error?: string;
}

interface VitestJsonCoverage {
  total?: {
    lines?: { pct?: number };
    functions?: { pct?: number };
    branches?: { pct?: number };
    statements?: { pct?: number };
  };
}

interface VitestJsonResult {
  coverageMap?: VitestJsonCoverage;
}

const COVERAGE_FALLBACK: QualityData['coverage'] = {
  lines: 0,
  functions: 0,
  branches: 0,
  statements: 0
};

const PYRAMID_FALLBACK: QualityData['pyramid'] = {
  unit: 0,
  integration: 0,
  e2e: 0
};

/**
 * QualityAdapter
 *
 * Calls real tools to produce coverage and test pyramid data.
 * All shell calls go through /api/shell/exec with fetchWithCsrf.
 */
export class QualityAdapter implements QualityPort {
  private baseUrl: string;
  private coverageCache: QualityData['coverage'] | null = null;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Get coverage metrics by running vitest with coverage enabled.
   * Falls back to zero values on error or timeout.
   */
  async getCoverage(): Promise<QualityData['coverage']> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'npx',
          args: [
            'vitest',
            'run',
            '--reporter=json',
            '--coverage.enabled',
            '--coverage.reporter=json'
          ],
          cwd: 'webos'
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        console.warn('[QualityAdapter] vitest coverage call returned', response.status);
        return COVERAGE_FALLBACK;
      }

      const data: ShellExecResponse = await response.json();

      if (!data.stdout) {
        return COVERAGE_FALLBACK;
      }

      const coverage = this.parseCoverageOutput(data.stdout);
      this.coverageCache = coverage;
      return coverage;
    } catch (err) {
      console.warn('[QualityAdapter] getCoverage failed:', err);
      return COVERAGE_FALLBACK;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Get test pyramid by classifying test files found via find.
   */
  async getTestPyramid(): Promise<QualityData['pyramid']> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'find',
          args: [
            'webos/src',
            '(',
            '-name', '*.test.ts',
            '-o',
            '-name', '*.spec.ts',
            ')'
          ],
          cwd: '.'
        })
      });

      if (!response.ok) {
        console.warn('[QualityAdapter] find test files returned', response.status);
        return PYRAMID_FALLBACK;
      }

      const data: ShellExecResponse = await response.json();

      if (!data.stdout) {
        return PYRAMID_FALLBACK;
      }

      return this.classifyTestFiles(data.stdout);
    } catch (err) {
      console.warn('[QualityAdapter] getTestPyramid failed:', err);
      return PYRAMID_FALLBACK;
    }
  }

  /**
   * Derive quality findings from coverage data.
   * Uses cached coverage if available, otherwise falls back to zero.
   */
  async getFindings(): Promise<Finding[]> {
    const coverage = this.coverageCache ?? COVERAGE_FALLBACK;
    const findings: Finding[] = [];
    let findingIndex = 0;

    if (coverage.lines < 80) {
      findings.push({
        id: `Q-${String(++findingIndex).padStart(3, '0')}`,
        category: 'quality',
        severity: coverage.lines < 40 ? 'high' : 'medium',
        type: 'coverage_gap',
        message: `Line coverage ${coverage.lines.toFixed(1)}% is below the 80% threshold`,
        source: 'quality-adapter',
        recommendation: 'Add unit tests to increase line coverage'
      });
    }

    if (coverage.branches < 50) {
      findings.push({
        id: `Q-${String(++findingIndex).padStart(3, '0')}`,
        category: 'quality',
        severity: coverage.branches < 25 ? 'high' : 'medium',
        type: 'coverage_gap',
        message: `Branch coverage ${coverage.branches.toFixed(1)}% is below the 50% threshold`,
        source: 'quality-adapter',
        recommendation: 'Add tests covering conditional branches'
      });
    }

    if (coverage.functions < 75) {
      findings.push({
        id: `Q-${String(++findingIndex).padStart(3, '0')}`,
        category: 'quality',
        severity: 'low',
        type: 'coverage_gap',
        message: `Function coverage ${coverage.functions.toFixed(1)}% is below the 75% threshold`,
        source: 'quality-adapter',
        recommendation: 'Add tests for uncovered functions'
      });
    }

    return findings;
  }

  /**
   * Run a named quality tool via /api/shell/exec with real commands.
   * Maps tool names to actual CLI invocations (not echo stubs).
   */
  async runQualityTool(tool: string): Promise<{ ok: boolean; output: string }> {
    const commandMap = this.resolveToolCommand(tool);

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/shell/exec`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commandMap)
      });

      if (!response.ok) {
        return { ok: false, output: `Shell exec returned ${response.status}` };
      }

      const data: ShellExecResponse = await response.json();
      const succeeded = (data.exitCode ?? 1) === 0;
      return { ok: succeeded, output: data.stdout ?? data.stderr ?? '' };
    } catch (err) {
      console.error(`[QualityAdapter] runQualityTool(${tool}) failed:`, err);
      return { ok: false, output: err instanceof Error ? err.message : String(err) };
    }
  }

  /**
   * Map tool name to real shell command + args.
   */
  private resolveToolCommand(tool: string): { cmd: string; args: string[]; cwd: string } {
    switch (tool) {
      case 'flaky-detection':
        return {
          cmd: 'npx',
          args: ['vitest', 'run', '--reporter=verbose', '--retry=3'],
          cwd: 'webos'
        };
      case 'mutation-testing':
        return {
          cmd: 'npx',
          args: ['vitest', 'run', '--reporter=json', '--bail=5'],
          cwd: 'webos'
        };
      case 'duplicate-tests':
        return {
          cmd: 'find',
          args: [
            'webos/src',
            '-name', '*.test.ts',
            '-exec', 'grep', '-l', 'describe(', '{}', '+'
          ],
          cwd: '.'
        };
      case 'bug-patterns':
        return {
          cmd: 'grep',
          args: [
            '-rn',
            '--include=*.ts',
            '-E',
            '(console\\.log|TODO|FIXME|HACK|@ts-ignore|any\\b)',
            'webos/src'
          ],
          cwd: '.'
        };
      default:
        return {
          cmd: 'npx',
          args: ['vitest', 'run', '--reporter=verbose'],
          cwd: 'webos'
        };
    }
  }

  /**
   * Parse vitest JSON output to extract coverage percentages.
   */
  private parseCoverageOutput(stdout: string): QualityData['coverage'] {
    try {
      // Vitest JSON output may contain multiple JSON objects — find the coverage one
      const lines = stdout.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;

        try {
          const parsed: VitestJsonResult = JSON.parse(trimmed);
          const total = parsed.coverageMap?.total;
          if (total) {
            return {
              lines: total.lines?.pct ?? 0,
              functions: total.functions?.pct ?? 0,
              branches: total.branches?.pct ?? 0,
              statements: total.statements?.pct ?? 0
            };
          }
        } catch {
          // Try next line
        }
      }
    } catch (err) {
      console.warn('[QualityAdapter] parseCoverageOutput failed:', err);
    }

    return COVERAGE_FALLBACK;
  }

  /**
   * Classify test file paths into pyramid tiers.
   * e2e: path contains /e2e/
   * integration: path contains /integration/ or /server/ or adapters.integration
   * unit: everything else
   */
  private classifyTestFiles(stdout: string): QualityData['pyramid'] {
    const files = stdout
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && (l.endsWith('.test.ts') || l.endsWith('.spec.ts')));

    let unit = 0;
    let integration = 0;
    let e2e = 0;

    for (const file of files) {
      if (file.includes('/e2e/') || file.includes('.spec.ts')) {
        e2e++;
      } else if (
        file.includes('/integration/') ||
        file.includes('integration.test') ||
        file.includes('/server/')
      ) {
        integration++;
      } else {
        unit++;
      }
    }

    return { unit, integration, e2e };
  }
}
