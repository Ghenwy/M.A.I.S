import type { ToolStatus, ToolUse } from './Message';

export type EditPreviewSource = 'edit' | 'multi-edit' | 'write';
export type DiffPaneKind = 'context' | 'added' | 'removed' | 'empty';

export interface DiffRow {
  leftNumber?: number;
  rightNumber?: number;
  leftText: string;
  rightText: string;
  leftKind: DiffPaneKind;
  rightKind: DiffPaneKind;
}

export interface EditDiffPreview {
  id: string;
  toolId: string;
  dispatchId?: string;
  status: ToolStatus;
  source: EditPreviewSource;
  title: string;
  filePath: string;
  fileName: string;
  summary: string;
  addedLines: number;
  removedLines: number;
  rows: DiffRow[];
  truncated: boolean;
}

interface RawDiffRows {
  rows: DiffRow[];
  addedLines: number;
  removedLines: number;
  truncated: boolean;
}

interface DiffOperation {
  type: 'context' | 'remove' | 'add';
  text: string;
  oldNumber?: number;
  newNumber?: number;
}

const MAX_RENDERED_ROWS = 240;

export function deriveEditDiffPreviews(toolUses: readonly ToolUse[] | undefined): EditDiffPreview[] {
  if (!toolUses || toolUses.length === 0) {
    return [];
  }

  return toolUses.flatMap((tool) => buildEditDiffPreviews(tool));
}

function buildEditDiffPreviews(tool: ToolUse): EditDiffPreview[] {
  const rawName = (tool.rawName ?? tool.name ?? '').trim().toLowerCase();
  const input = asRecord(tool.input);
  if (!input) {
    return [];
  }

  if (rawName === 'edit') {
    const preview = buildSinglePreview(tool, input, 'edit');
    return preview ? [preview] : [];
  }

  if (rawName === 'multiedit') {
    const filePath = getString(input['file_path']);
    const edits = Array.isArray(input['edits']) ? input['edits'] : [];
    return edits.flatMap((entry, index) => {
      const edit = asRecord(entry);
      if (!edit) return [];
      const preview = buildSinglePreview(
        tool,
        { ...edit, file_path: edit['file_path'] ?? filePath },
        'multi-edit',
        index,
        edits.length,
      );
      return preview ? [preview] : [];
    });
  }

  if (rawName === 'write') {
    const preview = buildWritePreview(tool, input);
    return preview ? [preview] : [];
  }

  return [];
}

function buildSinglePreview(
  tool: ToolUse,
  input: Record<string, unknown>,
  source: EditPreviewSource,
  editIndex = 0,
  editCount = 1,
): EditDiffPreview | null {
  const filePath = getString(input['file_path']);
  const oldText = getString(input['old_string']) ?? '';
  const newText = getString(input['new_string']) ?? '';

  if (!filePath || (oldText.length === 0 && newText.length === 0)) {
    return null;
  }

  if (oldText === newText) {
    return null;
  }

  const diff = buildSideBySideRows(oldText, newText);
  const fileName = basename(filePath);

  return {
    id: editCount > 1 ? `${tool.id}:${editIndex}` : tool.id,
    toolId: tool.id,
    dispatchId: tool.dispatchId,
    status: tool.status ?? 'running',
    source,
    title: `Edit ${fileName}`,
    filePath,
    fileName,
    summary: formatSummary(diff.addedLines, diff.removedLines, editIndex, editCount),
    addedLines: diff.addedLines,
    removedLines: diff.removedLines,
    rows: diff.rows,
    truncated: diff.truncated,
  };
}

function buildWritePreview(tool: ToolUse, input: Record<string, unknown>): EditDiffPreview | null {
  const filePath = getString(input['file_path']);
  const content = getString(input['content']) ?? '';
  if (!filePath || !content) {
    return null;
  }

  const diff = buildSideBySideRows('', content);
  const fileName = basename(filePath);
  const lineCount = countLines(content);

  return {
    id: tool.id,
    toolId: tool.id,
    dispatchId: tool.dispatchId,
    status: tool.status ?? 'running',
    source: 'write',
    title: `Write ${fileName}`,
    filePath,
    fileName,
    summary: `Created ${lineCount} ${lineCount === 1 ? 'line' : 'lines'}`,
    addedLines: diff.addedLines,
    removedLines: diff.removedLines,
    rows: diff.rows,
    truncated: diff.truncated,
  };
}

