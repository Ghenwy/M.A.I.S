import { z } from 'zod';

export const planStatusPatchSchema = z.object({
  planId: z.string().min(1).max(256),
  status: z.enum(['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived']),
});

export const planArchiveStaleSchema = z.object({
  thresholdDays: z.number().int().min(1).max(3650),
});

export const planDeleteSchema = z.object({
  planId: z.string().min(1).max(256),
});

export interface NormalizedPlan {
  planId: string;
  projectName: string;
  scope: string;
  createdAt: string;
  estMinutes: number;
  status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' | 'archived';
  agents: string[];
  intentCount: number;
  issueRefs?: string[];
  branchRef?: string;
  confidence: number;
}
