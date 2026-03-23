/**
 * SessionGarbageCollector: pure domain function for session pruning (P2-1).
 *
 * Computes which sessions should be deleted based on a policy, without performing
 * any I/O. The caller (MaiStack.svelte onMount) executes the actual deletions.
 *
 * Policy defaults:
 *   maxSessions     = 50   (keep at most 50 non-favorite sessions)
 *   maxAgeDays      = 30   (delete sessions not updated in 30 days)
 *   protectFavorites = true (favorites are never auto-deleted)
 */

import type { SessionMeta } from './SessionManager';

export interface GcPolicy {
  maxSessions: number;
  maxAgeDays: number;
  protectFavorites: boolean;
}

export const DEFAULT_GC_POLICY: GcPolicy = {
  maxSessions: 50,
  maxAgeDays: 30,
  protectFavorites: true,
};

export interface GcResult {
  /** Session IDs that should be deleted. */
  toDelete: string[];
  /** Sessions that survive after GC. */
  remaining: SessionMeta[];
}

/**
 * Pure function: given a list of sessions and a policy, returns which sessions
 * to delete and which to keep. No I/O performed.
 */
export function collectGarbage(sessions: SessionMeta[], policy: GcPolicy = DEFAULT_GC_POLICY): GcResult {
  const now = Date.now();
  const maxAgeMs = policy.maxAgeDays * 24 * 60 * 60 * 1000;

  // Partition: protected (favorites when policy.protectFavorites) vs candidates
  const protected_: SessionMeta[] = [];
  const candidates: SessionMeta[] = [];

  for (const s of sessions) {
    if (policy.protectFavorites && s.favorite) {
      protected_.push(s);
    } else {
      candidates.push(s);
    }
  }

  // Sort candidates: most recently updated first so we keep the newest
  candidates.sort((a, b) => b.updatedAt - a.updatedAt);

  const maxCandidates = Math.max(0, policy.maxSessions - protected_.length);
  const toDelete: string[] = [];
  const remaining: SessionMeta[] = [...protected_];

  candidates.forEach((s, i) => {
    const tooOld = now - s.updatedAt > maxAgeMs;
    const tooMany = i >= maxCandidates;

    if (tooOld || tooMany) {
      toDelete.push(s.id);
    } else {
      remaining.push(s);
    }
  });

  return { toDelete, remaining };
}
