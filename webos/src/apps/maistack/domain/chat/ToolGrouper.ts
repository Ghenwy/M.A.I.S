// Domain layer: Tool grouping and status logic
// Extracted from MessageBubble for testability

import type { ToolGroup, ToolStatus, ToolUse } from './Message';

/**
 * Derive tool groups from tool uses
 * Groups tools by groupKey, aggregating status counts
 */
export function deriveLegacyToolGroups(message: {
  toolUses?: ToolUse[];
}): ToolGroup[] {
  const tools = (message.toolUses ?? []).filter(
    (tool) => (tool.kind ?? 'tool') !== 'agent'
  );
  const groups = new Map<string, ToolGroup>();

  for (const tool of tools) {
    const key = tool.groupKey ?? tool.rawName ?? tool.name;
    const status = tool.status ?? (tool.result !== undefined ? 'done' : 'running');
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
        groupKey: key,
        displayName: tool.displayName ?? tool.rawName ?? tool.name,
        count: 1,
        runningCount: status === 'running' ? 1 : 0,
        doneCount: status === 'done' ? 1 : 0,
        errorCount: status === 'error' ? 1 : 0,
        cancelledCount: status === 'cancelled' ? 1 : 0,
        status,
        toolIds: [tool.id],
      });
      continue;
    }

    existing.count += 1;
    existing.runningCount += status === 'running' ? 1 : 0;
    existing.doneCount += status === 'done' ? 1 : 0;
    existing.errorCount += status === 'error' ? 1 : 0;
    existing.cancelledCount += status === 'cancelled' ? 1 : 0;
    existing.toolIds.push(tool.id);

    if (existing.runningCount > 0) {
      existing.status = 'running';
    } else if (existing.errorCount > 0) {
      existing.status = 'error';
    } else if (existing.cancelledCount > 0) {
      existing.status = 'cancelled';
    } else {
      existing.status = 'done';
    }
  }

  return Array.from(groups.values());
}

/**
 * Derive tone for status display
 * Maps detailed status to running/done/error
 */
export function statusTone(status: ToolStatus): 'running' | 'done' | 'error' {
  if (status === 'done') return 'done';
  if (status === 'error' || status === 'cancelled') return 'error';
  return 'running';
}
