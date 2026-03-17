import { fetchWithCsrf } from '../../../../services/CsrfService';

export interface PipelineStep {
  id: string;
  name: string;
  command: string;
}

export interface PipelineTemplate {
  id: string;
  name: string;
  description: string;
  steps: PipelineStep[];
}

export type StepStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled';

export interface StepResult {
  stepId: string;
  status: StepStatus;
  output: string;
  duration: number;
}

export const PIPELINE_TEMPLATES: PipelineTemplate[] = [
  {
    id: 'full-dev',
    name: 'Full Dev',
    description: 'Lint, type-check, test, and build',
    steps: [
      { id: 'lint', name: 'Lint', command: 'npm run check' },
      { id: 'test', name: 'Test', command: 'npx vitest run' },
      { id: 'build', name: 'Build', command: 'npm run build' },
    ],
  },
  {
    id: 'qa-sweep',
    name: 'QA Sweep',
    description: 'Full test suite with coverage',
    steps: [
      { id: 'unit', name: 'Unit Tests', command: 'npx vitest run' },
      { id: 'coverage', name: 'Coverage', command: 'npx vitest run --coverage' },
      { id: 'e2e', name: 'E2E Tests', command: 'npx playwright test' },
    ],
  },
  {
    id: 'security-audit',
    name: 'Security Audit',
    description: 'Dependency audit and security checks',
    steps: [
      { id: 'audit', name: 'NPM Audit', command: 'npm audit --production' },
      { id: 'check', name: 'Type Check', command: 'npm run check' },
      { id: 'build-verify', name: 'Build Verify', command: 'npm run build' },
    ],
  },
];

function parseSseChunk(text: string): string {
  let output = '';
  const lines = text.split('\n');
  for (const line of lines) {
    if (!line.startsWith('data: ')) continue;
    const raw = line.slice(6);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed.type === 'stdout' || parsed.type === 'stderr') {
        output += (parsed.data as string) ?? '';
      }
    } catch {
      // Non-JSON data line — append as plain text
      output += raw + '\n';
    }
  }
  return output;
}

export async function executePipelineStep(
  step: PipelineStep,
  signal?: AbortSignal,
): Promise<StepResult> {
  const startTime = Date.now();

  try {
    const res = await fetchWithCsrf('/api/shell/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: step.command }),
      signal,
    });

    if (!res.ok) {
      return {
        stepId: step.id,
        status: 'failed',
        output: `HTTP ${res.status}: ${res.statusText}`,
        duration: Date.now() - startTime,
      };
    }

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    let output = '';

    if (reader) {
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        done = chunk.done;
        if (chunk.value) {
          const text = decoder.decode(chunk.value, { stream: true });
          output += parseSseChunk(text);
        }
      }
    }

    return {
      stepId: step.id,
      status: 'done',
      output,
      duration: Date.now() - startTime,
    };
  } catch (e: unknown) {
    if (signal?.aborted || (e instanceof Error && e.name === 'AbortError')) {
      return {
        stepId: step.id,
        status: 'cancelled',
        output: 'Cancelled',
        duration: Date.now() - startTime,
      };
    }
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return {
      stepId: step.id,
      status: 'failed',
      output: msg,
      duration: Date.now() - startTime,
    };
  }
}
