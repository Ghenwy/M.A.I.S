/**
 * G-8: Plan Analytics API Types
 * TypeScript interfaces for plan analytics endpoints
 */

export interface PlanSummary {
  plan_id: string;
  request: string;
  status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';
  phase: string;
  intent_count: number;
  agents: string[];
  created_at: string;
  approved_at?: string;
  completed_at?: string;
  confidence: number;
  estimated_hours?: number;
  actual_hours?: number;
}

export interface PlanMetrics {
  total_plans: number;
  by_status: Record<string, number>;
  by_scope: Record<string, number>;
  approval_rate: number;
  avg_time_to_plan: number;
  avg_confidence: number;
  top_agents: Array<{ agent: string; count: number }>;
  intent_distribution: Record<string, number>;
}

export interface AgentWorkload {
  agent_id: string;
  active_plans: number;
  completed_plans: number;
  success_rate: number;
  avg_duration: number;
}

export interface PlanListResponse {
  ok: boolean;
  data?: PlanSummary[];
  error?: string;
}

export interface PlanMetricsResponse {
  ok: boolean;
  data?: PlanMetrics;
  error?: string;
}

export interface AgentWorkloadResponse {
  ok: boolean;
  data?: AgentWorkload[];
  error?: string;
}

/**
 * Fetch all plans
 */
export async function fetchPlanList(): Promise<PlanSummary[]> {
  const res = await fetch('/api/plan/list');
  const json = (await res.json()) as PlanListResponse;
  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch plans');
  }
  return json.data;
}

/**
 * Fetch plan analytics metrics
 */
export async function fetchPlanMetrics(): Promise<PlanMetrics> {
  const res = await fetch('/api/plan/analytics');
  const json = (await res.json()) as PlanMetricsResponse;
  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch metrics');
  }
  return json.data;
}

/**
 * Fetch agent workload data
 */
export async function fetchAgentWorkload(): Promise<AgentWorkload[]> {
  const res = await fetch('/api/plan/workload');
  const json = (await res.json()) as AgentWorkloadResponse;
  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch workload');
  }
  return json.data;
}
