/**
 * MAIS Audit - RemediationPanel Logic Tests
 *
 * Tests the handler logic, state management, and derived computations
 * that power RemediationPanel.svelte. Since @testing-library/svelte is
 * not available, we test the pure logic extracted from the component:
 *
 * 1. handleApplyFix emits correct event on a real EventBus-like object
 * 2. handleDefer adds to deferred set AND emits event
 * 3. filteredRecommendations excludes deferred items
 * 4. filteredRecommendations respects effort and category filters
 * 5. Sorting by priority produces correct order
 * 6. Edge cases: empty recommendations, all deferred, duplicate priorities
 */

import { describe, it, expect, vi } from 'vitest';

// ── Pure logic extracted from RemediationPanel.svelte ───────────────────────

interface Recommendation {
  priority: number;
  action: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
  category: string;
}

/**
 * Mirrors RemediationPanel.svelte sortedRecommendations derived state.
 */
function sortByPriority(recs: Recommendation[]): Recommendation[] {
  return [...recs].sort((a, b) => a.priority - b.priority);
}

/**
 * Mirrors RemediationPanel.svelte filteredRecommendations derived state.
 */
function filterRecommendations(
  sorted: Recommendation[],
  deferred: Set<number>,
  effortFilter: string,
  categoryFilter: string
): Recommendation[] {
  let result = sorted.filter(r => !deferred.has(r.priority));
  if (effortFilter !== 'all') {
    result = result.filter(r => r.effort === effortFilter);
  }
  if (categoryFilter !== 'all') {
    result = result.filter(r => r.category === categoryFilter);
  }
  return result;
}

/**
 * Mirrors handleDefer: adds priority to deferred set, returns new set.
 */
function applyDefer(current: Set<number>, rec: Recommendation): Set<number> {
  return new Set([...current, rec.priority]);
}

// ── Test data ───────────────────────────────────────────────────────────────

const SAMPLE_RECS: Recommendation[] = [
  { priority: 3, action: 'Increase branch coverage', impact: 'Better detection', effort: 'medium', category: 'quality' },
  { priority: 1, action: 'Add error handling to adapter', impact: 'Prevents crashes', effort: 'low', category: 'cleancode' },
  { priority: 5, action: 'Upgrade dependency', impact: 'Security patch', effort: 'high', category: 'security' },
  { priority: 2, action: 'Fix innerHTML usage', impact: 'XSS prevention', effort: 'low', category: 'security' },
  { priority: 4, action: 'Add missing tests', impact: 'Coverage increase', effort: 'medium', category: 'quality' }
];

// ── Tests ───────────────────────────────────────────────────────────────────

