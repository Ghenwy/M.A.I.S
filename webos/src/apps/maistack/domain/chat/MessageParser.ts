// Domain layer: Pure message parsing logic
// No framework imports, testable without jsdom

export interface TextSegment {
  kind: 'text';
  text: string;
}

export interface CodeSegment {
  kind: 'code';
  lang: string;
  code: string;
}

export interface MarkdownSection {
  kind: 'markdown';
  id: string;
  content: string;
}

export interface RosterRow {
  index?: string;
  agent: string;
  domain: string;
  scope: string;
}

export interface RosterSection {
  kind: 'roster';
  id: string;
  rows: RosterRow[];
  showIndex: boolean;
  indexLabel: string;
  domainLabel: string;
  scopeLabel: string;
}

export type Segment = TextSegment | CodeSegment;
export type AssistantSection = MarkdownSection | RosterSection;

/**
 * Parse message content into text and code segments
 * Pure function - no side effects
 */
export function parseSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const fence = /```(\w*)\n([\s\S]*?)```/g;
  let last = 0;

  for (const match of content.matchAll(fence)) {
    const start = match.index ?? 0;
    if (start > last) {
      segments.push({ kind: 'text', text: content.slice(last, start) });
    }
    segments.push({
      kind: 'code',
      lang: match[1] ?? '',
      code: match[2] ?? ''
    });
    last = start + match[0].length;
  }

  if (last < content.length) {
    segments.push({ kind: 'text', text: content.slice(last) });
  }

  return segments;
}

/**
 * Parse assistant message into markdown and roster sections
 * Detects markdown tables with specific agent roster patterns
 */
export function parseAssistantSections(
  content: string,
  blockId: string
): AssistantSection[] {
  const lines = content.split('\n');

  for (let index = 0; index < lines.length - 1; index += 1) {
    const headerCells = splitTableCells(lines[index]);
    if (!headerCells || !isRosterHeader(headerCells)) {
      continue;
    }

    if (!isSeparatorLine(lines[index + 1], headerCells.length)) {
      continue;
    }

    const showIndex = headerCells.length === 4;
    const rows: RosterRow[] = [];
    let cursor = index + 2;

    while (cursor < lines.length) {
      const rowCells = splitTableCells(lines[cursor]);
      if (!rowCells || rowCells.length !== headerCells.length) {
        break;
      }

      const offset = showIndex ? 1 : 0;
      const row: RosterRow = {
        agent: normalizeRosterCell(rowCells[offset]),
        domain: normalizeRosterCell(rowCells[offset + 1]),
        scope: normalizeRosterCell(rowCells[offset + 2]),
      };

      if (showIndex) {
        row.index = normalizeRosterCell(rowCells[0]);
      }

      if (row.agent && row.domain && row.scope) {
        rows.push(row);
      }

      cursor += 1;
    }

    if (rows.length === 0) {
      continue;
    }

    const before = lines.slice(0, index).join('\n').trimEnd();
    const after = lines.slice(cursor).join('\n').trimStart();
    const sections: AssistantSection[] = [];

    if (before.trim()) {
      sections.push({
        kind: 'markdown',
        id: `${blockId}-markdown-before`,
        content: before,
      });
    }

    sections.push({
      kind: 'roster',
      id: `${blockId}-roster`,
      rows,
      showIndex,
      indexLabel: showIndex ? normalizeRosterCell(headerCells[0]) : '#',
      domainLabel: normalizeRosterCell(headerCells[showIndex ? 2 : 1]) || 'Dominio',
      scopeLabel: normalizeRosterCell(headerCells[showIndex ? 3 : 2]) || 'Alcance',
    });

    if (after.trim()) {
      sections.push({
        kind: 'markdown',
        id: `${blockId}-markdown-after`,
        content: after,
      });
    }

    return sections;
  }

  return [
    {
      kind: 'markdown',
      id: `${blockId}-markdown`,
      content,
    },
  ];
}

/**
 * Split a markdown table row into cells
 * Returns null if not a valid table row
 */
export function splitTableCells(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
    return null;
  }

  const cells = trimmed
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());

  return cells.length >= 3 ? cells : null;
}

/**
 * Check if a line is a markdown table separator
 */
export function isSeparatorLine(line: string, expectedCells: number): boolean {
  const cells = splitTableCells(line);
  if (!cells || cells.length !== expectedCells) {
    return false;
  }

  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

/**
 * Normalize roster cell content by removing markdown formatting
 */
export function normalizeRosterCell(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if table header cells match the roster pattern
 */
export function isRosterHeader(cells: string[]): boolean {
  if (cells.length !== 3 && cells.length !== 4) {
    return false;
  }

  const normalized = cells.map((cell) => normalizeRosterCell(cell).toLowerCase());
  const offset = cells.length === 4 ? 1 : 0;
  const agentLabel = normalized[offset];
  const domainLabel = normalized[offset + 1];
  const scopeLabel = normalized[offset + 2];

  if (cells.length === 4 && normalized[0] !== '#') {
    return false;
  }

  return (
    agentLabel === 'agente' &&
    /^(dominio|eje|area|área|foco)$/.test(domainLabel) &&
    /^(alcance|mision|misión|foco|scope)$/.test(scopeLabel)
  );
}
