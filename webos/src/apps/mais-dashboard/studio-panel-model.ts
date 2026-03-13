import type {
  AgentStudioSummaryPayload,
  StudioWorkspaceSummary,
} from '../../server/capabilities/agent-studio/types';

export type { AgentStudioSummaryPayload } from '../../server/capabilities/agent-studio/types';

interface MetricItem {
  label: string;
  value: string;
}

interface OverviewCardModel {
  id: 'v1' | 'v2';
  label: string;
  statusLabel: string;
  metrics: MetricItem[];
  warnings: string[];
}

interface DeltaChipModel {
  label: string;
  value: string;
}

interface IterationRowModel {
  iteration: string;
  version: string;
  passRate: string;
  timestamp: string;
  origin: string;
  confidence: string;
}

interface IterationPanelModel {
  id: 'v1' | 'v2';
  label: string;
  statusLabel: string;
  rows: IterationRowModel[];
  warnings: string[];
}

interface SignalPanelModel {
  id: 'v1' | 'v2';
  label: string;
  statusLabel: string;
  items: MetricItem[];
  warnings: string[];
}

export interface StudioPanelModel {
  generatedAt: string;
  overviewCards: OverviewCardModel[];
  deltaChips: DeltaChipModel[];
  iterationPanels: IterationPanelModel[];
  signalPanels: SignalPanelModel[];
}

function formatStatus(status: StudioWorkspaceSummary['status']): string {
  if (status === 'ready') return 'Ready';
  if (status === 'missing') return 'Missing';
  return 'Error';
}

function formatPercent(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return `${(value * 100).toFixed(1)}%`;
}

function formatDeltaPercent(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  const sign = value > 0 ? '+' : '';
  return `${sign}${(value * 100).toFixed(1)} pts`;
}

function formatDeltaInt(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return `${value > 0 ? '+' : ''}${value}`;
}

function formatNumber(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

function formatFixed(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return value.toFixed(1);
}

function formatTimestamp(value: string | null): string {
  if (!value) return 'N/A';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (match) return `${match[1]} ${match[2]} UTC`;
  return value;
}

function formatConfidence(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'N/A';
  return String(Math.round(value));
}

function formatConfidenceSignal(value: number | null): string {
  if (value == null || Number.isNaN(value)) return 'Not available';
  return String(Math.round(value));
}

function formatImportedNative(workspace: StudioWorkspaceSummary): string {
  if (!workspace.originStats) return 'N/A';
  return `${workspace.originStats.imported} / ${workspace.originStats.native}`;
}

function formatNativeCoverage(workspace: StudioWorkspaceSummary): string {
  if (!workspace.originStats) return 'Not available';
  const total = workspace.originStats.imported + workspace.originStats.native;
  if (total === 0) return '0.0%';
  return `${((workspace.originStats.native / total) * 100).toFixed(1)}%`;
}

function buildOverviewCard(workspace: StudioWorkspaceSummary): OverviewCardModel {
  return {
    id: workspace.id,
    label: workspace.label,
    statusLabel: formatStatus(workspace.status),
    metrics: [
      { label: 'Version', value: workspace.version ?? 'N/A' },
      { label: 'Iterations', value: formatNumber(workspace.totalIterations) },
      { label: 'Evals', value: formatNumber(workspace.totalEvals) },
      { label: 'Global Pass Rate', value: formatPercent(workspace.globalPassRate) },
      { label: 'Last Cut', value: formatTimestamp(workspace.latestTimestamp) },
      { label: 'Mean Time (s)', value: formatFixed(workspace.latestRunSummary.timeMeanSeconds) },
      { label: 'Mean Tokens', value: formatNumber(workspace.latestRunSummary.tokensMean) },
      { label: 'Confidence', value: workspace.id === 'v1' ? 'N/A' : formatConfidence(workspace.meanConfidence) },
      { label: 'Imported / Native', value: formatImportedNative(workspace) },
    ],
    warnings: workspace.warnings,
  };
}

function buildIterationPanel(workspace: StudioWorkspaceSummary): IterationPanelModel {
  return {
    id: workspace.id,
    label: workspace.label,
    statusLabel: formatStatus(workspace.status),
    rows: workspace.iterationSeries.map((row) => ({
      iteration: String(row.iteration),
      version: row.version ?? 'N/A',
      passRate: formatPercent(row.passRate),
      timestamp: formatTimestamp(row.timestamp),
      origin: row.origin ?? 'N/A',
      confidence: formatConfidence(row.confidence),
    })),
    warnings: workspace.warnings,
  };
}

function buildSignalPanel(workspace: StudioWorkspaceSummary): SignalPanelModel {
  return {
    id: workspace.id,
    label: workspace.label,
    statusLabel: formatStatus(workspace.status),
    items: [
      { label: 'Status', value: formatStatus(workspace.status) },
      { label: 'Workspace Path', value: workspace.workspacePath },
      { label: 'Mean Confidence', value: formatConfidenceSignal(workspace.meanConfidence) },
      { label: 'Imported Iterations', value: workspace.originStats ? String(workspace.originStats.imported) : 'Not available' },
      { label: 'Native Iterations', value: workspace.originStats ? String(workspace.originStats.native) : 'Not available' },
      { label: 'Native Coverage', value: formatNativeCoverage(workspace) },
    ],
    warnings: workspace.warnings,
  };
}

export function buildStudioPanelModel(payload: AgentStudioSummaryPayload): StudioPanelModel {
  return {
    generatedAt: formatTimestamp(payload.generatedAt),
    overviewCards: [buildOverviewCard(payload.workspaces.v1), buildOverviewCard(payload.workspaces.v2)],
    deltaChips: [
      { label: 'Pass Rate Delta', value: formatDeltaPercent(payload.deltas.globalPassRate) },
      { label: 'Iterations Delta', value: formatDeltaInt(payload.deltas.totalIterations) },
      { label: 'Evals Delta', value: formatDeltaInt(payload.deltas.totalEvals) },
    ],
    iterationPanels: [buildIterationPanel(payload.workspaces.v1), buildIterationPanel(payload.workspaces.v2)],
    signalPanels: [buildSignalPanel(payload.workspaces.v1), buildSignalPanel(payload.workspaces.v2)],
  };
}
