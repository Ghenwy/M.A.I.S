// @vitest-environment jsdom
/**
 * usePlans.test.ts
 * Tests for usePlans domain module (plan list operations).
 * BDD/AAA pattern: each test has distinct setup, invocation, and assertions.
 *
 * NOTE: usePlans.ts itself uses Svelte 5 runes ($state, $effect) which are
 * compiler-level transforms that do NOT run in plain JavaScript context.
 * Instead, we test the pure functions from the domain/plans module that
 * usePlans depends on. These are the core business logic functions.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { PlanSummary } from '../../../domain/plans/index.js';
import {
  changePlanStatus,
  archiveStalePlans,
  deletePlan,
  updateLocalPlanStatus,
  removeLocalPlan,
} from '../../../domain/plans/index.js';

// ===========================================================================
// Mock setup for fetch API
// ===========================================================================

vi.stubGlobal('fetch', vi.fn());

// ===========================================================================
// Test helpers
// ===========================================================================

function createMockPlan(overrides?: Partial<PlanSummary>): PlanSummary {
  return {
    plan_id: 'plan-001',
    request: 'Build feature X',
    status: 'in_progress',
    phase: 'execution',
    intent_count: 5,
    agents: ['agent-1', 'agent-2'],
    created_at: '2026-03-01T00:00:00Z',
    confidence: 0.85,
    ...overrides,
  };
}

// ===========================================================================
// Test Suite
// ===========================================================================

describe('Domain: Plan API operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('changePlanStatus', () => {
    it('should make PATCH request to /api/plan/status', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      await changePlanStatus('plan-123', 'completed');

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/plan/status',
        expect.objectContaining({
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should handle successful status change', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true, plan_id: 'p1', status: 'completed' }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await changePlanStatus('p1', 'completed');

      // Assert
      expect(result.ok).toBe(true);
    });

    it('should handle failed HTTP response', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: vi.fn().mockResolvedValue({}),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await changePlanStatus('p1', 'completed');

      // Assert
      expect(result.ok).toBe(false);
    });
  });

  describe('archiveStalePlans', () => {
    it('should make POST request to /api/plan/archive-stale', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true, archived: 5 }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      await archiveStalePlans(30);

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/plan/archive-stale',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should return archive count on success', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true, archived: 5 }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await archiveStalePlans(30);

      // Assert
      expect(result.ok).toBe(true);
      expect(result.archived).toBe(5);
    });

    it('should handle HTTP error response', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockResolvedValue({}),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await archiveStalePlans(30);

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('deletePlan', () => {
    it('should make DELETE request to /api/plan/delete', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      await deletePlan('plan-xyz');

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/plan/delete',
        expect.objectContaining({
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should return success on deletion', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await deletePlan('plan-abc');

      // Assert
      expect(result.ok).toBe(true);
    });

    it('should handle deletion failure', async () => {
      // Arrange
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockResolvedValue({}),
      });
      vi.stubGlobal('fetch', mockFetch);

      // Act
      const result = await deletePlan('plan-notfound');

      // Assert
      expect(result.ok).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('updateLocalPlanStatus', () => {
    it('should update matching plan status', () => {
      // Arrange
      const plans = [
        createMockPlan({ plan_id: 'p1', status: 'in_progress' }),
        createMockPlan({ plan_id: 'p2', status: 'in_progress' }),
      ];

      // Act
      const result = updateLocalPlanStatus(plans, 'p1', 'completed');

      // Assert
      expect(result[0].status).toBe('completed');
      expect(result[1].status).toBe('in_progress');
    });

    it('should not mutate original array', () => {
      // Arrange
      const plans = [createMockPlan({ plan_id: 'p1' })];
      const originalStatus = plans[0].status;

      // Act
      const result = updateLocalPlanStatus(plans, 'p1', 'archived');

      // Assert
      expect(plans[0].status).toBe(originalStatus);
      expect(result[0].status).toBe('archived');
    });

    it('should return empty array when given empty list', () => {
      // Act
      const result = updateLocalPlanStatus([], 'any-id', 'completed');

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('removeLocalPlan', () => {
    it('should remove plan by id', () => {
      // Arrange
      const plans = [
        createMockPlan({ plan_id: 'p1' }),
        createMockPlan({ plan_id: 'p2' }),
        createMockPlan({ plan_id: 'p3' }),
      ];

      // Act
      const result = removeLocalPlan(plans, 'p2');

      // Assert
      expect(result.length).toBe(2);
      expect(result.some(p => p.plan_id === 'p2')).toBe(false);
    });

    it('should not mutate original array', () => {
      // Arrange
      const plans = [createMockPlan({ plan_id: 'p1' })];
      const originalLength = plans.length;

      // Act
      const result = removeLocalPlan(plans, 'p1');

      // Assert
      expect(plans.length).toBe(originalLength);
      expect(result.length).toBe(0);
    });

    it('should not remove plans that do not match id', () => {
      // Arrange
      const plans = [createMockPlan({ plan_id: 'p1' })];

      // Act
      const result = removeLocalPlan(plans, 'nonexistent');

      // Assert
      expect(result.length).toBe(1);
      expect(result[0].plan_id).toBe('p1');
    });

    it('should handle empty list', () => {
      // Act
      const result = removeLocalPlan([], 'any-id');

      // Assert
      expect(result.length).toBe(0);
    });
  });
});
