/**
 * ChangelogParser - reads the repository CHANGELOG.md (Keep a Changelog format)
 * Hexagonal architecture - domain layer (pure parsing, no I/O)
 */

export interface ChangelogEntry {
  /** Release the entry belongs to, e.g. "Unreleased" or "10.3.2". */
  release: string;
  /** Keep a Changelog category, e.g. "Added", "Fixed". */
  category: string;
  /** Bullet text with continuation lines joined and inline markdown removed. */
  summary: string;
}

export const DEFAULT_ENTRY_LIMIT = 5;

const RELEASE_HEADING = /^##\s+\[([^\]]+)\]/;
const CATEGORY_HEADING = /^###\s+(.+?)\s*$/;
const BULLET = /^[-*]\s+(.*)$/;
const CONTINUATION = /^\s+(\S.*)$/;

interface ParserState {
  release: string | null;
  category: string | null;
  current: string[] | null;
}

function stripInlineMarkdown(text: string): string {
  const withoutBold = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  const withoutCode = withoutBold.replace(/`([^`]+)`/g, '$1');
  const withoutLinks = withoutCode.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  return withoutLinks.replace(/\s+/g, ' ').trim();
}

function flush(state: ParserState, entries: ChangelogEntry[]): void {
  if (state.current === null || state.release === null || state.category === null) {
    state.current = null;
    return;
  }
  const joined = state.current.join(' ');
  const summary = stripInlineMarkdown(joined);
  if (summary.length > 0) {
    entries.push({ release: state.release, category: state.category, summary });
  }
  state.current = null;
}

function applyLine(line: string, state: ParserState, entries: ChangelogEntry[]): void {
  const release = RELEASE_HEADING.exec(line);
  if (release) {
    flush(state, entries);
    state.release = release[1].trim();
    state.category = null;
    return;
  }
  const category = CATEGORY_HEADING.exec(line);
  if (category) {
    flush(state, entries);
    state.category = category[1];
    return;
  }
  const bullet = BULLET.exec(line);
  if (bullet && state.category !== null) {
    flush(state, entries);
    state.current = [bullet[1]];
    return;
  }
  const continuation = CONTINUATION.exec(line);
  if (continuation && state.current !== null) {
    state.current.push(continuation[1]);
    return;
  }
  flush(state, entries);
}

/**
 * Returns the first `limit` entries of the changelog, in file order
 * (newest release first, as Keep a Changelog prescribes).
 * Returns an empty array when the text holds no release entries.
 */
export function parseChangelog(raw: string, limit: number = DEFAULT_ENTRY_LIMIT): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  const state: ParserState = { release: null, category: null, current: null };
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    if (entries.length >= limit) break;
    applyLine(line, state, entries);
  }
  flush(state, entries);
  return entries.slice(0, limit);
}
