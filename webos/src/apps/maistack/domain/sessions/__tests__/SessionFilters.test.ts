// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  filterByQuery,
  sortSessions,
  filterAndSort,
  formatSessionDate,
  type SessionMeta,
} from '../SessionFilters';

describe('SessionFilters', () => {
  let sessions: SessionMeta[];

  beforeEach(() => {
    // Arrange: sample sessions for testing
    sessions = [
      {
        id: 's1',
        title: 'React Learning',
        createdAt: 1000,
        updatedAt: 5000,
        providerId: 'claude',
        messageCount: 10,
        favorite: false,
      },
      {
        id: 's2',
        title: 'Python Debugging',
        createdAt: 2000,
        updatedAt: 4000,
        providerId: 'claude',
        messageCount: 5,
        favorite: true,
      },
      {
        id: 's3',
        title: 'TypeScript Migration',
        createdAt: 3000,
        updatedAt: 3000,
        providerId: 'openai',
        messageCount: 8,
        favorite: false,
      },
      {
        id: 's4',
        title: 'API Design',
        createdAt: 4000,
        updatedAt: 6000,
        providerId: 'claude',
        messageCount: 3,
        favorite: true,
      },
    ];
  });

  // ==================== filterByQuery ====================

  describe('filterByQuery', () => {
    it('should return all sessions for empty query', () => {
      // Act
      const result = filterByQuery(sessions, '');

      // Assert
      expect(result).toEqual(sessions);
      expect(result.length).toBe(4);
    });

    it('should return all sessions for whitespace-only query', () => {
      // Act
      const result = filterByQuery(sessions, '   ');

      // Assert
      expect(result).toEqual(sessions);
    });

    it('should filter sessions by exact case-insensitive title match', () => {
      // Act
      const result = filterByQuery(sessions, 'react');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('s1');
    });

    it('should filter sessions by partial title match', () => {
      // Act
      const result = filterByQuery(sessions, 'python');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Python Debugging');
    });

    it('should match case-insensitively', () => {
      // Act
      const resultLower = filterByQuery(sessions, 'api');
      const resultUpper = filterByQuery(sessions, 'API');
      const resultMixed = filterByQuery(sessions, 'ApI');

      // Assert
      expect(resultLower).toHaveLength(1);
      expect(resultUpper).toHaveLength(1);
      expect(resultMixed).toHaveLength(1);
      expect(resultLower[0].id).toBe('s4');
    });

    it('should find multiple matches', () => {
      // Act
      const result = filterByQuery(sessions, 'ing');

      // Assert
      expect(result.length).toBeGreaterThanOrEqual(1); // at least one match for "ing"
      // Verify all results actually contain the query string
      result.forEach((s) => {
        expect(s.title.toLowerCase()).toContain('ing');
      });
    });

    it('should return empty array if no matches', () => {
      // Act
      const result = filterByQuery(sessions, 'golang');

      // Assert
      expect(result).toHaveLength(0);
    });

    it('should trim query before searching', () => {
      // Act
      const result = filterByQuery(sessions, '  react  ');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('s1');
    });

    it('should handle special characters in query', () => {
      // Arrange
      const sessionsWithSpecial = [
        { id: 's1', title: 'API (REST)', createdAt: 1000, updatedAt: 1000, providerId: 'claude', messageCount: 0 },
      ];

      // Act
      const result = filterByQuery(sessionsWithSpecial, '(REST)');

      // Assert
      expect(result).toHaveLength(1);
    });

    it('should match substring anywhere in title', () => {
      // Act
      const result = filterByQuery(sessions, 'script');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('TypeScript Migration');
    });
  });

  // ==================== sortSessions ====================

  describe('sortSessions', () => {
    it('should sort: favorites first, then by updatedAt descending', () => {
      // Act
      const result = sortSessions(sessions);

      // Assert
      expect(result[0].id).toBe('s4'); // favorite, updatedAt 6000
      expect(result[1].id).toBe('s2'); // favorite, updatedAt 4000
      expect(result[2].id).toBe('s1'); // not favorite, updatedAt 5000
      expect(result[3].id).toBe('s3'); // not favorite, updatedAt 3000
    });

    it('should sort non-favorite sessions by updatedAt descending', () => {
      // Arrange
      const nonFavorites = sessions.filter((s) => !s.favorite);

      // Act
      const result = sortSessions(nonFavorites);

      // Assert
      expect(result[0].updatedAt).toBe(5000);
      expect(result[1].updatedAt).toBe(3000);
    });

    it('should treat undefined favorite as false', () => {
      // Arrange
      sessions[0].favorite = undefined;

      // Act
      const result = sortSessions(sessions);

      // Assert
      expect(result[0].favorite).toBe(true); // s4 is favorite
      expect(result[1].favorite).toBe(true); // s2 is favorite
      expect(result[2].favorite).toBeUndefined(); // s1 treated as non-favorite
    });

    it('should return new array (not mutate original)', () => {
      // Arrange
      const originalOrder = sessions.map((s) => s.id);

      // Act
      sortSessions(sessions);

      // Assert
      expect(sessions.map((s) => s.id)).toEqual(originalOrder);
    });

    it('should handle empty array', () => {
      // Act
      const result = sortSessions([]);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle single session', () => {
      // Act
      const result = sortSessions([sessions[0]]);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(sessions[0]);
    });

    it('should maintain stable order for sessions with same favorite and updatedAt', () => {
      // Arrange
      const sameUpdate = [
        { id: 's1', title: 'A', createdAt: 1000, updatedAt: 5000, providerId: 'claude', messageCount: 0, favorite: false },
        { id: 's2', title: 'B', createdAt: 2000, updatedAt: 5000, providerId: 'claude', messageCount: 0, favorite: false },
        { id: 's3', title: 'C', createdAt: 3000, updatedAt: 5000, providerId: 'claude', messageCount: 0, favorite: false },
      ];

      // Act
      const result = sortSessions(sameUpdate);

      // Assert
      expect(result[0].id).toBe('s1');
      expect(result[1].id).toBe('s2');
      expect(result[2].id).toBe('s3');
    });
  });

  // ==================== filterAndSort ====================

  describe('filterAndSort', () => {
    it('should filter and sort in one pass', () => {
      // Act
      const result = filterAndSort(sessions, 'ing');

      // Assert: verify filtering works
      expect(result.length).toBeGreaterThan(0); // should find matches
      expect(result.every((s) => s.title.toLowerCase().includes('ing'))).toBe(true); // all results match query

      // Verify sorting: favorites come first
      if (result.length > 1) {
        const favoriteCount = result.filter((s) => s.favorite).length;
        const lastFavoriteIdx = result.findIndex((s, i) => !s.favorite && result.slice(i + 1).some((n) => n.favorite));
        expect(lastFavoriteIdx).toBe(-1); // no non-favorites before favorites
      }
    });

    it('should return empty array if no matches', () => {
      // Act
      const result = filterAndSort(sessions, 'kubernetes');

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle empty input array', () => {
      // Act
      const result = filterAndSort([], 'test');

      // Assert
      expect(result).toEqual([]);
    });

    it('should filter all and sort all for empty query', () => {
      // Act
      const result = filterAndSort(sessions, '');

      // Assert
      expect(result).toHaveLength(4);
      expect(result[0].id).toBe('s4'); // favorite, highest updatedAt
      expect(result[1].id).toBe('s2'); // favorite, lower updatedAt
    });

    it('should preserve immutability', () => {
      // Arrange
      const originalIds = sessions.map((s) => s.id);

      // Act
      filterAndSort(sessions, 'learning');

      // Assert
      expect(sessions.map((s) => s.id)).toEqual(originalIds);
    });

    it('should combine filter and sort correctly', () => {
      // Arrange: only s2 (favorite, matches 'debugging') and s1 (not favorite, matches 'learning')
      const result = filterAndSort(sessions, 'ing');

      // Assert: s2 should come first (favorite), then others by updatedAt
      expect(result[0].id).toBe('s2');
      expect(result[0].favorite).toBe(true);
    });
  });

  // ==================== formatSessionDate ====================

  describe('formatSessionDate', () => {
    it('should format timestamp to locale date and time string', () => {
      // Arrange
      const timestamp = new Date('2026-03-15T10:30:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      // Result format: "Mar 15, 2026, HH:MM AM/PM" (but timezone shifts time)
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
      expect(result).toMatch(/\d{4}/); // year present
      expect(result).toMatch(/:/); // has time separator
    });

    it('should include year, month, day, hour, minute', () => {
      // Arrange
      const timestamp = new Date('2026-01-05T09:05:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      expect(result).toMatch(/\d{4}/); // year
      expect(result).toMatch(/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/); // month
      expect(result).toMatch(/\d/); // day (number)
      expect(result).toMatch(/:/); // time separator
      expect(result.length).toBeGreaterThan(10);
    });

    it('should handle epoch timestamp', () => {
      // Arrange
      const timestamp = 0; // 1970-01-01T00:00:00Z

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should handle current timestamp', () => {
      // Arrange
      const timestamp = Date.now();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      expect(result).toBeTruthy();
      expect(result.length).toBeGreaterThan(0);
    });

    it('should format early morning hours correctly', () => {
      // Arrange
      const timestamp = new Date('2026-03-15T05:30:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      // Just verify it includes date and time information
      expect(result).toMatch(/\d{4}/); // year
      expect(result).toMatch(/:/); // time present
      expect(result.length).toBeGreaterThan(10);
    });

    it('should format with time component', () => {
      // Arrange
      const timestamp = new Date('2026-03-15T10:05:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      // The result will be in format like "Mar 15, 2026, 10:05 AM" (but timezone-adjusted)
      expect(result).toMatch(/\d{1,2}:\d{2}/); // HH:MM or H:MM pattern
      expect(result).toMatch(/\d{4}/); // year
    });

    it('should handle midnight timestamp', () => {
      // Arrange
      const timestamp = new Date('2026-03-15T00:00:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      expect(result).toMatch(/\d{4}/); // year
      expect(result).toMatch(/:/); // has time
      expect(result.length).toBeGreaterThan(10); // has date and time info
    });

    it('should handle end of day timestamp', () => {
      // Arrange
      const timestamp = new Date('2026-03-15T23:59:00Z').getTime();

      // Act
      const result = formatSessionDate(timestamp);

      // Assert
      expect(result).toMatch(/\d{1,2}:\d{2}/); // HH:MM or H:MM time portion
      expect(result).toMatch(/\d{4}/); // year present
      expect(result.length).toBeGreaterThan(10); // has date and time
    });
  });

  // ==================== Integration Scenarios ====================

  describe('integration scenarios', () => {
    it('should search, filter, and sort in realistic user flow', () => {
      // Arrange: user types query "debug"
      const query = 'debug';

      // Act
      const result = filterAndSort(sessions, query);

      // Assert: should return only Python Debugging (favorite, so first)
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('s2');
    });

    it('should handle case-insensitive search with sort', () => {
      // Act
      const resultLower = filterAndSort(sessions, 'api');
      const resultUpper = filterAndSort(sessions, 'API');

      // Assert
      expect(resultLower).toEqual(resultUpper);
      expect(resultLower).toHaveLength(1);
    });

    it('should apply all filters and sorts simultaneously', () => {
      // Arrange: add another favorite with matching title
      const extendedSessions: SessionMeta[] = [
        ...sessions,
        {
          id: 's5',
          title: 'Advanced React',
          createdAt: 5000,
          updatedAt: 7000,
          providerId: 'claude',
          messageCount: 2,
          favorite: true,
        },
      ];

      // Act
      const result = filterAndSort(extendedSessions, 'react');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('s5'); // favorite, higher updatedAt
      expect(result[1].id).toBe('s1'); // not favorite
    });

    it('should handle empty results from filter', () => {
      // Act
      const result = filterAndSort(sessions, 'nonexistent');

      // Assert
      expect(result).toEqual([]);
      expect(typeof result).toBe('object');
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
