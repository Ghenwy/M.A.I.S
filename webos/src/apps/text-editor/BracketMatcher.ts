/**
 * BracketMatcher.ts — Bracket pair matching for text editor
 * Supports (), [], {} with nesting and string skipping
 */

export interface BracketMatch {
  open: number;
  close: number;
}

const OPENERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const STRING_DELIMS = new Set(["'", '"', '`']);

function isInString(text: string, pos: number): boolean {
  let inString: string | null = null;
  for (let i = 0; i < pos; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === inString && text[i - 1] !== '\\') inString = null;
    } else if (STRING_DELIMS.has(ch)) {
      inString = ch;
    }
  }
  return inString !== null;
}

export class BracketMatcher {
  static findMatch(text: string, position: number): BracketMatch | null {
    if (position < 0 || position >= text.length) return null;
    const ch = text[position];

    if (isInString(text, position)) return null;

    if (OPENERS[ch]) {
      return BracketMatcher.searchForward(text, position, ch, OPENERS[ch]);
    }
    if (CLOSERS[ch]) {
      return BracketMatcher.searchBackward(text, position, ch, CLOSERS[ch]);
    }
    return null;
  }

  private static searchForward(
    text: string, start: number, open: string, close: string,
  ): BracketMatch | null {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      if (isInString(text, i)) continue;
      if (text[i] === open) depth++;
      else if (text[i] === close) depth--;
      if (depth === 0) return { open: start, close: i };
    }
    return null;
  }

  private static searchBackward(
    text: string, start: number, close: string, open: string,
  ): BracketMatch | null {
    let depth = 0;
    for (let i = start; i >= 0; i--) {
      if (isInString(text, i)) continue;
      if (text[i] === close) depth++;
      else if (text[i] === open) depth--;
      if (depth === 0) return { open: i, close: start };
    }
    return null;
  }
}
