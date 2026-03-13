import { describe, expect, it } from 'vitest';
import { buildStudioPanelModel, type AgentStudioSummaryPayload } from '../studio-panel-model';

const PAYLOAD: AgentStudioSummaryPayload = {
  generatedAt: '2026-03-13T12:30:00Z',
  refreshIntervalMs: 90_000,
  workspaces: {
    v1: {
      id: 'v1',
      label: 'MAIS Agent Studio v1',
      status: 'ready',
      workspacePath: '/repo/.claude/skills/mais-agent-studio-workspace',
      skillName: 'mais-agent-studio',
      version: 'v1.2.2',
      totalIterations: 2,
      totalEvals: 6,
      globalPassRate: 0.91,
      latestIteration: 2,
      latestTimestamp: '2026-03-13T00:00:00Z',
      meanConfidence: null,
      originStats: null,
      latestRunSummary: {
        passRateMean: 0.91,
        timeMeanSeconds: 509.8,
        tokensMean: 87535,
      },
      iterationSeries: [
        {
          iteration: 2,
          timestamp: '2026-03-13T00:00:00Z',
          version: 'v1.2.2',
          passRate: 0.91,
          origin: 'v1-live',
          confidence: null,
        },
      ],
      topAgents: [],
      warnings: [],
    },
    v2: {
      id: 'v2',
      label: 'MAIS Agent Studio v2',
      status: 'ready',
      workspacePath: '/repo/.claude/skills/mais-agent-studio-workspacev2',
      skillName: 'mais-agent-studiov2',
      version: 'v2.0.0',
      totalIterations: 3,
      totalEvals: 9,
      globalPassRate: 0.94,
      latestIteration: 3,
      latestTimestamp: '2026-03-13T12:00:00Z',
      meanConfidence: 68,
      originStats: {
        imported: 2,
        native: 1,
      },
      latestRunSummary: {
        passRateMean: 0.94,
        timeMeanSeconds: 612.2,
        tokensMean: 99123,
      },
      iterationSeries: [
        {
          iteration: 2,
          timestamp: '2026-03-12T00:00:00Z',
          version: 'v1.2.2',
          passRate: 0.91,
          origin: 'v1-import',
          confidence: 65,
        },
        {
          iteration: 3,
          timestamp: '2026-03-13T12:00:00Z',
          version: 'v2.0.0',
          passRate: 0.94,
          origin: 'v2-native',
          confidence: 71,
        },
      ],
      topAgents: [],
      warnings: ['1 imported iteration still pending native replacement'],
    },
  },
  deltas: {
    globalPassRate: 0.03,
    totalIterations: 1,
    totalEvals: 3,
  },
  warnings: [],
};

describe('buildStudioPanelModel', () => {
  it('builds two overview cards and formatted delta chips', () => {
    const model = buildStudioPanelModel(PAYLOAD);

    expect(model.overviewCards).toHaveLength(2);
    expect(model.overviewCards[0].metrics.some((metric) => metric.label === 'Confidence' && metric.value === 'N/A')).toBe(true);
    expect(model.overviewCards[1].metrics.some((metric) => metric.label === 'Imported / Native' && metric.value === '2 / 1')).toBe(true);
    expect(model.deltaChips).toEqual([
      { label: 'Pass Rate Delta', value: '+3.0 pts' },
      { label: 'Iterations Delta', value: '+1' },
      { label: 'Evals Delta', value: '+3' },
    ]);
  });

  it('builds iteration rows with confidence N/A for v1 and numeric confidence for v2', () => {
    const model = buildStudioPanelModel(PAYLOAD);

    expect(model.iterationPanels).toHaveLength(2);
    expect(model.iterationPanels[0].rows[0].confidence).toBe('N/A');
    expect(model.iterationPanels[1].rows[1]).toMatchObject({
      iteration: '3',
      origin: 'v2-native',
      confidence: '71',
    });
  });

  it('builds signal cards with native coverage for v2 and not available for v1', () => {
    const model = buildStudioPanelModel(PAYLOAD);

    expect(model.signalPanels[0].items.some((item) => item.label === 'Mean Confidence' && item.value === 'Not available')).toBe(true);
    expect(model.signalPanels[1].items.some((item) => item.label === 'Native Coverage' && item.value === '33.3%')).toBe(true);
    expect(model.signalPanels[1].warnings).toContain('1 imported iteration still pending native replacement');
  });

  it('keeps missing and error workspaces renderable without collapsing the view', () => {
    const model = buildStudioPanelModel({
      ...PAYLOAD,
      workspaces: {
        ...PAYLOAD.workspaces,
        v2: {
          ...PAYLOAD.workspaces.v2,
          status: 'missing',
          warnings: ['workspace missing'],
        },
      },
      deltas: {
        globalPassRate: null,
        totalIterations: null,
        totalEvals: null,
      },
    });

    expect(model.overviewCards[1].statusLabel).toBe('Missing');
    expect(model.deltaChips[0].value).toBe('N/A');
    expect(model.signalPanels[1].warnings).toContain('workspace missing');
  });
});
