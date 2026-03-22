// Pure domain logic for agent dispatch status tracking
// No Svelte imports - pure TypeScript utilities

import type { ToolStatus, ToolUse } from '../chat/Message';
import type { UITone, AgentState, DispatchSummary } from './types';

/**
 * Map tool status to UI tone
 */
export function statusTone(status: ToolStatus): UITone {
  if (status === 'done') return 'done';
  if (status === 'error' || status === 'cancelled') return 'error';
  return 'running';
}

/**
 * Format elapsed time as human-readable string
 * @param startedAt - Start timestamp in ms
 * @param finishedAt - End timestamp in ms (optional)
 * @param now - Current timestamp in ms (for running items)
 */
export function formatElapsed(
  startedAt: number | undefined,
  finishedAt: number | undefined,
  now: number
): string {
  if (!startedAt) return '';
  const end = finishedAt ?? now;
  const sec = Math.max(0, Math.floor((end - startedAt) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem < 10 ? '0' : ''}${rem}s`;
}

/**
 * Calculate progress width percentage for an agent
 * @param tool - Tool use item
 * @param dispatchStartedAt - Dispatch start timestamp
 * @param now - Current timestamp in ms
 */
export function calculateProgressWidth(
  tool: ToolUse,
  dispatchStartedAt: number | undefined,
  now: number
): number {
  const status = tool.status ?? 'running';
  if (status === 'done' || status === 'error' || status === 'cancelled') {
    return 100;
  }

  const startedAt = tool.startedAt ?? dispatchStartedAt;
  if (!startedAt) return 0;

  const elapsed = Math.max(0, now - startedAt);
  return Math.min(94, elapsed / 3191);
}

/**
 * Extract agent display name
 */
export function getAgentName(tool: ToolUse): string {
  return tool.displayName ?? tool.rawName ?? tool.name ?? 'agent';
}

/**
 * Extract agent summary
 */
export function getAgentSummary(tool: ToolUse): string {
  return tool.summary ?? '';
}

/**
 * Build dispatch summary for header
 */
export function buildDispatchSummary(
  blockStatus: ToolStatus,
  agentCount: number,
  doneCount: number,
  hasRunningTools: boolean,
  startedAt: number | undefined,
  completedAt: number | undefined,
  now: number
): DispatchSummary {
  const tone = statusTone(blockStatus);
  let kicker = '';
  let title = '';

  if (agentCount > 0) {
    if (blockStatus === 'running') {
      kicker = 'Agent dispatch';
      title = `${doneCount}/${agentCount} — ejecutando`;
    } else if (blockStatus === 'done') {
      kicker = 'Dispatch resolved';
      title = `${agentCount} ${agentCount === 1 ? 'agente completado' : 'agentes completados'}`;
    } else {
      kicker = 'Dispatch closed';
      title = `${agentCount} ${agentCount === 1 ? 'agente finalizado' : 'agentes finalizados'}`;
    }
  } else {
    if (hasRunningTools) {
      kicker = 'Tools';
      title = 'Tools en ejecucion';
    } else {
      kicker = 'Tools';
      title = 'Tools completados';
    }
  }

  return {
    kicker,
    title,
    duration: formatElapsed(startedAt, completedAt, now),
    tone
  };
}

/**
 * Build agent state for a single agent card
 */
export function buildAgentState(
  tool: ToolUse,
  dispatchStartedAt: number | undefined,
  now: number
): AgentState {
  const status = tool.status ?? 'running';
  return {
    tool,
    tone: statusTone(status),
    name: getAgentName(tool),
    summary: getAgentSummary(tool),
    elapsed: formatElapsed(tool.startedAt, tool.completedAt, now),
    progressWidth: calculateProgressWidth(tool, dispatchStartedAt, now)
  };
}
