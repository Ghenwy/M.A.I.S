// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushSync } from 'svelte';
import PipelinePanel from '../PipelinePanel.svelte';
import { PIPELINE_TEMPLATES } from '../../domain/pipeline/PipelineEngine';

vi.mock('../../../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

vi.mock('../../domain/pipeline/PipelineEngine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/pipeline/PipelineEngine')>();
  return {
    ...actual,
    executePipelineStep: vi.fn(),
  };
});

describe('PipelinePanel.svelte', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    vi.clearAllMocks();
  });

  afterEach(() => {
    container.remove();
  });

  it('renders a card for each template (3 templates)', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    const cards = container.querySelectorAll('.pipeline-template-card');
    expect(cards).toHaveLength(PIPELINE_TEMPLATES.length);
    expect(cards).toHaveLength(3);
  });

  it('shows template name and description on each card', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    for (const template of PIPELINE_TEMPLATES) {
      const text = container.textContent ?? '';
      expect(text).toContain(template.name);
      expect(text).toContain(template.description);
    }
  });

  it('shows step list when a template card is clicked', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    const firstCard = container.querySelector('.pipeline-template-card') as HTMLElement;
    firstCard.click();
    flushSync();

    const stepList = container.querySelector('.pipeline-step-list');
    expect(stepList).not.toBeNull();

    const firstTemplate = PIPELINE_TEMPLATES[0];
    const text = container.textContent ?? '';
    for (const step of firstTemplate.steps) {
      expect(text).toContain(step.name);
    }
  });

  it('shows run button when template is selected, not during execution', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    const firstCard = container.querySelector('.pipeline-template-card') as HTMLElement;
    firstCard.click();
    flushSync();

    const runBtn = container.querySelector('.pipeline-run-btn') as HTMLButtonElement;
    expect(runBtn).not.toBeNull();
    expect(runBtn.disabled).toBe(false);
  });

  it('does not show cancel button before execution starts', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    const firstCard = container.querySelector('.pipeline-template-card') as HTMLElement;
    firstCard.click();
    flushSync();

    const cancelBtn = container.querySelector('.pipeline-cancel-btn');
    expect(cancelBtn).toBeNull();
  });

  it('displays pending status indicator on steps before run', () => {
    mount(PipelinePanel, { target: container });
    flushSync();

    const firstCard = container.querySelector('.pipeline-template-card') as HTMLElement;
    firstCard.click();
    flushSync();

    const pendingIndicators = container.querySelectorAll('.step-status--pending');
    expect(pendingIndicators.length).toBeGreaterThan(0);
  });
});
