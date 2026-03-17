import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount } from 'svelte';
import ProjectHealthPanel from '../ProjectHealthPanel.svelte';
import { clearHealthCache } from '../../domain/state/useProjectHealth';

describe('ProjectHealthPanel.svelte', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearHealthCache();
  });

  afterEach(() => {
    clearHealthCache();
  });

  it('renders loading skeleton initially', () => {
    const target = document.createElement('div');
    mount(ProjectHealthPanel, { target });

    const skeletons = target.querySelectorAll('.health-skeleton');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders score number and grade badge on successful load', async () => {
    const target = document.createElement('div');

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        score: 85,
        grade: 'A',
        dimensions: [{ name: 'Code Quality', score: 90, grade: 'A' }],
      }),
    });

    mount(ProjectHealthPanel, { target });

    // Wait for async effect to complete
    await new Promise(resolve => setTimeout(resolve, 100));

    const scoreText = target.textContent;
    expect(scoreText).toContain('85');
    expect(scoreText).toContain('A');
  });

  it('renders error state with retry button on fetch failure', async () => {
    const target = document.createElement('div');

    global.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error'));

    mount(ProjectHealthPanel, { target });

    await new Promise(resolve => setTimeout(resolve, 100));

    const errorText = target.textContent;
    expect(errorText).toContain('Network error');

    const retryBtn = target.querySelector('.health-retry-btn');
    expect(retryBtn).toBeTruthy();
  });

  it('renders dimension bars with names', async () => {
    const target = document.createElement('div');

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        score: 85,
        grade: 'A',
        dimensions: [
          { name: 'Code Quality', score: 90, grade: 'A' },
          { name: 'Test Coverage', score: 75, grade: 'B' },
        ],
      }),
    });

    mount(ProjectHealthPanel, { target });

    await new Promise(resolve => setTimeout(resolve, 100));

    const content = target.textContent;
    expect(content).toContain('Code Quality');
    expect(content).toContain('Test Coverage');
  });

  it('renders dimension scores as text', async () => {
    const target = document.createElement('div');

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        score: 85,
        grade: 'A',
        dimensions: [{ name: 'Code Quality', score: 90, grade: 'A' }],
      }),
    });

    mount(ProjectHealthPanel, { target });

    await new Promise(resolve => setTimeout(resolve, 100));

    expect(target.textContent).toContain('90');
  });

  it('displays dimension fill width based on score percentage', async () => {
    const target = document.createElement('div');

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        score: 85,
        grade: 'A',
        dimensions: [{ name: 'Code Quality', score: 50, grade: 'C' }],
      }),
    });

    mount(ProjectHealthPanel, { target });

    await new Promise(resolve => setTimeout(resolve, 100));

    const fillDiv = target.querySelector('.health-dim-fill') as HTMLElement;
    expect(fillDiv).toBeTruthy();
    expect(fillDiv?.style.width).toBe('50%');
  });

  it('retries on retry button click', async () => {
    const target = document.createElement('div');

    global.fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          score: 85,
          grade: 'A',
          dimensions: [],
        }),
      });

    mount(ProjectHealthPanel, { target });

    await new Promise(resolve => setTimeout(resolve, 100));

    const retryBtn = target.querySelector('.health-retry-btn') as HTMLButtonElement;
    expect(retryBtn).toBeTruthy();

    retryBtn?.click();

    await new Promise(resolve => setTimeout(resolve, 100));

    expect(target.textContent).toContain('85');
  });
});
