/**
 * MAIS Path Service — Portable root resolution
 *
 * Provides project root path for WebOS filesystem operations.
 * Uses environment variable WEBOS_ROOT if set, otherwise detects
 * relative path from current working directory.
 *
 * Usage:
 *   import { getMaisRoot, resolvePath } from '../services/MaisPathService';
 *   const root = getMaisRoot();
 *   const settingsPath = resolvePath('settings.local.json');
 */

/** Get MAIS project root path (portable) */
export function getMaisRoot(): string {
  // Priority: environment variable > relative detection
  if (typeof window !== 'undefined' && (window as any).WEBOS_ROOT) {
    return (window as any).WEBOS_ROOT;
  }
  // Server-side: use process.env if available
  if (typeof process !== 'undefined' && process.env?.WEBOS_ROOT) {
    return process.env.WEBOS_ROOT;
  }
  // Fallback: use process.cwd() when available (Node.js server-side)
  if (typeof process !== 'undefined' && process.cwd) {
    console.warn('[MaisPathService] WEBOS_ROOT not configured — falling back to process.cwd(). Set WEBOS_ROOT env var to point to the MAIS+ project root.');
    return process.cwd();
  }
  // Ultimate fallback: current working directory assumption
  return '.';
}

/** Resolve a relative path against MAIS root */
export function resolvePath(relativePath: string): string {
  const root = getMaisRoot();
  // Remove leading slash if present to avoid double slash
  const clean = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${root}/${clean}`;
}
