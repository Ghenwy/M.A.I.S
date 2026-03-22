// @vitest-environment jsdom
// Unit tests for RosterDetector domain utilities
// BDD/AAA pattern: Arrange/Act/Assert

import { describe, it, expect, beforeEach } from 'vitest';
import {
  isRosterHeader,
  normalizeRosterCell,
  isValidRosterRow,
  extractRosterRows,
  splitTableCells,
  isSeparatorLine
} from '../RosterDetector';
import type { RosterRow } from '../MessageParser';

describe('RosterDetector', () => {
  beforeEach(() => {
    // Reset any state if needed
  });

  describe('isRosterHeader', () => {
    it('should detect valid roster header with 3 cells (Spanish labels)', () => {
      // Arrange
      const cells = ['Agente', 'Dominio', 'Alcance'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(true);
    });

    it('should detect valid roster header with 4 cells (with index column)', () => {
      // Arrange
      const cells = ['#', 'Agente', 'Área', 'Misión'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(true);
    });

    it('should accept alternative Spanish domain labels (eje, area, foco)', () => {
      // Arrange - test all valid alternatives
      const testCases = [
        ['Agente', 'Eje', 'Alcance'],
        ['Agente', 'Area', 'Scope'],
        ['Agente', 'Foco', 'Mision'],
        ['Agente', 'Dominio', 'Foco']
      ];

      // Act & Assert
      testCases.forEach(cells => {
        expect(isRosterHeader(cells)).toBe(true);
      });
    });

    it('should reject header with wrong cell count', () => {
      // Arrange
      const twoCell = ['Agente', 'Dominio'];
      const fiveCell = ['#', 'Agente', 'Dominio', 'Alcance', 'Extra'];

      // Act & Assert
      expect(isRosterHeader(twoCell)).toBe(false);
      expect(isRosterHeader(fiveCell)).toBe(false);
    });

    it('should reject header with 4 cells but missing # in first position', () => {
      // Arrange
      const cells = ['X', 'Agente', 'Dominio', 'Alcance'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject header with invalid label in domain position', () => {
      // Arrange
      const cells = ['Agente', 'Category', 'Alcance'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(false);
    });

    it('should handle case-insensitive matching', () => {
      // Arrange
      const cells = ['agente', 'DOMINIO', 'ALCANCE'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(true);
    });

    it('should be case-insensitive for mixed case input', () => {
      // Arrange
      const cells = ['AGENTE', 'dominio', 'MisióN'];

      // Act
      const result = isRosterHeader(cells);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('normalizeRosterCell', () => {
    it('should remove markdown bold formatting', () => {
      // Arrange
      const input = '**bold text**';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('bold text');
    });

    it('should remove markdown italic formatting', () => {
      // Arrange
      const input = '*italic text*';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('italic text');
    });

    it('should remove markdown strikethrough formatting', () => {
      // Arrange
      const input = '~~strikethrough~~';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('strikethrough');
    });

    it('should remove backtick code formatting', () => {
      // Arrange
      const input = '`code snippet`';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('code snippet');
    });

    it('should remove markdown link syntax keeping text', () => {
      // Arrange
      const input = '[link text](https://example.com)';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('link text');
    });

    it('should normalize whitespace and trim', () => {
      // Arrange
      const input = '  text  with   multiple   spaces  ';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('text with multiple spaces');
    });

    it('should replace HTML br tags with space', () => {
      // Arrange
      const input = 'line1<br/>line2<br >line3';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('line1 line2 line3');
    });

    it('should handle combination of multiple formats', () => {
      // Arrange
      const input = '**bold** with *italic* and `code` [link](url) ~~strike~~';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('bold with italic and code link strike');
    });

    it('should handle empty string', () => {
      // Arrange
      const input = '';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('');
    });

    it('should handle whitespace-only string', () => {
      // Arrange
      const input = '   ';

      // Act
      const result = normalizeRosterCell(input);

      // Assert
      expect(result).toBe('');
    });
  });

  describe('isValidRosterRow', () => {
    it('should validate row with all required fields', () => {
      // Arrange
      const row: RosterRow = {
        agent: 'Agent 1',
        domain: 'Frontend',
        scope: 'Critical'
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(true);
    });

    it('should validate row with optional index field', () => {
      // Arrange
      const row: RosterRow = {
        index: '1',
        agent: 'Agent 1',
        domain: 'Frontend',
        scope: 'Critical'
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(true);
    });

    it('should reject row with missing agent', () => {
      // Arrange
      const row: RosterRow = {
        agent: '',
        domain: 'Frontend',
        scope: 'Critical'
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject row with missing domain', () => {
      // Arrange
      const row: RosterRow = {
        agent: 'Agent 1',
        domain: '',
        scope: 'Critical'
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject row with missing scope', () => {
      // Arrange
      const row: RosterRow = {
        agent: 'Agent 1',
        domain: 'Frontend',
        scope: ''
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject row with all missing fields', () => {
      // Arrange
      const row: RosterRow = {
        agent: '',
        domain: '',
        scope: ''
      };

      // Act
      const result = isValidRosterRow(row);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('splitTableCells', () => {
    it('should split simple markdown table row', () => {
      // Arrange
      const line = '| Cell 1 | Cell 2 | Cell 3 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toEqual(['Cell 1', 'Cell 2', 'Cell 3']);
    });

    it('should trim whitespace from cells', () => {
      // Arrange
      const line = '|  Cell 1  |  Cell 2  |  Cell 3  |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toEqual(['Cell 1', 'Cell 2', 'Cell 3']);
    });

    it('should return null for line not starting with pipe', () => {
      // Arrange
      const line = 'Cell 1 | Cell 2 | Cell 3 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toBe(null);
    });

    it('should return null for line not ending with pipe', () => {
      // Arrange
      const line = '| Cell 1 | Cell 2 | Cell 3';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toBe(null);
    });

    it('should return null for line with less than 3 cells', () => {
      // Arrange
      const line = '| Cell 1 | Cell 2 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toBe(null);
    });

    it('should handle empty cells', () => {
      // Arrange
      const line = '|  | Cell 2 | Cell 3 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toEqual(['', 'Cell 2', 'Cell 3']);
    });

    it('should handle cells with special characters', () => {
      // Arrange
      const line = '| Cell-1 | Cell_2 | Cell#3 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toEqual(['Cell-1', 'Cell_2', 'Cell#3']);
    });

    it('should handle 4 cell row', () => {
      // Arrange
      const line = '| # | Cell 1 | Cell 2 | Cell 3 |';

      // Act
      const result = splitTableCells(line);

      // Assert
      expect(result).toEqual(['#', 'Cell 1', 'Cell 2', 'Cell 3']);
    });
  });

  describe('isSeparatorLine', () => {
    it('should detect valid separator line with 3 cells', () => {
      // Arrange
      const line = '| --- | --- | --- |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(true);
    });

    it('should detect separator with colons for alignment', () => {
      // Arrange
      const line = '| :--- | :---: | ---: |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(true);
    });

    it('should detect separator with 4+ dashes', () => {
      // Arrange
      const line = '| ---- | ----- | ------ |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(true);
    });

    it('should reject separator with wrong cell count', () => {
      // Arrange
      const line = '| --- | --- |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject line with too few dashes', () => {
      // Arrange
      const line = '| -- | -- | -- |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(false);
    });

    it('should reject line with non-dash content', () => {
      // Arrange
      const line = '| --- | abc | --- |';
      const expectedCells = 3;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(false);
    });

    it('should detect separator with 4 cells', () => {
      // Arrange
      const line = '| --- | --- | --- | --- |';
      const expectedCells = 4;

      // Act
      const result = isSeparatorLine(line, expectedCells);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('extractRosterRows', () => {
    it('should extract single valid roster row', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| Agent-1 | Frontend | Critical |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        agent: 'Agent-1',
        domain: 'Frontend',
        scope: 'Critical'
      });
    });

    it('should extract multiple consecutive rows', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| Agent-1 | Frontend | Critical |',
        '| Agent-2 | Backend | High |',
        '| Agent-3 | DevOps | Medium |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0].agent).toBe('Agent-1');
      expect(result[1].agent).toBe('Agent-2');
      expect(result[2].agent).toBe('Agent-3');
    });

    it('should stop extraction when encountering invalid row', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| Agent-1 | Frontend | Critical |',
        'Not a table row',
        '| Agent-2 | Backend | High |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].agent).toBe('Agent-1');
    });

    it('should extract rows with index when showIndex is true', () => {
      // Arrange
      const lines = [
        '| # | Agente | Dominio | Alcance |',
        '| --- | --- | --- | --- |',
        '| 1 | Agent-1 | Frontend | Critical |',
        '| 2 | Agent-2 | Backend | High |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, true);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        index: '1',
        agent: 'Agent-1',
        domain: 'Frontend',
        scope: 'Critical'
      });
      expect(result[1].index).toBe('2');
    });

    it('should reject rows with missing required fields', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| Agent-1 | Frontend |  |', // missing scope
        '| Agent-2 | Backend | High |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].agent).toBe('Agent-2');
    });

    it('should handle start line at beginning of array', () => {
      // Arrange
      const lines = [
        '| Agent-1 | Frontend | Critical |',
        '| Agent-2 | Backend | High |'
      ];

      // Act
      const result = extractRosterRows(lines, 0, false);

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should return empty array if start line is out of bounds', () => {
      // Arrange
      const lines = ['| Agent-1 | Frontend | Critical |'];

      // Act
      const result = extractRosterRows(lines, 5, false);

      // Assert
      expect(result).toHaveLength(0);
    });

    it('should normalize cell content during extraction', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| **Agent-1** | *Frontend* | `Critical` |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result[0]).toEqual({
        agent: 'Agent-1',
        domain: 'Frontend',
        scope: 'Critical'
      });
    });

    it('should handle rows with formatting and whitespace', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '|  **Agent-1**  |  *Frontend*  |  `Critical`  |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].agent).toBe('Agent-1');
    });

    it('should stop extraction on wrong cell count in rows with showIndex=false', () => {
      // Arrange
      const lines = [
        '| Agente | Dominio | Alcance |',
        '| --- | --- | --- |',
        '| 1 | Agent-1 | Frontend | Critical |', // 4 cells, expected 3 - stops here
        '| Agent-2 | Backend | High |'
      ];

      // Act
      const result = extractRosterRows(lines, 2, false);

      // Assert
      // The function breaks on first invalid cell count (4 instead of 3)
      expect(result).toHaveLength(0);
    });
  });
});