function buildSideBySideRows(oldText: string, newText: string): RawDiffRows {
  const oldLines = splitLines(oldText);
  const newLines = splitLines(newText);
  const operations = buildDiffOperations(oldLines, newLines);

  const rows: DiffRow[] = [];
  let addedLines = 0;
  let removedLines = 0;
  let cursor = 0;

  while (cursor < operations.length) {
    const op = operations[cursor];
    if (op.type === 'context') {
      rows.push({
        leftNumber: op.oldNumber,
        rightNumber: op.newNumber,
        leftText: op.text,
        rightText: op.text,
        leftKind: 'context',
        rightKind: 'context',
      });
      cursor += 1;
      continue;
    }

    const removed: DiffOperation[] = [];
    const added: DiffOperation[] = [];

    while (cursor < operations.length && operations[cursor].type !== 'context') {
      const current = operations[cursor];
      if (current.type === 'remove') {
        removed.push(current);
        removedLines += 1;
      } else if (current.type === 'add') {
        added.push(current);
        addedLines += 1;
      }
      cursor += 1;
    }

    const pairCount = Math.max(removed.length, added.length);
    for (let index = 0; index < pairCount; index += 1) {
      const left = removed[index];
      const right = added[index];
      rows.push({
        leftNumber: left?.oldNumber,
        rightNumber: right?.newNumber,
        leftText: left?.text ?? '',
        rightText: right?.text ?? '',
        leftKind: left ? 'removed' : 'empty',
        rightKind: right ? 'added' : 'empty',
      });
    }
  }

  const truncated = rows.length > MAX_RENDERED_ROWS;
  return {
    rows: truncated ? rows.slice(0, MAX_RENDERED_ROWS) : rows,
    addedLines,
    removedLines,
    truncated,
  };
}

function buildDiffOperations(oldLines: string[], newLines: string[]): DiffOperation[] {
  const lcs = buildLcsTable(oldLines, newLines);
  const operations: DiffOperation[] = [];
  let oldIndex = 0;
  let newIndex = 0;

  while (oldIndex < oldLines.length && newIndex < newLines.length) {
    if (oldLines[oldIndex] === newLines[newIndex]) {
      operations.push({
        type: 'context',
        text: oldLines[oldIndex],
        oldNumber: oldIndex + 1,
        newNumber: newIndex + 1,
      });
      oldIndex += 1;
      newIndex += 1;
      continue;
    }

    if (lcs[oldIndex + 1][newIndex] >= lcs[oldIndex][newIndex + 1]) {
      operations.push({
        type: 'remove',
        text: oldLines[oldIndex],
        oldNumber: oldIndex + 1,
      });
      oldIndex += 1;
      continue;
    }

    operations.push({
      type: 'add',
      text: newLines[newIndex],
      newNumber: newIndex + 1,
    });
    newIndex += 1;
  }

  while (oldIndex < oldLines.length) {
    operations.push({
      type: 'remove',
      text: oldLines[oldIndex],
      oldNumber: oldIndex + 1,
    });
    oldIndex += 1;
  }

  while (newIndex < newLines.length) {
    operations.push({
      type: 'add',
      text: newLines[newIndex],
      newNumber: newIndex + 1,
    });
    newIndex += 1;
  }

  return operations;
}

function buildLcsTable(oldLines: string[], newLines: string[]): number[][] {
  const table = Array.from({ length: oldLines.length + 1 }, () =>
    Array.from({ length: newLines.length + 1 }, () => 0),
  );

  for (let oldIndex = oldLines.length - 1; oldIndex >= 0; oldIndex -= 1) {
    for (let newIndex = newLines.length - 1; newIndex >= 0; newIndex -= 1) {
      table[oldIndex][newIndex] =
        oldLines[oldIndex] === newLines[newIndex]
          ? table[oldIndex + 1][newIndex + 1] + 1
          : Math.max(table[oldIndex + 1][newIndex], table[oldIndex][newIndex + 1]);
    }
  }

  return table;
}

function formatSummary(addedLines: number, removedLines: number, editIndex: number, editCount: number): string {
  const parts: string[] = [];

  if (editCount > 1) {
    parts.push(`Edit ${editIndex + 1}/${editCount}`);
  }

  if (addedLines > 0 && removedLines > 0) {
    parts.push(`+${addedLines} / -${removedLines} lines`);
  } else if (addedLines > 0) {
    parts.push(`Added ${addedLines} ${addedLines === 1 ? 'line' : 'lines'}`);
  } else if (removedLines > 0) {
    parts.push(`Removed ${removedLines} ${removedLines === 1 ? 'line' : 'lines'}`);
  } else {
    parts.push('Modified content');
  }

  return parts.join(' · ');
}

function splitLines(text: string): string[] {
  if (!text) {
    return [];
  }
  return text.replace(/\r\n/g, '\n').split('\n');
}

function countLines(text: string): number {
  return splitLines(text).length;
}

function basename(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  return normalized.split('/').filter(Boolean).pop() ?? path;
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  return value as Record<string, unknown>;
}
