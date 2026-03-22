// @vitest-environment jsdom
// Unit tests for MessageParser domain module.
// BDD format: describe + it('should...'). AAA pattern.
// Pure functions — no mocks required.
import { describe, it, expect } from 'vitest';
import {
  parseSegments,
  parseAssistantSections,
  splitTableCells,
  isSeparatorLine,
  normalizeRosterCell,
  isRosterHeader,
} from '../MessageParser';

// ─── parseSegments ─────────────────────────────────────────────────────────

describe('parseSegments()', () => {
  it('should return a single text segment for plain text with no code fences', () => {
    // Arrange
    const content = 'Hello world';
    // Act
    const result = parseSegments(content);
    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ kind: 'text', text: 'Hello world' });
  });

  it('should parse a single code block into a code segment', () => {
    // Arrange
    const content = '```typescript\nconst x = 1;\n```';
    // Act
    const result = parseSegments(content);
    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ kind: 'code', lang: 'typescript', code: 'const x = 1;\n' });
  });

  it('should parse text before and after a code block as separate text segments', () => {
    // Arrange
    const content = 'Before\n```js\ncode\n```\nAfter';
    // Act
    const result = parseSegments(content);
    // Assert
    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({ kind: 'text', text: 'Before\n' });
    expect(result[1]).toMatchObject({ kind: 'code', lang: 'js', code: 'code\n' });
    expect(result[2]).toMatchObject({ kind: 'text', text: '\nAfter' });
  });

  it('should return a code segment with empty lang when no language is specified', () => {
    // Arrange
    const content = '```\nsome code\n```';
    // Act
    const result = parseSegments(content);
    // Assert
    expect(result[0]).toMatchObject({ kind: 'code', lang: '' });
  });

  it('should return empty array for empty string input', () => {
    // Arrange
    const content = '';
    // Act
    const result = parseSegments(content);
    // Assert
    expect(result).toHaveLength(0);
  });

  it('should handle multiple code blocks in sequence', () => {
    // Arrange
    const content = '```js\nblock1\n```\n```py\nblock2\n```';
    // Act
    const result = parseSegments(content);
    // Assert
    const codeBlocks = result.filter((s) => s.kind === 'code');
    expect(codeBlocks).toHaveLength(2);
    expect(codeBlocks[0]).toMatchObject({ lang: 'js', code: 'block1\n' });
    expect(codeBlocks[1]).toMatchObject({ lang: 'py', code: 'block2\n' });
  });
});

// ─── splitTableCells ────────────────────────────────────────────────────────

describe('splitTableCells()', () => {
  it('should return null for a line not starting with pipe', () => {
    expect(splitTableCells('no pipe here')).toBeNull();
  });

  it('should return null for a line not ending with pipe', () => {
    expect(splitTableCells('| col1 | col2 ')).toBeNull();
  });

  it('should return null when there are fewer than 3 cells', () => {
    expect(splitTableCells('| a | b |')).toBeNull();
  });

  it('should return trimmed cell array for a valid 3-column table row', () => {
    const result = splitTableCells('| Agent | Domain | Scope |');
    expect(result).toEqual(['Agent', 'Domain', 'Scope']);
  });

  it('should return cells for a 4-column table row', () => {
    const result = splitTableCells('| # | Agent | Domain | Scope |');
    expect(result).toEqual(['#', 'Agent', 'Domain', 'Scope']);
  });
});

// ─── isSeparatorLine ────────────────────────────────────────────────────────

describe('isSeparatorLine()', () => {
  it('should return true for a valid 3-column separator', () => {
    expect(isSeparatorLine('| --- | --- | --- |', 3)).toBe(true);
  });

  it('should return true for separators with colons (alignment markers)', () => {
    expect(isSeparatorLine('| :--- | ---: | :---: |', 3)).toBe(true);
  });

  it('should return false for separator with wrong cell count', () => {
    expect(isSeparatorLine('| --- | --- | --- |', 4)).toBe(false);
  });

  it('should return false for a non-separator line', () => {
    expect(isSeparatorLine('| Agent | Domain | Scope |', 3)).toBe(false);
  });
});

