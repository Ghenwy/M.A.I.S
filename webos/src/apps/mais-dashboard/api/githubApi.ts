// GitHub API client for dashboard.
// Centralizes all GitHub API calls with type safety.
import { fetchWithCsrf } from '../../../services/CsrfService';

export interface CiRun {
  id: number;
  name: string;
  head_branch: string;
  status: string;
  conclusion: string | null;
  created_at: string;
  html_url?: string;
}

export interface Issue {
  number: number;
  title: string;
  state: string;
  created_at: string;
  html_url?: string;
  labels: { name: string; color: string }[];
}

export interface PR {
  number: number;
  title: string;
  state: string;
  head: { ref: string };
  base: { ref: string };
  created_at: string;
  html_url?: string;
}

export interface Branch {
  name: string;
  protected: boolean;
  commit?: { sha: string };
}

export interface Milestone {
  number: number;
  title: string;
  state: string;
  open_issues: number;
  closed_issues: number;
  due_on: string | null;
}

export interface DoraData {
  deploymentFrequency: number;
  leadTime: number;
  changeFailureRate: number;
  mttr: number;
  grade: string;
}

export interface WeekData {
  week: string;
  opened: number;
  closed: number;
}

type ApiResponse<T> = { ok: false; configured?: boolean; error?: string } | { data?: T; ok?: boolean };

async function get<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  const d = (await res.json()) as ApiResponse<T>;
  if ('ok' in d && d.ok === false) return null;
  return Array.isArray(d) ? (d as unknown as T) : ((d as { data?: T; runs?: T }).data ?? (d as { runs?: T }).runs ?? null);
}

export const githubApi = {
  // CI runs
  async getCi(): Promise<CiRun[]> {
    return (await get<CiRun[]>('/api/github/ci')) ?? [];
  },

  async rerunCi(runId: number): Promise<boolean> {
    const res = await fetchWithCsrf(`/api/github/ci/${runId}/rerun`, { method: 'POST' });
    const d = await res.json() as { ok?: boolean };
    return d.ok === true;
  },

  // Issues
  async getIssues(): Promise<Issue[]> {
    return (await get<Issue[]>('/api/github/issues')) ?? [];
  },

  async createIssue(title: string, body?: string, labels?: string): Promise<boolean> {
    const res = await fetchWithCsrf('/api/github/issues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), body: body?.trim() || undefined, labels: labels?.trim() || undefined }),
    });
    const d = await res.json() as { ok?: boolean; error?: string };
    if (d.ok === false) {
      throw new Error(d.error ?? 'Failed to create issue');
    }
    return true;
  },

  // PRs
  async getPRs(): Promise<PR[]> {
    return (await get<PR[]>('/api/github/prs')) ?? [];
  },

  // Branches
  async getBranches(): Promise<Branch[]> {
    return (await get<Branch[]>('/api/github/branches')) ?? [];
  },

  // Milestones
  async getMilestones(): Promise<Milestone[]> {
    return (await get<Milestone[]>('/api/github/milestones')) ?? [];
  },

  // DORA metrics
  async getDora(): Promise<DoraData | null> {
    return await get<DoraData>('/api/github/dora');
  },

  // Velocity
  async getVelocity(): Promise<WeekData[] | null> {
    const d = await get<{ weeks?: WeekData[] }>('/api/github/issue-velocity');
    return d?.weeks ?? null;
  },

  // Analytics
  async getAnalytics(): Promise<Record<string, unknown>[] | null> {
    const d = await get<{ rows?: Record<string, unknown>[] }>('/api/github/analytics');
    return d?.rows ?? null;
  },
};

// Helper: format date
export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch { return iso; }
}

// Helper: shorten SHA
export function shortSha(sha: string | undefined): string {
  return sha ? sha.slice(0, 7) : '';
}

// Helper: ensure label contrast (WCAG AA)
export function ensureContrast(hex: string): string {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const lum = (v: number): number => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
  if (L > 0.35) {
    return `rgb(${Math.round(r * 0.55)},${Math.round(g * 0.55)},${Math.round(b * 0.55)})`;
  }
  return `#${hex}`;
}
