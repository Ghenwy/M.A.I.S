import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  PIPELINE_TEMPLATES,
  executePipelineStep,
  type PipelineStep,
} from '../PipelineEngine';

vi.mock('../../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

import { fetchWithCsrf } from '../../../../../services/CsrfService';

const mockFetch = vi.mocked(fetchWithCsrf);

function makeStep(overrides: Partial<PipelineStep> = {}): PipelineStep {
  return {
    id: 'lint',
    name: 'Lint',
    command: 'npm run check',
    ...overrides,
  };
}

function makeSseResponse(lines: string[]): Response {
  const body = lines.join('\n') + '\n';
  const encoder = new TextEncoder();
  const encoded = encoder.encode(body);
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoded);
      controller.close();
    },
  });
  return { ok: true, body: stream } as unknown as Response;
}

describe('PIPELINE_TEMPLATES', () => {
  it('has exactly 3 templates', () => {
    expect(PIPELINE_TEMPLATES).toHaveLength(3);
  });

  it('contains Full Dev, QA Sweep, and Security Audit templates', () => {
    const names = PIPELINE_TEMPLATES.map((t) => t.name);
    expect(names).toContain('Full Dev');
    expect(names).toContain('QA Sweep');
    expect(names).toContain('Security Audit');
  });

  it('each template has id, name, description, and steps array', () => {
    for (const template of PIPELINE_TEMPLATES) {
      expect(typeof template.id).toBe('string');
      expect(template.id.length).toBeGreaterThan(0);
      expect(typeof template.name).toBe('string');
      expect(typeof template.description).toBe('string');
      expect(Array.isArray(template.steps)).toBe(true);
      expect(template.steps.length).toBeGreaterThan(0);
    }
  });

  it('each step has id, name, and command string', () => {
    for (const template of PIPELINE_TEMPLATES) {
      for (const step of template.steps) {
        expect(typeof step.id).toBe('string');
        expect(step.id.length).toBeGreaterThan(0);
        expect(typeof step.name).toBe('string');
        expect(typeof step.command).toBe('string');
        expect(step.command.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('executePipelineStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls fetchWithCsrf with /api/shell/stream and correct body', async () => {
    const step = makeStep();
    mockFetch.mockResolvedValueOnce(makeSseResponse([]));

    await executePipelineStep(step);

    expect(mockFetch).toHaveBeenCalledWith('/api/shell/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: step.command }),
      signal: undefined,
    });
  });

  it('returns output string on success by parsing SSE text events', async () => {
    const step = makeStep();
    const sseLines = [
      'data: ' + JSON.stringify({ type: 'stdout', data: 'Hello ' }),
      'data: ' + JSON.stringify({ type: 'stdout', data: 'World' }),
    ];
    mockFetch.mockResolvedValueOnce(makeSseResponse(sseLines));

    const result = await executePipelineStep(step);

    expect(result.status).toBe('done');
    expect(result.output).toContain('Hello ');
    expect(result.output).toContain('World');
  });

  it('returns failed status on non-ok HTTP response', async () => {
    const step = makeStep();
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Internal Server Error', body: null } as unknown as Response);

    const result = await executePipelineStep(step);

    expect(result.status).toBe('failed');
    expect(result.output).toContain('500');
    expect(result.stepId).toBe(step.id);
  });

  it('returns failed status on fetch exception', async () => {
    const step = makeStep();
    mockFetch.mockRejectedValueOnce(new Error('Network failure'));

    const result = await executePipelineStep(step);

    expect(result.status).toBe('failed');
    expect(result.output).toBe('Network failure');
  });

  it('returns cancelled status when AbortSignal is already aborted', async () => {
    const step = makeStep();
    const controller = new AbortController();
    controller.abort();

    const abortError = Object.assign(new Error('AbortError'), { name: 'AbortError' });
    mockFetch.mockRejectedValueOnce(abortError);

    const result = await executePipelineStep(step, controller.signal);

    expect(result.status).toBe('cancelled');
    expect(result.output).toBe('Cancelled');
  });

  it('passes AbortController signal to fetchWithCsrf', async () => {
    const step = makeStep();
    const controller = new AbortController();
    mockFetch.mockResolvedValueOnce(makeSseResponse([]));

    await executePipelineStep(step, controller.signal);

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/shell/stream',
      expect.objectContaining({ signal: controller.signal }),
    );
  });

  it('includes stepId and duration in result', async () => {
    const step = makeStep({ id: 'my-step' });
    mockFetch.mockResolvedValueOnce(makeSseResponse([]));

    const result = await executePipelineStep(step);

    expect(result.stepId).toBe('my-step');
    expect(typeof result.duration).toBe('number');
    expect(result.duration).toBeGreaterThanOrEqual(0);
  });
});
