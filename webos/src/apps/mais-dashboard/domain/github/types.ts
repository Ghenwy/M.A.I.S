// GithubPanel Domain Types
// Extracted from GithubPanel.svelte for hexagonal architecture

export type SubTab = 'ci' | 'issues' | 'prs' | 'branches' | 'milestones' | 'dora' | 'velocity' | 'analytics';

// --------------- CI ---------------
export interface CiRun {
  id: number;
  name: string;
  head_branch: string;
  status: string;
  conclusion: string | null;
  created_at: string;
  html_url?: string;
}

// --------------- Issues ---------------
export interface Issue {
  number: number;
  title: string;
  state: string;
  created_at: string;
  html_url?: string;
  labels: { name: string; color: string }[];
}

// --------------- PRs ---------------
export interface PR {
  number: number;
  title: string;
  state: string;
  head: { ref: string };
  base: { ref: string };
  created_at: string;
  html_url?: string;
}

// --------------- Branches ---------------
export interface Branch {
  name: string;
  protected: boolean;
  commit?: { sha: string };
}

// --------------- Milestones ---------------
export interface Milestone {
  number: number;
  title: string;
  state: string;
  open_issues: number;
  closed_issues: number;
  due_on: string | null;
}

// --------------- DORA ---------------
export interface DoraData {
  deploymentFrequency: number;
  leadTime: number;
  changeFailureRate: number;
  mttr: number;
  grade: string;
}

// --------------- Issue Velocity ---------------
export interface WeekData {
  week: string;
  opened: number;
  closed: number;
}

// --------------- Tab Definition ---------------
export interface SubTabDef {
  id: SubTab;
  label: string;
}

export const SUB_TABS: SubTabDef[] = [
  { id: 'ci', label: 'CI' },
  { id: 'issues', label: 'Issues' },
  { id: 'prs', label: 'PRs' },
  { id: 'branches', label: 'Branches' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'dora', label: 'DORA' },
  { id: 'velocity', label: 'Velocity' },
  { id: 'analytics', label: 'Analytics' },
];
