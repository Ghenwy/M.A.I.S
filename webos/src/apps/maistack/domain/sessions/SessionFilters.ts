/**
 * SessionFilters — Pure domain logic for session filtering and sorting.
 * Hexagonal architecture: domain layer has no dependencies on UI frameworks.
 */

import type { SessionMeta } from './SessionManager';

/**
 * Filter sessions by search query (case-insensitive title match).
 */
export function filterByQuery(sessions: SessionMeta[], query: string): SessionMeta[] {
  const trimmed = query.trim();
  if (trimmed.length === 0) return sessions;

  const q = trimmed.toLowerCase();
  return sessions.filter((s) => s.title.toLowerCase().includes(q));
}

/**
 * Sort sessions: favorites first, then by updatedAt descending.
 */
export function sortSessions(sessions: SessionMeta[]): SessionMeta[] {
  return [...sessions].sort((a, b) => {
    const aF = a.favorite ?? false;
    const bF = b.favorite ?? false;
    if (aF !== bF) return aF ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

/**
 * Filter and sort in one pass (common combination).
 */
export function filterAndSort(sessions: SessionMeta[], query: string): SessionMeta[] {
  const filtered = filterByQuery(sessions, query);
  return sortSessions(filtered);
}

/**
 * Format timestamp for display.
 */
export function formatSessionDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