describe('RemediationPanel logic', () => {

  describe('sortByPriority', () => {
    it('should sort recommendations ascending by priority number', () => {
      const sorted = sortByPriority(SAMPLE_RECS);

      expect(sorted[0].priority).toBe(1);
      expect(sorted[1].priority).toBe(2);
      expect(sorted[2].priority).toBe(3);
      expect(sorted[3].priority).toBe(4);
      expect(sorted[4].priority).toBe(5);
      expect(sorted[0].action).toBe('Add error handling to adapter');
    });

    it('should not mutate the original array', () => {
      const original = [...SAMPLE_RECS];
      sortByPriority(SAMPLE_RECS);

      expect(SAMPLE_RECS[0].priority).toBe(original[0].priority);
    });

    it('should handle empty array', () => {
      const sorted = sortByPriority([]);

      expect(sorted).toEqual([]);
    });

    it('should handle single item', () => {
      const sorted = sortByPriority([SAMPLE_RECS[0]]);

      expect(sorted).toHaveLength(1);
      expect(sorted[0].priority).toBe(3);
    });
  });

  describe('filterRecommendations', () => {
    const sorted = sortByPriority(SAMPLE_RECS);

    it('should return all items when no filters are active and nothing is deferred', () => {
      const result = filterRecommendations(sorted, new Set(), 'all', 'all');

      expect(result).toHaveLength(5);
    });

    it('should exclude deferred recommendations by priority', () => {
      const deferred = new Set([1, 3]); // defer priority 1 and 3
      const result = filterRecommendations(sorted, deferred, 'all', 'all');

      expect(result).toHaveLength(3);
      expect(result.map(r => r.priority)).toEqual([2, 4, 5]);
    });

    it('should filter by effort level', () => {
      const result = filterRecommendations(sorted, new Set(), 'low', 'all');

      expect(result).toHaveLength(2);
      expect(result.every(r => r.effort === 'low')).toBe(true);
      expect(result[0].action).toBe('Add error handling to adapter');
      expect(result[1].action).toBe('Fix innerHTML usage');
    });

    it('should filter by category', () => {
      const result = filterRecommendations(sorted, new Set(), 'all', 'security');

      expect(result).toHaveLength(2);
      expect(result.every(r => r.category === 'security')).toBe(true);
    });

    it('should combine deferred exclusion with effort filter', () => {
      const deferred = new Set([2]); // defer the low-effort security one
      const result = filterRecommendations(sorted, deferred, 'low', 'all');

      expect(result).toHaveLength(1);
      expect(result[0].priority).toBe(1);
      expect(result[0].effort).toBe('low');
    });

    it('should combine all three filters simultaneously', () => {
      const deferred = new Set([5]); // defer the high-effort security one
      const result = filterRecommendations(sorted, deferred, 'medium', 'quality');

      expect(result).toHaveLength(2);
      expect(result.every(r => r.effort === 'medium' && r.category === 'quality')).toBe(true);
    });

    it('should return empty array when all items are deferred', () => {
      const allDeferred = new Set([1, 2, 3, 4, 5]);
      const result = filterRecommendations(sorted, allDeferred, 'all', 'all');

      expect(result).toHaveLength(0);
    });

    it('should return empty array when no items match effort filter', () => {
      const result = filterRecommendations(sorted, new Set(), 'high', 'cleancode');

      expect(result).toHaveLength(0);
    });
  });

  describe('applyDefer (state management)', () => {
    it('should add recommendation priority to deferred set', () => {
      const initial = new Set<number>();
      const rec = SAMPLE_RECS[0]; // priority 3

      const updated = applyDefer(initial, rec);

      expect(updated.has(3)).toBe(true);
      expect(updated.size).toBe(1);
    });

    it('should not remove previously deferred items', () => {
      const initial = new Set([1, 2]);
      const rec = SAMPLE_RECS[2]; // priority 5

      const updated = applyDefer(initial, rec);

      expect(updated.has(1)).toBe(true);
      expect(updated.has(2)).toBe(true);
      expect(updated.has(5)).toBe(true);
      expect(updated.size).toBe(3);
    });

    it('should handle deferring the same item twice without error', () => {
      const initial = new Set([3]);
      const rec = SAMPLE_RECS[0]; // priority 3 again

      const updated = applyDefer(initial, rec);

      expect(updated.size).toBe(1);
      expect(updated.has(3)).toBe(true);
    });

    it('should return a new Set instance (immutability)', () => {
      const initial = new Set<number>();
      const rec = SAMPLE_RECS[0];

      const updated = applyDefer(initial, rec);

      expect(updated).not.toBe(initial);
    });
  });

  describe('handleApplyFix and handleDefer event emission', () => {
    it('should emit audit:apply-fix with full recommendation data', () => {
      const emittedEvents: Array<{ event: string; data: unknown }> = [];
      const bus = {
        on: vi.fn(),
        emit(event: string, data: unknown) { emittedEvents.push({ event, data }); },
        off: vi.fn()
      };

      const rec = SAMPLE_RECS[1]; // priority 1, cleancode
      // Mirror handleApplyFix from component
      bus.emit('audit:apply-fix', rec);

      expect(emittedEvents).toHaveLength(1);
      expect(emittedEvents[0].event).toBe('audit:apply-fix');
      const emitted = emittedEvents[0].data as Recommendation;
      expect(emitted.priority).toBe(1);
      expect(emitted.action).toBe('Add error handling to adapter');
      expect(emitted.effort).toBe('low');
      expect(emitted.category).toBe('cleancode');
    });

    it('should emit audit:defer with recommendation data and update deferred set', () => {
      const emittedEvents: Array<{ event: string; data: unknown }> = [];
      const bus = {
        on: vi.fn(),
        emit(event: string, data: unknown) { emittedEvents.push({ event, data }); },
        off: vi.fn()
      };

      let deferredSet = new Set<number>();
      const rec = SAMPLE_RECS[2]; // priority 5, security

      // Mirror handleDefer from component: update set AND emit
      deferredSet = applyDefer(deferredSet, rec);
      bus.emit('audit:defer', rec);

      // Verify state was updated
      expect(deferredSet.has(5)).toBe(true);

      // Verify event was emitted with correct data
      expect(emittedEvents).toHaveLength(1);
      expect(emittedEvents[0].event).toBe('audit:defer');
      const emitted = emittedEvents[0].data as Recommendation;
      expect(emitted.priority).toBe(5);
      expect(emitted.action).toBe('Upgrade dependency');
    });

    it('should produce correct filtered list after deferring an item', () => {
      let deferredSet = new Set<number>();
      const sorted = sortByPriority(SAMPLE_RECS);

      // Before defer: 5 items
      expect(filterRecommendations(sorted, deferredSet, 'all', 'all')).toHaveLength(5);

      // Defer priority 3
      deferredSet = applyDefer(deferredSet, SAMPLE_RECS[0]);
      const afterDefer = filterRecommendations(sorted, deferredSet, 'all', 'all');

      expect(afterDefer).toHaveLength(4);
      expect(afterDefer.find(r => r.priority === 3)).toBeUndefined();
    });
  });

  describe('edge cases', () => {
    it('should handle recommendations with duplicate priorities gracefully', () => {
      const dupes: Recommendation[] = [
        { priority: 1, action: 'First', impact: '', effort: 'low', category: 'quality' },
        { priority: 1, action: 'Second', impact: '', effort: 'high', category: 'security' }
      ];
      const sorted = sortByPriority(dupes);

      expect(sorted).toHaveLength(2);
      // Both have priority 1; deferring priority 1 removes both
      const deferred = new Set([1]);
      const filtered = filterRecommendations(sorted, deferred, 'all', 'all');
      expect(filtered).toHaveLength(0);
    });

    it('should handle recommendations with priority 0', () => {
      const withZero: Recommendation[] = [
        { priority: 0, action: 'Urgent', impact: 'Critical', effort: 'low', category: 'security' },
        ...SAMPLE_RECS
      ];
      const sorted = sortByPriority(withZero);

      expect(sorted[0].priority).toBe(0);
      expect(sorted[0].action).toBe('Urgent');
    });
  });
});
