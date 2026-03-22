// Shared ToolMeta normalization utilities.
// Pure functions — no class, no framework deps, no I/O.
// Used by ChatEngine, CliStreamParser, and CliBackgroundWatcher.

import type { ToolKind } from '../chat/Message';
import { isSkill } from './SkillRegistry';

export interface ToolMeta {
  rawName: string;
  kind: ToolKind;
  displayName: string;
  summary: string | undefined;
  groupKey: string;
  startedAt: number;
}

export function normalizeToolMeta(
  rawName: string,
  input: unknown,
  toolId: string,
  observedAt: number,
): ToolMeta {
  const kind = inferToolKind(rawName, input);
  const displayName = deriveToolDisplayName(kind, rawName, input, toolId);
  const summary = deriveToolSummary(input);

  return {
    rawName,
    kind,
    displayName,
    summary,
    groupKey: normalizeGroupKey(rawName),
    startedAt: observedAt,
  };
}

export function inferToolKind(rawName: string, input: unknown): ToolKind {
  if (isSkill(rawName)) return 'skill';

  if (rawName === 'Agent' || rawName === 'Task' || rawName.startsWith('Task')) {
    return 'agent';
  }

  if (input && typeof input === 'object') {
    const record = input as Record<string, unknown>;
    if (
      typeof record['subagent_type'] === 'string' ||
      typeof record['subject'] === 'string'
    ) {
      return 'agent';
    }
  }

  return 'tool';
}

export function deriveToolDisplayName(
  kind: ToolKind,
  rawName: string,
  input: unknown,
  toolId: string,
): string {
  if (input && typeof input === 'object') {
    const record = input as Record<string, unknown>;
    const preferred =
      record['subagent_type'] ??
      record['name'] ??
      record['subject'];
    if (typeof preferred === 'string' && preferred.trim().length > 0) {
      return preferred;
    }
  }

  if (kind === 'agent') {
    return `agent:${toolId.slice(0, 8)}`;
  }

  return rawName;
}

export function deriveToolSummary(input: unknown): string | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const record = input as Record<string, unknown>;
  const raw = record['description'] ?? record['prompt'] ?? record['subject'];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return undefined;
  }
  return raw.length > 90 ? `${raw.slice(0, 87)}...` : raw;
}

export function normalizeGroupKey(rawName: string): string {
  return rawName.trim().toLowerCase().replace(/\s+/g, '-');
}
