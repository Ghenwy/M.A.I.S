/**
 * FindingMapper.ts - CleanCode Data Mapper
 * Pure TypeScript functions - NO Svelte imports
 * Hexagonal Architecture: Domain Layer - Adapter
 *
 * Maps API responses to UI models and provides color/label utilities
 */

import type {
  HealthScore,
  TrendData,
  ProfileSummary,
  ViolationRule
} from './types';

/**
 * SVG Ring parameters (constants)
 */
export const RING_SIZE = 140;
export const RING_STROKE = 10;
export const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
export const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Calculate SVG circle offset for health ring
 */
export function calculateRingOffset(score: number): number {
  return RING_CIRCUMFERENCE - (score / 100) * RING_CIRCUMFERENCE;
}

/**
 * Get health color for SVG stroke
 * CSS var() not valid in SVG stroke attribute, so we use literal values
 * matching --mais-* brand tokens
 */
export function getHealthColor(score: number): string {
  if (score >= 90) return '#32CD32'; // --mais-green
  if (score >= 75) return '#7FFF00'; // --mais-lime
  if (score >= 50) return '#FFCC44'; // --mais-amber
  if (score >= 25) return '#F97316'; // --mais-orange
  return '#E63946';                  // --os-error (light)
}

/**
 * Get health label based on score
 */
export function getHealthLabel(score: number): string {
  if (score >= 90) return 'Elite';
  if (score >= 75) return 'Fuerte';
  if (score >= 50) return 'Desarrollo';
  if (score >= 25) return 'Critico';
  return 'Alerta';
}

/**
 * Get color for grade badge
 */
export function getGradeColor(grade: string): string {
  const colors: Record<string, string> = {
    A: 'var(--mais-green)',
    B: 'var(--mais-lime)',
    C: 'var(--mais-amber)',
    D: 'var(--mais-orange)',
    F: 'var(--os-error)',
  };
  return colors[grade] || 'var(--os-text-muted)';
}

/**
 * Map health API response to domain model
 */
export function mapHealthResponse(data: unknown): HealthScore | null {
  if (!data || typeof data !== 'object') return null;
  // The API response is already typed, this is for safety
  return data as HealthScore;
}

/**
 * Map profiles API response to domain model
 */
export function mapProfilesResponse(data: unknown): ProfileSummary[] {
  if (!data || typeof data !== 'object') return [];
  const profiles = (data as { profiles?: ProfileSummary[] }).profiles;
  return profiles || [];
}

/**
 * Map violations API response and get top 5
 */
export function mapTopViolations(data: unknown): ViolationRule[] {
  if (!data || typeof data !== 'object') return [];
  const byRule = (data as { byRule?: ViolationRule[] }).byRule;
  return byRule ? byRule.slice(0, 5) : [];
}

/**
 * Map trend API response to domain model
 */
export function mapTrendResponse(data: unknown): TrendData | null {
  if (!data || typeof data !== 'object') return null;
  const trend = data as { change?: number; changePercent?: number };
  return {
    change: trend.change ?? 0,
    changePercent: trend.changePercent ?? 0,
  };
}
