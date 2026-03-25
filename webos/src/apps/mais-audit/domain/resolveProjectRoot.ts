/**
 * resolveProjectRoot - Pure domain function
 *
 * Determines the project root from an AuditScope.
 * Browser-safe: never references Node.js APIs (process, fs, etc.).
 */

import type { AuditScope } from './types';

/** Default project root when no path is available */
const DEFAULT_PROJECT_ROOT = '.';

/**
 * Resolve the project root from scope paths.
 * Returns the first non-empty path, or DEFAULT_PROJECT_ROOT as fallback.
 */
export function resolveProjectRoot(scope: AuditScope): string {
  const firstPath = scope.paths[0];
  return firstPath || DEFAULT_PROJECT_ROOT;
}