// ─── normalizeRosterCell ────────────────────────────────────────────────────

describe('normalizeRosterCell()', () => {
  it('should strip bold markdown formatting', () => {
    expect(normalizeRosterCell('**bold text**')).toBe('bold text');
  });

  it('should strip inline code backticks', () => {
    expect(normalizeRosterCell('`code`')).toBe('code');
  });

  it('should strip italic markdown formatting', () => {
    expect(normalizeRosterCell('*italic*')).toBe('italic');
  });

  it('should strip markdown links and keep link text', () => {
    expect(normalizeRosterCell('[link text](http://example.com)')).toBe('link text');
  });

  it('should collapse multiple whitespace to single space', () => {
    expect(normalizeRosterCell('  spaced   out  ')).toBe('spaced out');
  });

  it('should replace <br> tags with a space', () => {
    expect(normalizeRosterCell('line1<br>line2')).toBe('line1 line2');
  });
});

// ─── isRosterHeader ─────────────────────────────────────────────────────────

describe('isRosterHeader()', () => {
  it('should return true for valid 3-column roster header (Agente/Dominio/Alcance)', () => {
    expect(isRosterHeader(['Agente', 'Dominio', 'Alcance'])).toBe(true);
  });

  it('should return true for valid 4-column roster header with index (#)', () => {
    expect(isRosterHeader(['#', 'Agente', 'Dominio', 'Alcance'])).toBe(true);
  });

  it('should return false for 2-column table (too few)', () => {
    expect(isRosterHeader(['Agente', 'Dominio'])).toBe(false);
  });

  it('should return false for 5-column table (too many)', () => {
    expect(isRosterHeader(['#', 'A', 'B', 'C', 'D'])).toBe(false);
  });

  it('should return false when agente column label does not match', () => {
    expect(isRosterHeader(['Task', 'Dominio', 'Alcance'])).toBe(false);
  });

  it('should return false when 4-column header first cell is not #', () => {
    expect(isRosterHeader(['N', 'Agente', 'Dominio', 'Alcance'])).toBe(false);
  });
});

// ─── parseAssistantSections ─────────────────────────────────────────────────

describe('parseAssistantSections()', () => {
  it('should return a single markdown section for plain prose', () => {
    // Arrange
    const content = 'Just some markdown text here.';
    // Act
    const result = parseAssistantSections(content, 'block-1');
    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ kind: 'markdown', id: 'block-1-markdown' });
  });

  it('should detect an agent roster table and return a roster section', () => {
    // Arrange
    const content = [
      '| Agente | Dominio | Alcance |',
      '| --- | --- | --- |',
      '| mais_back_one | Backend | API auth |',
    ].join('\n');
    // Act
    const result = parseAssistantSections(content, 'block-2');
    // Assert
    const rosterSection = result.find((s) => s.kind === 'roster');
    expect(rosterSection).toBeDefined();
    expect((rosterSection as { rows: { agent: string }[] }).rows[0].agent).toBe('mais_back_one');
  });

  it('should include markdown before roster table as a preceding section', () => {
    // Arrange
    const content = [
      'Intro paragraph.',
      '',
      '| Agente | Dominio | Alcance |',
      '| --- | --- | --- |',
      '| mais_qa_one | QA | Testing |',
    ].join('\n');
    // Act
    const result = parseAssistantSections(content, 'block-3');
    // Assert
    const markdownBefore = result.find((s) => s.kind === 'markdown');
    expect(markdownBefore).toBeDefined();
    expect((markdownBefore as { content: string }).content).toContain('Intro paragraph.');
  });

  it('should not detect a roster table when row data is missing all required fields', () => {
    // Arrange — header matches but rows have empty cells
    const content = [
      '| Agente | Dominio | Alcance |',
      '| --- | --- | --- |',
      '|  |  |  |',
    ].join('\n');
    // Act
    const result = parseAssistantSections(content, 'block-4');
    // Assert — falls back to a single markdown section (no valid roster rows)
    expect(result).toHaveLength(1);
    expect(result[0].kind).toBe('markdown');
  });
});
