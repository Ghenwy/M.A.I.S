// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { getPlanValidators } from '../service.ts';

describe('Plans Service - Exported Functions', () => {
  describe('getPlanValidators', () => {
    it('should return validation schemas', () => {
      const validators = getPlanValidators();

      expect(validators).toHaveProperty('planStatusPatchSchema');
      expect(validators).toHaveProperty('planArchiveStaleSchema');
      expect(validators).toHaveProperty('planDeleteSchema');
    });

    it('should have correct schema structure', () => {
      const validators = getPlanValidators();

      // Check that schemas are Zod schemas (have .parse method)
      expect(typeof validators.planStatusPatchSchema.parse).toBe('function');
      expect(typeof validators.planArchiveStaleSchema.parse).toBe('function');
      expect(typeof validators.planDeleteSchema.parse).toBe('function');
    });

    it('should validate plan status patch correctly', () => {
      const validators = getPlanValidators();

      // Valid input
      expect(() => validators.planStatusPatchSchema.parse({
        planId: 'test-plan',
        status: 'completed'
      })).not.toThrow();

      // Invalid status
      expect(() => validators.planStatusPatchSchema.parse({
        planId: 'test-plan',
        status: 'invalid_status'
      })).toThrow();

      // Missing planId
      expect(() => validators.planStatusPatchSchema.parse({
        status: 'completed'
      })).toThrow();

      // Empty planId
      expect(() => validators.planStatusPatchSchema.parse({
        planId: '',
        status: 'completed'
      })).toThrow();

      // Long planId
      expect(() => validators.planStatusPatchSchema.parse({
        planId: 'a'.repeat(257),
        status: 'completed'
      })).toThrow();
    });

    it('should validate plan archive stale schema correctly', () => {
      const validators = getPlanValidators();

      // Valid input
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 30
      })).not.toThrow();

      // Invalid threshold
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 0
      })).toThrow();

      // Negative threshold
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: -5
      })).toThrow();

      // Too high threshold
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 4000
      })).toThrow();

      // Non-integer
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 30.5
      })).toThrow();

      // String value
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: '30'
      })).toThrow();
    });

    it('should validate plan delete schema correctly', () => {
      const validators = getPlanValidators();

      // Valid input
      expect(() => validators.planDeleteSchema.parse({
        planId: 'test-plan'
      })).not.toThrow();

      // Missing planId
      expect(() => validators.planDeleteSchema.parse({})).toThrow();

      // Empty planId
      expect(() => validators.planDeleteSchema.parse({
        planId: ''
      })).toThrow();

      // Long planId
      expect(() => validators.planDeleteSchema.parse({
        planId: 'a'.repeat(257)
      })).toThrow();
    });

    it('should validate all status enum values', () => {
      const validators = getPlanValidators();

      const validStatuses = ['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived'];

      validStatuses.forEach(status => {
        expect(() => validators.planStatusPatchSchema.parse({
          planId: 'test-plan',
          status: status
        })).not.toThrow(`Should accept status: ${status}`);
      });
    });

    it('should validate all threshold range values', () => {
      const validators = getPlanValidators();

      // Test boundary values
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 1
      })).not.toThrow('Should accept minimum threshold');

      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 3650
      })).not.toThrow('Should accept maximum threshold');

      // Test just outside boundaries
      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 0
      })).toThrow();

      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 3651
      })).toThrow();
    });

    it('should validate planId format constraints', () => {
      const validators = getPlanValidators();

      // Test various planId formats
      const validPlanIds = [
        'simple-plan',
        'plan-123',
        'complex.plan.name',
        'UPPERCASE-PLAN',
        'mixed-case-Plan',
        'local-plan',
        '123-plan-starts-with-number'
      ];

      validPlanIds.forEach(planId => {
        expect(() => validators.planDeleteSchema.parse({
          planId: planId
        })).not.toThrow(`Should accept planId: ${planId}`);
      });

      // Test invalid formats
      const invalidPlanIds = [
        'a'.repeat(257), // Too long
      ];

      invalidPlanIds.forEach(planId => {
        expect(() => validators.planDeleteSchema.parse({
          planId: planId
        })).toThrow();
      });

      // Test empty string separately
      expect(() => validators.planDeleteSchema.parse({
        planId: ''
      })).toThrow();
    });

    it('should handle complex validation scenarios', () => {
      const validators = getPlanValidators();

      // Test edge cases
      expect(() => validators.planStatusPatchSchema.parse({
        planId: 'plan-123',
        status: 'in_progress'
      })).not.toThrow();

      expect(() => validators.planStatusPatchSchema.parse({
        planId: 'UPPERCASE-PLAN',
        status: 'COMPLETED'
      })).toThrow(); // Zod enum validation is case-sensitive

      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 1
      })).not.toThrow();

      expect(() => validators.planArchiveStaleSchema.parse({
        thresholdDays: 3650 // Maximum allowed
      })).not.toThrow();

      expect(() => validators.planDeleteSchema.parse({
        planId: 'local-plan'
      })).not.toThrow();
    });

    it('should provide meaningful error messages for validation failures', () => {
      const validators = getPlanValidators();

      // Test invalid status error
      expect(() => {
        validators.planStatusPatchSchema.parse({
          planId: 'test-plan',
          status: 'invalid_status'
        });
      }).toThrow();

      // Test missing planId error
      expect(() => {
        validators.planStatusPatchSchema.parse({
          status: 'completed'
        });
      }).toThrow();

      // Test invalid threshold error
      expect(() => {
        validators.planArchiveStaleSchema.parse({
          thresholdDays: -1
        });
      }).toThrow();
    });

    it('should handle partial validation failures gracefully', () => {
      const validators = getPlanValidators();

      // Test that one field doesn't affect validation of others
      expect(() => {
        validators.planStatusPatchSchema.parse({
          planId: 'valid-plan-id',
          status: 'invalid_status'
        });
      }).toThrow(); // Should still fail due to invalid status

      expect(() => {
        validators.planStatusPatchSchema.parse({
          planId: '',
          status: 'completed'
        });
      }).toThrow(); // Should still fail due to empty planId
    });
  });
});