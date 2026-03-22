// Domain layer: Roster table detection utilities
// Extracted from MessageBubble for better separation of concerns

import type { RosterRow } from './MessageParser';

/**
 * Check if table header cells match the roster pattern
 * Detects Spanish-language agent roster tables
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

/**
 * Normalize roster cell content by removing markdown formatting
 * Strips HTML tags, inline code, bold, italic, strikethrough, and links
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
 * Validate that a roster row has all required fields
 */
export function isValidRosterRow(row: RosterRow): boolean {
  return !!(row.agent && row.domain && row.scope);
}

/**
 * Extract roster rows from table lines
 * Returns array of valid rows or empty array if parsing fails
 */
export function extractRosterRows(
  lines: string[],
  startLine: number,
  showIndex: boolean
): RosterRow[] {
  const rows: RosterRow[] = [];
  let cursor = startLine;

  while (cursor < lines.length) {
    const cells = splitTableCells(lines[cursor]);
    if (!cells || cells.length !== (showIndex ? 4 : 3)) {
      break;
    }

    const offset = showIndex ? 1 : 0;
    const row: RosterRow = {
      agent: normalizeRosterCell(cells[offset]),
      domain: normalizeRosterCell(cells[offset + 1]),
      scope: normalizeRosterCell(cells[offset + 2]),
    };

    if (showIndex) {
      row.index = normalizeRosterCell(cells[0]);
    }

    if (isValidRosterRow(row)) {
      rows.push(row);
    }

    cursor += 1;
  }

  return rows;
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
