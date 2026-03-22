/**
 * Unit tests for FindingMapper.ts
 * Tests: calculateRingOffset, getHealthColor, getHealthLabel, getGradeColor,
 * and mapping functions (mapHealthResponse, mapProfilesResponse, mapTopViolations, mapTrendResponse)
 */

import { describe, it, expect } from 'vitest';
import {
  calculateRingOffset,
  getHealthColor,
  getHealthLabel,
  getGradeColor,
  mapHealthResponse,
  mapProfilesResponse,
  mapTopViolations,
  mapTrendResponse,
  RING_CIRCUMFERENCE,
  RING_SIZE,
  RING_STROKE,
  RING_RADIUS
} from '../FindingMapper';
import type { HealthScore, ProfileSummary, ViolationRule } from '../types';

describe('FindingMapper - SVG Ring & Colors', () => {
  // ============================================================================
  // Ring Constants Tests
  // ============================================================================
  describe('Ring constants', () => {
    it('should define RING_SIZE as 140', () => {
      // Arrange + Act + Assert
      expect(RING_SIZE).toBe(140);
    });

    it('should define RING_STROKE as 10', () => {
      // Arrange + Act + Assert
      expect(RING_STROKE).toBe(10);
    });

    it('should calculate RING_RADIUS correctly', () => {
      // Arrange
      const expectedRadius = (RING_SIZE - RING_STROKE) / 2;

      // Act + Assert
      expect(RING_RADIUS).toBe(expectedRadius);
      expect(RING_RADIUS).toBe(65);
    });

    it('should calculate RING_CIRCUMFERENCE correctly', () => {
      // Arrange
      const expectedCircumference = 2 * Math.PI * RING_RADIUS;

      // Act + Assert
      expect(RING_CIRCUMFERENCE).toBeCloseTo(expectedCircumference);
      expect(RING_CIRCUMFERENCE).toBeCloseTo(408.407, 2);
    });
  });

  // ============================================================================
  // calculateRingOffset Tests
  // ============================================================================
  describe('calculateRingOffset', () => {
    it('should return full circumference when score is 0', () => {
      // Arrange + Act
      const offset = calculateRingOffset(0);

      // Assert
      expect(offset).toBeCloseTo(RING_CIRCUMFERENCE);
    });

    it('should return 0 when score is 100', () => {
      // Arrange + Act
      const offset = calculateRingOffset(100);

      // Assert
      expect(offset).toBeCloseTo(0);
    });

    it('should return half circumference when score is 50', () => {
      // Arrange + Act
      const offset = calculateRingOffset(50);

      // Assert
      expect(offset).toBeCloseTo(RING_CIRCUMFERENCE / 2);
    });

    it('should return quarter circumference when score is 75', () => {
      // Arrange + Act
      const offset = calculateRingOffset(75);

      // Assert
      expect(offset).toBeCloseTo(RING_CIRCUMFERENCE / 4);
    });

    it('should return three-quarter circumference when score is 25', () => {
      // Arrange + Act
      const offset = calculateRingOffset(25);

      // Assert
      expect(offset).toBeCloseTo((RING_CIRCUMFERENCE * 3) / 4);
    });

    it('should decrease monotonically with increasing score', () => {
      // Arrange
      const scores = [0, 25, 50, 75, 100];

      // Act
      const offsets = scores.map(s => calculateRingOffset(s));

      // Assert
      for (let i = 0; i < offsets.length - 1; i++) {
        expect(offsets[i]).toBeGreaterThan(offsets[i + 1]);
      }
    });

    it('should handle decimal scores', () => {
      // Arrange + Act
      const offset = calculateRingOffset(33.5);

      // Assert
      expect(offset).toBeGreaterThan(0);
      expect(offset).toBeLessThan(RING_CIRCUMFERENCE);
    });
  });

  // ============================================================================
  // getHealthColor Tests
  // ============================================================================
  describe('getHealthColor', () => {
    it('should return green for score >= 90', () => {
      // Arrange + Act + Assert
      expect(getHealthColor(90)).toBe('#32CD32');
      expect(getHealthColor(95)).toBe('#32CD32');
      expect(getHealthColor(100)).toBe('#32CD32');
    });

    it('should return lime for score >= 75 and < 90', () => {
      // Arrange + Act + Assert
      expect(getHealthColor(75)).toBe('#7FFF00');
      expect(getHealthColor(80)).toBe('#7FFF00');
      expect(getHealthColor(89)).toBe('#7FFF00');
    });

    it('should return amber for score >= 50 and < 75', () => {
      // Arrange + Act + Assert
      expect(getHealthColor(50)).toBe('#FFCC44');
      expect(getHealthColor(60)).toBe('#FFCC44');
      expect(getHealthColor(74)).toBe('#FFCC44');
    });

    it('should return orange for score >= 25 and < 50', () => {
      // Arrange + Act + Assert
      expect(getHealthColor(25)).toBe('#F97316');
      expect(getHealthColor(30)).toBe('#F97316');
      expect(getHealthColor(49)).toBe('#F97316');
    });

    it('should return error red for score < 25', () => {
      // Arrange + Act + Assert
      expect(getHealthColor(0)).toBe('#E63946');
      expect(getHealthColor(24)).toBe('#E63946');
      expect(getHealthColor(1)).toBe('#E63946');
    });

    it('should handle boundary scores correctly', () => {
      // Arrange + Act + Assert
      // Score 90: green (>= 90)
      expect(getHealthColor(90)).toBe('#32CD32');
      // Score 89.9: lime (< 90 but >= 75)
      expect(getHealthColor(89.9)).toBe('#7FFF00');
      // Score 75: lime (>= 75)
      expect(getHealthColor(75)).toBe('#7FFF00');
      // Score 74.9: amber (< 75 but >= 50)
      expect(getHealthColor(74.9)).toBe('#FFCC44');
      // Score 50: amber (>= 50)
      expect(getHealthColor(50)).toBe('#FFCC44');
      // Score 49.9: orange (< 50 but >= 25)
      expect(getHealthColor(49.9)).toBe('#F97316');
      // Score 25: orange (>= 25)
      expect(getHealthColor(25)).toBe('#F97316');
      // Score 24.9: error red (< 25)
      expect(getHealthColor(24.9)).toBe('#E63946');
    });
  });

  // ============================================================================
  // getHealthLabel Tests
  // ============================================================================
  describe('getHealthLabel', () => {
    it('should return Elite for score >= 90', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(90)).toBe('Elite');
      expect(getHealthLabel(100)).toBe('Elite');
    });

    it('should return Fuerte for score >= 75 and < 90', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(75)).toBe('Fuerte');
      expect(getHealthLabel(80)).toBe('Fuerte');
      expect(getHealthLabel(89)).toBe('Fuerte');
    });

    it('should return Desarrollo for score >= 50 and < 75', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(50)).toBe('Desarrollo');
      expect(getHealthLabel(60)).toBe('Desarrollo');
      expect(getHealthLabel(74)).toBe('Desarrollo');
    });

    it('should return Critico for score >= 25 and < 50', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(25)).toBe('Critico');
      expect(getHealthLabel(30)).toBe('Critico');
      expect(getHealthLabel(49)).toBe('Critico');
    });

    it('should return Alerta for score < 25', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(0)).toBe('Alerta');
      expect(getHealthLabel(24)).toBe('Alerta');
      expect(getHealthLabel(10)).toBe('Alerta');
    });

    it('should handle boundary scores with correct labels', () => {
      // Arrange + Act + Assert
      expect(getHealthLabel(90)).toBe('Elite');
      expect(getHealthLabel(89.9)).toBe('Fuerte');
      expect(getHealthLabel(75)).toBe('Fuerte');
      expect(getHealthLabel(74.9)).toBe('Desarrollo');
      expect(getHealthLabel(50)).toBe('Desarrollo');
      expect(getHealthLabel(49.9)).toBe('Critico');
      expect(getHealthLabel(25)).toBe('Critico');
      expect(getHealthLabel(24.9)).toBe('Alerta');
    });
  });

  // ============================================================================
  // getGradeColor Tests
  // ============================================================================
  describe('getGradeColor', () => {
    it('should return green for grade A', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('A')).toBe('var(--mais-green)');
    });

    it('should return lime for grade B', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('B')).toBe('var(--mais-lime)');
    });

    it('should return amber for grade C', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('C')).toBe('var(--mais-amber)');
    });

    it('should return orange for grade D', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('D')).toBe('var(--mais-orange)');
    });

    it('should return error for grade F', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('F')).toBe('var(--os-error)');
    });

    it('should return muted text for unknown grade', () => {
      // Arrange + Act + Assert
      expect(getGradeColor('Z')).toBe('var(--os-text-muted)');
      expect(getGradeColor('unknown')).toBe('var(--os-text-muted)');
      expect(getGradeColor('')).toBe('var(--os-text-muted)');
    });
  });

  // ============================================================================
  // mapHealthResponse Tests
  // ============================================================================
  describe('mapHealthResponse', () => {
    it('should return HealthScore when valid data is provided', () => {
      // Arrange
      const data: HealthScore = {
        score: 85,
        grade: 'B',
        dimensions: {
          profileCoverage: 90,
          enrichmentLevel: 75,
          violationRate: 20,
          agentCompliance: 95
        }
      };

      // Act
      const result = mapHealthResponse(data);

      // Assert
      expect(result).toEqual(data);
    });

    it('should return null when data is null', () => {
      // Arrange + Act
      const result = mapHealthResponse(null);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when data is undefined', () => {
      // Arrange + Act
      const result = mapHealthResponse(undefined);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when data is not an object', () => {
      // Arrange + Act + Assert
      expect(mapHealthResponse('string')).toBeNull();
      expect(mapHealthResponse(123)).toBeNull();
      expect(mapHealthResponse(true)).toBeNull();
    });
  });

  // ============================================================================
  // mapProfilesResponse Tests
  // ============================================================================
  describe('mapProfilesResponse', () => {
    it('should extract and return profiles array when present', () => {
      // Arrange
      const profiles: ProfileSummary[] = [
        {
          id: 'profile-1',
          version: '1.0',
          tier: 'master',
          completeness_score: 95,
          anti_patterns_count: 2,
          last_verified: '2026-03-15T10:00:00Z'
        }
      ];
      const data = { profiles };

      // Act
      const result = mapProfilesResponse(data);

      // Assert
      expect(result).toEqual(profiles);
      expect(result).toHaveLength(1);
    });

    it('should return empty array when profiles is missing', () => {
      // Arrange + Act
      const result = mapProfilesResponse({});

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is null', () => {
      // Arrange + Act
      const result = mapProfilesResponse(null);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is undefined', () => {
      // Arrange + Act
      const result = mapProfilesResponse(undefined);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is not an object', () => {
      // Arrange + Act + Assert
      expect(mapProfilesResponse('string')).toEqual([]);
      expect(mapProfilesResponse(123)).toEqual([]);
      expect(mapProfilesResponse([])).toEqual([]);
    });

    it('should handle multiple profiles', () => {
      // Arrange
      const profiles: ProfileSummary[] = [
        { id: 'p1', version: '1.0', tier: 'master', completeness_score: 90, anti_patterns_count: 1, last_verified: '2026-03-15T10:00:00Z' },
        { id: 'p2', version: '1.0', tier: 'diamond', completeness_score: 85, anti_patterns_count: 3, last_verified: '2026-03-14T10:00:00Z' }
      ];
      const data = { profiles };

      // Act
      const result = mapProfilesResponse(data);

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('p1');
      expect(result[1].id).toBe('p2');
    });
  });

  // ============================================================================
  // mapTopViolations Tests
  // ============================================================================
  describe('mapTopViolations', () => {
    it('should return top 5 violations from byRule array', () => {
      // Arrange
      const violations: ViolationRule[] = Array.from({ length: 10 }, (_, i) => ({
        rule_id: `rule-${i}`,
        count: 10 - i,
        severity: 'MEDIUM',
        examples: []
      }));
      const data = { byRule: violations };

      // Act
      const result = mapTopViolations(data);

      // Assert
      expect(result).toHaveLength(5);
      expect(result[0].rule_id).toBe('rule-0');
      expect(result[4].rule_id).toBe('rule-4');
    });

    it('should return all violations if there are fewer than 5', () => {
      // Arrange
      const violations: ViolationRule[] = [
        { rule_id: 'r1', count: 3, severity: 'HIGH', examples: [] },
        { rule_id: 'r2', count: 2, severity: 'MEDIUM', examples: [] }
      ];
      const data = { byRule: violations };

      // Act
      const result = mapTopViolations(data);

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should return empty array when byRule is missing', () => {
      // Arrange + Act
      const result = mapTopViolations({});

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is null', () => {
      // Arrange + Act
      const result = mapTopViolations(null);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is undefined', () => {
      // Arrange + Act
      const result = mapTopViolations(undefined);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array when data is not an object', () => {
      // Arrange + Act + Assert
      expect(mapTopViolations('string')).toEqual([]);
      expect(mapTopViolations(123)).toEqual([]);
    });
  });

  // ============================================================================
  // mapTrendResponse Tests
  // ============================================================================
  describe('mapTrendResponse', () => {
    it('should return TrendData with change and changePercent', () => {
      // Arrange
      const data = { change: 150, changePercent: 12.5 };

      // Act
      const result = mapTrendResponse(data);

      // Assert
      expect(result).toEqual({ change: 150, changePercent: 12.5 });
    });

    it('should default change to 0 when missing', () => {
      // Arrange + Act
      const result = mapTrendResponse({ changePercent: 5 });

      // Assert
      expect(result).toEqual({ change: 0, changePercent: 5 });
    });

    it('should default changePercent to 0 when missing', () => {
      // Arrange + Act
      const result = mapTrendResponse({ change: 100 });

      // Assert
      expect(result).toEqual({ change: 100, changePercent: 0 });
    });

    it('should default both to 0 when empty object', () => {
      // Arrange + Act
      const result = mapTrendResponse({});

      // Assert
      expect(result).toEqual({ change: 0, changePercent: 0 });
    });

    it('should return null when data is null', () => {
      // Arrange + Act
      const result = mapTrendResponse(null);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when data is undefined', () => {
      // Arrange + Act
      const result = mapTrendResponse(undefined);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when data is not an object', () => {
      // Arrange + Act + Assert
      expect(mapTrendResponse('string')).toBeNull();
      expect(mapTrendResponse(123)).toBeNull();
    });

    it('should handle negative change and percent values', () => {
      // Arrange + Act
      const result = mapTrendResponse({ change: -50, changePercent: -2.3 });

      // Assert
      expect(result).toEqual({ change: -50, changePercent: -2.3 });
    });
  });
});
