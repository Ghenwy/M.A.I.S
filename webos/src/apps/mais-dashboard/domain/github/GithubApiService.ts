// GithubPanel API Service
// Extracted from GithubPanel.svelte for hexagonal architecture
// Pure TypeScript - NO Svelte dependencies

import { fetchWithCsrf } from '../../../../services/CsrfService';
import type { CiRun, Issue, PR, Branch, Milestone, DoraData, WeekData } from './types';

// --------------- Helpers ---------------
export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch { return iso; }
}

export function shortSha(sha: string | undefined): string {
  return sha ? sha.slice(0, 7) : '';
}

// C-08: Ensure label chips with bright colors are darkened for WCAG AA compliance
export function ensureContrast(hex: string): string {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  // Relative luminance (WCAG formula)
  const lum = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
  // If color is bright (luminance > 0.35), darken to 70% brightness
  if (L > 0.35) {
    const dr = Math.round(r * 0.55);
    const dg = Math.round(g * 0.55);
    const db = Math.round(b * 0.55);
    return `rgb(${dr},${dg},${db})`;
  }
  return `#${hex}`;
}

// --------------- CI ---------------
export interface FetchResult<T> {
  data: T | null;
  error: string | null;
  notConfigured?: boolean;
}

export async function fetchCi(): Promise<FetchResult<CiRun[]>> {
  try {
    const response = await fetch('/api/github/ci');
    const json = await response.json();

    if (!Array.isArray(json) && json.ok === false) {
      if (json.configured === false) {
        return { data: null, error: null, notConfigured: true };
      }
      return { data: null, error: json.error ?? 'GitHub API error', notConfigured: false };
    }

    return {
      data: Array.isArray(json) ? json : (json.data ?? json.runs ?? []),
      error: null,
      notConfigured: false,
    };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- Issues ---------------
export async function fetchIssues(): Promise<FetchResult<Issue[]>> {
  try {
    const response = await fetch('/api/github/issues');
    const json = await response.json();

    if (!Array.isArray(json) && json.ok === false) {
      return {
        data: null,
        error: json.configured === false
          ? 'Configure GitHub token in settings.local.json -> secrets.github_token'
          : (json.error ?? 'GitHub API error'),
        notConfigured: false,
      };
    }

    return {
      data: Array.isArray(json) ? json : (json.data ?? []),
      error: null,
      notConfigured: false,
    };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- PRs ---------------
export async function fetchPRs(): Promise<FetchResult<PR[]>> {
  try {
    const response = await fetch('/api/github/prs');
    const json = await response.json();

    if (!Array.isArray(json) && json.ok === false) {
      return {
        data: null,
        error: json.configured === false
          ? 'Configure GitHub token in settings.local.json -> secrets.github_token'
          : (json.error ?? 'GitHub API error'),
        notConfigured: false,
      };
    }

    return {
      data: Array.isArray(json) ? json : (json.data ?? []),
      error: null,
      notConfigured: false,
    };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- Branches ---------------
export async function fetchBranches(): Promise<FetchResult<Branch[]>> {
  try {
    const response = await fetch('/api/github/branches');
    const json = await response.json();

    if (!Array.isArray(json) && json.ok === false) {
      return {
        data: null,
        error: json.configured === false
          ? 'Configure GitHub token in settings.local.json -> secrets.github_token'
          : (json.error ?? 'GitHub API error'),
        notConfigured: false,
      };
    }

    return {
      data: Array.isArray(json) ? json : (json.data ?? []),
      error: null,
      notConfigured: false,
    };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- Milestones ---------------
export async function fetchMilestones(): Promise<FetchResult<Milestone[]>> {
  try {
    const response = await fetch('/api/github/milestones');
    const json = await response.json();

    if (!Array.isArray(json) && json.ok === false) {
      return {
        data: null,
        error: json.configured === false
          ? 'Configure GitHub token in settings.local.json -> secrets.github_token'
          : (json.error ?? 'GitHub API error'),
        notConfigured: false,
      };
    }

    return {
      data: Array.isArray(json) ? json : (json.data ?? []),
      error: null,
      notConfigured: false,
    };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- DORA ---------------
export async function fetchDora(): Promise<FetchResult<DoraData>> {
  try {
    const response = await fetch('/api/github/dora');
    const json = await response.json();

    if (!json || json.ok === false) {
      return { data: null, error: json?.error ?? 'DORA metrics not available', notConfigured: false };
    }

    return { data: json as DoraData, error: null, notConfigured: false };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- Velocity ---------------
export async function fetchVelocity(): Promise<FetchResult<WeekData[]>> {
  try {
    const response = await fetch('/api/github/issue-velocity');
    const json = await response.json();

    if (!json || json.ok === false) {
      return { data: null, error: json?.error ?? 'Velocity data not available', notConfigured: false };
    }

    return { data: json.data?.weeks ?? null, error: null, notConfigured: false };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- Analytics ---------------
export async function fetchAnalytics(): Promise<FetchResult<Record<string, unknown>[]>> {
  try {
    const response = await fetch('/api/github/analytics');
    const json = await response.json();

    if (!json || json.ok === false) {
      return { data: null, error: json?.error ?? 'Analytics data not available', notConfigured: false };
    }

    return { data: json.data?.rows ?? null, error: null, notConfigured: false };
  } catch (e) {
    return { data: null, error: e instanceof Error ? e.message : 'Network error', notConfigured: false };
  }
}

// --------------- CI Rerun (requires CSRF) ---------------
export async function rerunWorkflow(runId: number): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetchWithCsrf(`/api/github/ci/${runId}/rerun`, { method: 'POST' });
    const json = await response.json();
    return { ok: json.ok === true, error: json.ok === false ? json.error : undefined };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
  }
}

// --------------- Create Issue (requires CSRF) ---------------
export async function createIssue(
  title: string,
  body?: string,
  labels?: string
): Promise<{ ok: boolean; data?: Issue; error?: string }> {
  try {
    const response = await fetchWithCsrf('/api/github/issues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: title.trim(),
        body: body?.trim() || undefined,
        labels: labels?.trim() || undefined,
      }),
    });
    const json = await response.json();

    if (json.ok === false) {
      return { ok: false, error: json.error ?? 'Failed to create issue' };
    }

    return { ok: true, data: json.data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
  }
}
