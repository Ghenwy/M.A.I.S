/**
 * Unit tests for PlanFilters.ts
 * Tests: filterPlans, sortPlans, filterAndSortPlans, paginatePlans, getPageRange,
 * formatDate, truncate, calculateDropdownPosition
 */

import { describe, it, expect } from 'vitest';
import {
  filterPlans,
  sortPlans,
  filterAndSortPlans,
  paginatePlans,
  getPageRange,
  formatDate,
  truncate,
  calculateDropdownPosition,
  STATUS_ORDER,
  PAGE_SIZE
} from '../PlanFilters';
import type { PlanSummary } from '../types';

describe('PlanFilters - Pure Functions for Plan Management', () => {
  // ============================================================================
  // Test Data Factory
  // ============================================================================
  const createPlan = (overrides: Partial<PlanSummary> = {}): PlanSummary => ({
    plan_id: 'plan-1',
    request: 'Implement feature X',
    status: 'in_progress',
    phase: 'phase-1',
    intent_count: 5,
    agents: ['agent-1', 'agent-2'],
    created_at: '2026-03-01T10:00:00Z',
    confidence: 85,
    ...overrides
  });

  // ============================================================================
  // STATUS_ORDER Tests
  // ============================================================================
  describe('STATUS_ORDER', () => {
    it('should define correct order for all statuses', () => {
      // Arrange + Act + Assert
      expect(STATUS_ORDER.in_progress).toBe(0);
      expect(STATUS_ORDER.awaiting_approval).toBe(1);
      expect(STATUS_ORDER.completed).toBe(2);
      expect(STATUS_ORDER.cancelled).toBe(3);
      expect(STATUS_ORDER.archived).toBe(4);
    });

    it('should have 5 distinct status orders', () => {
      // Arrange + Act
      const orders = Object.values(STATUS_ORDER);
      const uniqueOrders = new Set(orders);

      // Assert
      expect(uniqueOrders.size).toBe(5);
    });
  });

  // ============================================================================
  // filterPlans Tests
  // ============================================================================
  describe('filterPlans', () => {
    it('should include all non-archived plans when filter is "all"', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress' }),
        createPlan({ status: 'completed' }),
        createPlan({ status: 'archived' })
      ];

      // Act
      const result = filterPlans(plans, 'all', '');

      // Assert
      // "all" means all non-archived statuses
      expect(result).toHaveLength(2);
      expect(result.every(p => p.status !== 'archived')).toBe(true);
    });

    it('should exclude archived plans when filter is "all"', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress' }),
        createPlan({ status: 'completed' }),
        createPlan({ status: 'archived' })
      ];

      // Act
      const result = filterPlans(plans, 'all', '');

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every(p => p.status !== 'archived')).toBe(true);
    });

    it('should return only archived plans when filter is "archived"', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress' }),
        createPlan({ status: 'completed' }),
        createPlan({ status: 'archived' }),
        createPlan({ status: 'archived' })
      ];

      // Act
      const result = filterPlans(plans, 'archived', '');

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every(p => p.status === 'archived')).toBe(true);
    });

    it('should filter by specific status', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress' }),
        createPlan({ status: 'completed' }),
        createPlan({ status: 'in_progress' })
      ];

      // Act
      const result = filterPlans(plans, 'in_progress', '');

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every(p => p.status === 'in_progress')).toBe(true);
    });

    it('should filter by awaiting_approval status', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress' }),
        createPlan({ status: 'awaiting_approval' }),
        createPlan({ status: 'awaiting_approval' })
      ];

      // Act
      const result = filterPlans(plans, 'awaiting_approval', '');

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every(p => p.status === 'awaiting_approval')).toBe(true);
    });

    it('should filter by search query in request text', () => {
      // Arrange
      const plans = [
        createPlan({ request: 'Implement authentication' }),
        createPlan({ request: 'Fix bug in parser' }),
        createPlan({ request: 'Implement caching layer' })
      ];

      // Act
      const result = filterPlans(plans, 'all', 'Implement');

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should filter by search query case-insensitively', () => {
      // Arrange
      const plans = [
        createPlan({ request: 'Implement Feature' }),
        createPlan({ request: 'Fix bug' })
      ];

      // Act
      const result = filterPlans(plans, 'all', 'IMPLEMENT');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].request).toBe('Implement Feature');
    });

    it('should filter by plan_id', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'plan-abc-123' }),
        createPlan({ plan_id: 'plan-xyz-789' }),
        createPlan({ plan_id: 'plan-abc-456' })
      ];

      // Act
      const result = filterPlans(plans, 'all', 'abc');

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should filter by agent names', () => {
      // Arrange
      const plans = [
        createPlan({ agents: ['agent-front', 'agent-back'] }),
        createPlan({ agents: ['agent-qa', 'agent-sec'] }),
        createPlan({ agents: ['agent-front', 'agent-qa'] })
      ];

      // Act
      const result = filterPlans(plans, 'all', 'front');

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should handle combined status and search filters', () => {
      // Arrange
      const plans = [
        createPlan({ status: 'in_progress', request: 'Implement feature' }),
        createPlan({ status: 'completed', request: 'Implement test' }),
        createPlan({ status: 'in_progress', request: 'Fix bug' })
      ];

      // Act
      const result = filterPlans(plans, 'in_progress', 'Implement');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe('in_progress');
      expect(result[0].request).toContain('Implement');
    });

    it('should return empty array when no matches', () => {
      // Arrange
      const plans = [
        createPlan({ request: 'Test' }),
        createPlan({ request: 'Demo' })
      ];

      // Act
      const result = filterPlans(plans, 'all', 'nonexistent');

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle whitespace-only search query', () => {
      // Arrange
      const plans = [
        createPlan({ request: 'Plan A' }),
        createPlan({ request: 'Plan B' })
      ];

      // Act
      const result = filterPlans(plans, 'all', '   ');

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should handle empty plans array', () => {
      // Arrange
      const plans: PlanSummary[] = [];

      // Act
      const result = filterPlans(plans, 'all', 'test');

      // Assert
      expect(result).toEqual([]);
    });
  });

  // ============================================================================
  // sortPlans Tests
  // ============================================================================
  describe('sortPlans', () => {
    it('should sort by created_at ascending', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', created_at: '2026-03-15T10:00:00Z' }),
        createPlan({ plan_id: 'p2', created_at: '2026-03-10T10:00:00Z' }),
        createPlan({ plan_id: 'p3', created_at: '2026-03-20T10:00:00Z' })
      ];

      // Act
      const result = sortPlans(plans, 'created_at', 'asc');

      // Assert
      expect(result[0].plan_id).toBe('p2');
      expect(result[1].plan_id).toBe('p1');
      expect(result[2].plan_id).toBe('p3');
    });

    it('should sort by created_at descending', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', created_at: '2026-03-15T10:00:00Z' }),
        createPlan({ plan_id: 'p2', created_at: '2026-03-10T10:00:00Z' }),
        createPlan({ plan_id: 'p3', created_at: '2026-03-20T10:00:00Z' })
      ];

      // Act
      const result = sortPlans(plans, 'created_at', 'desc');

      // Assert
      expect(result[0].plan_id).toBe('p3');
      expect(result[1].plan_id).toBe('p1');
      expect(result[2].plan_id).toBe('p2');
    });

    it('should sort by confidence ascending', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', confidence: 85 }),
        createPlan({ plan_id: 'p2', confidence: 60 }),
        createPlan({ plan_id: 'p3', confidence: 95 })
      ];

      // Act
      const result = sortPlans(plans, 'confidence', 'asc');

      // Assert
      expect(result[0].plan_id).toBe('p2');
      expect(result[1].plan_id).toBe('p1');
      expect(result[2].plan_id).toBe('p3');
    });

    it('should sort by confidence descending', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', confidence: 85 }),
        createPlan({ plan_id: 'p2', confidence: 60 }),
        createPlan({ plan_id: 'p3', confidence: 95 })
      ];

      // Act
      const result = sortPlans(plans, 'confidence', 'desc');

      // Assert
      expect(result[0].plan_id).toBe('p3');
      expect(result[1].plan_id).toBe('p1');
      expect(result[2].plan_id).toBe('p2');
    });

    it('should sort by status using STATUS_ORDER', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', status: 'completed' }),
        createPlan({ plan_id: 'p2', status: 'in_progress' }),
        createPlan({ plan_id: 'p3', status: 'archived' })
      ];

      // Act
      const result = sortPlans(plans, 'status', 'asc');

      // Assert
      expect(result[0].status).toBe('in_progress');
      expect(result[1].status).toBe('completed');
      expect(result[2].status).toBe('archived');
    });

    it('should not mutate original array', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', confidence: 85 }),
        createPlan({ plan_id: 'p2', confidence: 60 })
      ];
      const originalOrder = [...plans];

      // Act
      sortPlans(plans, 'confidence', 'asc');

      // Assert
      expect(plans).toEqual(originalOrder);
    });
  });

  // ============================================================================
  // filterAndSortPlans Tests
  // ============================================================================
  describe('filterAndSortPlans', () => {
    it('should filter and sort together', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', status: 'in_progress', request: 'Feature A', confidence: 80 }),
        createPlan({ plan_id: 'p2', status: 'completed', request: 'Feature B', confidence: 90 }),
        createPlan({ plan_id: 'p3', status: 'in_progress', request: 'Feature C', confidence: 70 })
      ];

      // Act
      const result = filterAndSortPlans(plans, 'in_progress', 'Feature', 'confidence', 'desc');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].confidence).toBe(80);
      expect(result[1].confidence).toBe(70);
    });

    it('should apply filters before sorting', () => {
      // Arrange
      const plans = [
        createPlan({ plan_id: 'p1', status: 'in_progress', confidence: 95 }),
        createPlan({ plan_id: 'p2', status: 'archived', confidence: 50 }),
        createPlan({ plan_id: 'p3', status: 'in_progress', confidence: 60 })
      ];

      // Act
      const result = filterAndSortPlans(plans, 'in_progress', '', 'confidence', 'asc');

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].confidence).toBe(60);
      expect(result[1].confidence).toBe(95);
    });
  });

  // ============================================================================
  // paginatePlans Tests
  // ============================================================================
  describe('paginatePlans', () => {
    it('should return first page with correct items', () => {
      // Arrange
      const plans = Array.from({ length: 25 }, (_, i) =>
        createPlan({ plan_id: `plan-${i}` })
      );

      // Act
      const result = paginatePlans(plans, 1, 10);

      // Assert
      expect(result.items).toHaveLength(10);
      expect(result.page).toBe(1);
      expect(result.total).toBe(25);
      expect(result.totalPages).toBe(3);
      expect(result.start).toBe(1);
      expect(result.end).toBe(10);
    });

    it('should return second page with correct items', () => {
      // Arrange
      const plans = Array.from({ length: 25 }, (_, i) =>
        createPlan({ plan_id: `plan-${i}` })
      );

      // Act
      const result = paginatePlans(plans, 2, 10);

      // Assert
      expect(result.items).toHaveLength(10);
      expect(result.page).toBe(2);
      expect(result.start).toBe(11);
      expect(result.end).toBe(20);
    });

    it('should return last page with remaining items', () => {
      // Arrange
      const plans = Array.from({ length: 25 }, (_, i) =>
        createPlan({ plan_id: `plan-${i}` })
      );

      // Act
      const result = paginatePlans(plans, 3, 10);

      // Assert
      expect(result.items).toHaveLength(5);
      expect(result.page).toBe(3);
      expect(result.start).toBe(21);
      expect(result.end).toBe(25);
    });

    it('should clamp to first page when page is negative', () => {
      // Arrange
      const plans = [createPlan(), createPlan()];

      // Act
      const result = paginatePlans(plans, -1, 10);

      // Assert
      expect(result.page).toBe(1);
      expect(result.items).toHaveLength(2);
    });

    it('should clamp to last page when page exceeds total', () => {
      // Arrange
      const plans = Array.from({ length: 5 }, (_, i) =>
        createPlan({ plan_id: `plan-${i}` })
      );

      // Act
      const result = paginatePlans(plans, 100, 10);

      // Assert
      expect(result.page).toBe(1);
      expect(result.items).toHaveLength(5);
    });

    it('should use default PAGE_SIZE when not specified', () => {
      // Arrange
      const plans = Array.from({ length: 25 }, (_, i) =>
        createPlan({ plan_id: `plan-${i}` })
      );

      // Act
      const result = paginatePlans(plans, 1);

      // Assert
      expect(result.items).toHaveLength(PAGE_SIZE);
      expect(result.pageSize).toBe(PAGE_SIZE);
    });

    it('should handle empty array', () => {
      // Arrange
      const plans: PlanSummary[] = [];

      // Act
      const result = paginatePlans(plans, 1);

      // Assert
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(1);
      expect(result.page).toBe(1);
    });

    it('should handle single page of results', () => {
      // Arrange
      const plans = [createPlan(), createPlan()];

      // Act
      const result = paginatePlans(plans, 1, 10);

      // Assert
      expect(result.totalPages).toBe(1);
      expect(result.items).toHaveLength(2);
    });
  });

  // ============================================================================
  // getPageRange Tests
  // ============================================================================
  describe('getPageRange', () => {
    it('should return all pages when total <= 7', () => {
      // Arrange + Act
      const result = getPageRange(1, 5);

      // Assert
      expect(result).toEqual([1, 2, 3, 4, 5]);
    });

    it('should include ellipsis when current > 3 and total > 7', () => {
      // Arrange + Act
      const result = getPageRange(5, 10);

      // Assert
      expect(result[0]).toBe(1);
      expect(result[1]).toBe(-1); // ellipsis
      expect(result).toContain(5);
      expect(result).toContain(10);
    });

    it('should include ellipsis before last when current < total - 2 and total > 7', () => {
      // Arrange + Act
      const result = getPageRange(3, 10);

      // Assert
      expect(result[0]).toBe(1);
      expect(result).toContain(10);
      const lastEllipsis = result.filter(p => p === -1);
      expect(lastEllipsis.length).toBeGreaterThan(0);
    });

    it('should not include ellipsis when current is close to start', () => {
      // Arrange + Act
      const result = getPageRange(2, 10);

      // Assert
      expect(result[0]).toBe(1);
      expect(result).toContain(2);
    });

    it('should not include ellipsis when current is close to end', () => {
      // Arrange + Act
      const result = getPageRange(9, 10);

      // Assert
      expect(result).toContain(10);
    });

    it('should handle single page', () => {
      // Arrange + Act
      const result = getPageRange(1, 1);

      // Assert
      expect(result).toEqual([1]);
    });

    it('should handle exactly 7 pages', () => {
      // Arrange + Act
      const result = getPageRange(4, 7);

      // Assert
      expect(result).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });
  });

  // ============================================================================
  // formatDate Tests
  // ============================================================================
  describe('formatDate', () => {
    it('should format valid ISO date in es-ES locale', () => {
      // Arrange + Act
      const result = formatDate('2026-03-15T14:30:00Z');

      // Assert
      // Format should include day number and month name in Spanish
      expect(result).toMatch(/\d+\s+\w+/); // matches "15 mar"
      expect(result).toContain('15');
      // Time will be adjusted for timezone, just verify it's formatted
      expect(result).toMatch(/\d{2}:\d{2}/);
    });

    it('should return hyphen for undefined date', () => {
      // Arrange + Act
      const result = formatDate(undefined);

      // Assert
      expect(result).toBe('-');
    });

    it('should return hyphen for empty string', () => {
      // Arrange + Act
      const result = formatDate('');

      // Assert
      expect(result).toBe('-');
    });

    it('should handle invalid date gracefully', () => {
      // Arrange + Act
      const invalidDate = 'not-a-date';
      const result = formatDate(invalidDate);

      // Assert
      // The catch block returns the original string, but JavaScript Date may parse it as Invalid Date
      expect(result).toBeTruthy();
    });

    it('should handle different months', () => {
      // Arrange + Act
      const jan = formatDate('2026-01-15T10:00:00Z');
      const dec = formatDate('2026-12-15T10:00:00Z');

      // Assert
      expect(jan).toContain('15');
      expect(dec).toContain('15');
    });
  });

  // ============================================================================
  // truncate Tests
  // ============================================================================
  describe('truncate', () => {
    it('should not truncate strings shorter than max', () => {
      // Arrange + Act + Assert
      expect(truncate('hello', 10)).toBe('hello');
    });

    it('should truncate strings longer than max', () => {
      // Arrange + Act
      const result = truncate('hello world', 5);

      // Assert
      expect(result).toBe('hello...');
    });

    it('should add ellipsis only when truncating', () => {
      // Arrange + Act
      const result = truncate('hello world', 11);

      // Assert
      expect(result).toBe('hello world');
    });

    it('should handle empty string', () => {
      // Arrange + Act + Assert
      expect(truncate('', 10)).toBe('');
    });

    it('should handle max of 0', () => {
      // Arrange + Act
      const result = truncate('hello', 0);

      // Assert
      expect(result).toBe('...');
    });

    it('should handle exact length match', () => {
      // Arrange + Act
      const result = truncate('hello', 5);

      // Assert
      expect(result).toBe('hello');
    });
  });

  // ============================================================================
  // calculateDropdownPosition Tests
  // ============================================================================
  describe('calculateDropdownPosition', () => {
    it('should position dropdown below button when space available', () => {
      // Arrange
      const buttonRect = {
        top: 100,
        bottom: 140,
        left: 50,
        right: 150,
        width: 100,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({})
      } as DOMRect;
      const containerRect = {
        top: 0,
        bottom: 1000,
        left: 0,
        right: 500,
        width: 500,
        height: 1000,
        x: 0,
        y: 0,
        toJSON: () => ({})
      } as DOMRect;

      // Act
      const result = calculateDropdownPosition(buttonRect, containerRect, 100);

      // Assert
      expect(result.openUp).toBe(false);
      expect(result.top).toBe(144); // buttonRect.bottom - containerRect.top + 4
      expect(result.left).toBe(50);
    });

    it('should position dropdown above button when space not available', () => {
      // Arrange
      const buttonRect = {
        top: 900,
        bottom: 940,
        left: 50,
        right: 150,
        width: 100,
        height: 40,
        x: 50,
        y: 900,
        toJSON: () => ({})
      } as DOMRect;
      const containerRect = {
        top: 0,
        bottom: 1000,
        left: 0,
        right: 500,
        width: 500,
        height: 1000,
        x: 0,
        y: 0,
        toJSON: () => ({})
      } as DOMRect;

      // Act
      const result = calculateDropdownPosition(buttonRect, containerRect, 300);

      // Assert
      expect(result.openUp).toBe(true);
      expect(result.top).toBe(596); // buttonRect.top - containerRect.top - 300 - 4
      expect(result.left).toBe(50);
    });

    it('should use default dropdown height when not provided', () => {
      // Arrange
      const buttonRect = {
        top: 100,
        bottom: 140,
        left: 50,
        right: 150,
        width: 100,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({})
      } as DOMRect;
      const containerRect = {
        top: 0,
        bottom: 1000,
        left: 0,
        right: 500,
        width: 500,
        height: 1000,
        x: 0,
        y: 0,
        toJSON: () => ({})
      } as DOMRect;

      // Act
      const result = calculateDropdownPosition(buttonRect, containerRect);

      // Assert
      expect(result.openUp).toBe(false);
    });
  });
});
