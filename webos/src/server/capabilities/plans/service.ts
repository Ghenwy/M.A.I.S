import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { planArchiveStaleSchema, planDeleteSchema, planStatusPatchSchema, type NormalizedPlan } from './schema.ts';

async function readPlanJson(filePath: string): Promise<Record<string, unknown> | null> {
  try {
    return JSON.parse(await fsp.readFile(filePath, 'utf-8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractAgentsFromPlanJson(data: Record<string, unknown>): string[] {
  if (data.agent_assignment_summary && typeof data.agent_assignment_summary === 'object') {
    return Object.keys(data.agent_assignment_summary as Record<string, unknown>);
  }
  const phases = (data.phases as Record<string, unknown>[]) || [];
  const agentSet = new Set<string>();
  for (const phase of phases) {
    const subphases = (phase.subphases as Record<string, unknown>[]) || [];
    for (const subphase of subphases) {
      if (subphase.agent && typeof subphase.agent === 'string') {
        agentSet.add(subphase.agent);
      }
    }
  }
  return Array.from(agentSet);
}

function countSubphases(data: Record<string, unknown>): number {
  const phases = (data.phases as Record<string, unknown>[]) || [];
  return phases.reduce(
    (sum, phase) => sum + (((phase.subphases as unknown[]) || []).length),
    0
  );
}

function determinePlanStatusFromJson(
  data: Record<string, unknown>
): 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' {
  const status = String(data.status || '').toLowerCase();
  if (status === 'completed' || status === 'done') return 'completed';
  if (status === 'cancelled') return 'cancelled';
  if (status === 'awaiting_approval') return 'awaiting_approval';
  if (status === 'in_progress' || status === 'active') return 'in_progress';
  const phases = (data.phases as Record<string, unknown>[]) || [];
  const subphases = phases.flatMap((phase) => (phase.subphases as Record<string, unknown>[]) || []);
  if (
    subphases.length > 0 &&
    subphases.every((subphase) => {
      const phaseStatus = String(subphase.status || '').toLowerCase();
      return phaseStatus === 'completed' || phaseStatus === 'done';
    })
  ) {
    return 'completed';
  }
  return 'in_progress';
}

function computeConfidence(plan: Omit<NormalizedPlan, 'confidence'>): number {
  let score = 0.6;
  const scopeDelta: Record<string, number> = {
    PoC: 0.12,
    MVP: 0.09,
    'MVP+': 0.04,
    'plan-mode': 0.06,
    Production: 0.0,
    Enterprise: -0.05,
  };
  score += scopeDelta[plan.scope] ?? 0.03;

  const statusDelta: Record<string, number> = {
    completed: 0.18,
    awaiting_approval: 0.1,
    in_progress: 0.04,
    cancelled: -0.05,
    archived: -0.02,
  };
  score += statusDelta[plan.status] ?? 0;

  const refs = plan.issueRefs?.length ?? 0;
  if (refs >= 1) score += 0.07;
  if (refs >= 2) score += 0.03;
  if (plan.branchRef) score += 0.04;

  const intentCount = plan.intentCount;
  if (intentCount <= 2) score -= 0.05;
  else if (intentCount <= 6) score += 0.05;
  else if (intentCount <= 10) score += 0.02;
  else if (intentCount <= 14) score -= 0.03;
  else score -= 0.07;

  const agentCount = plan.agents.length;
  if (agentCount === 0) score -= 0.06;
  else if (agentCount === 1) score += 0.03;
  else if (agentCount <= 3) score += 0.02;
  else if (agentCount >= 6) score -= 0.04;

  return Math.min(0.97, Math.max(0.28, Math.round(score * 100) / 100));
}

function normalizePlanData(data: Record<string, unknown>, dirName: string): NormalizedPlan {
  const meta = (data.metadata as Record<string, unknown>) || {};
  const planId = String(data.plan_id || meta.project_id || dirName);
  const projectName = String(data.project_name || meta.project_name || dirName);
  const scope = String(data.scope || meta.scope || 'unknown');
  const createdAt = String(data.created_at || data.generated_at || meta.created || '');
  const estMinutes = Number(
    data.estimated_total_minutes ||
      meta.estimated_minutes ||
      Number(meta.estimated_total_time_hours || 0) * 60 ||
      0
  );
  const status = determinePlanStatusFromJson(data);
  const agents = extractAgentsFromPlanJson(data);
  const intentCount = countSubphases(data);

  return {
    planId,
    projectName,
    scope,
    createdAt,
    estMinutes,
    status,
    agents,
    intentCount,
    confidence: 0,
  };
}

async function loadPlanCreatorPlans(maisRoot: string): Promise<NormalizedPlan[]> {
  const planCreatorDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator');
  let entries: fs.Dirent[];
  try {
    entries = await fsp.readdir(planCreatorDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const plans: NormalizedPlan[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const jsonPath = path.join(planCreatorDir, entry.name, 'implementation_plan.json');
    const data = await readPlanJson(jsonPath);
    if (!data) continue;
    plans.push(normalizePlanData(data, entry.name));
  }
  return plans;
}

function parsePlanMarkdownContent(content: string, fileId: string, mtime: Date): NormalizedPlan {
  const lines = content.split('\n');
  let projectName = fileId;
  for (const line of lines.slice(0, 6)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      projectName = trimmed
        .replace(/^#+\s*/, '')
        .replace(/^(Plan Tecnico|Implementation Plan|PLAN)\s*[—:\-]\s*/i, '')
        .replace(/^Plan:\s*/i, '')
        .trim() || fileId;
      break;
    }
  }

  let scope = 'plan-mode';
  const scopeMatch = content.match(/\bScope:\s*(PoC|MVP\+|MVP|Production|Enterprise)\b/i);
  if (scopeMatch) {
    scope = scopeMatch[1];
  }

  const rawIssueMatches = content.match(/(?:Closes|Refs|Issue|Fixes)[:\s]+#(\d+)/gi) || [];
  const issueRefs = [
    ...new Set(
      rawIssueMatches
        .map((match) => {
          const issue = match.match(/#(\d+)/);
          return issue ? issue[1] : null;
        })
        .filter(Boolean)
    ),
  ] as string[];

  const branchMatch = content.match(/\b(feature|fix|bugfix|hotfix)\/[\w\-]+\b/);
  const branchRef = branchMatch ? branchMatch[0] : undefined;

  let status: NormalizedPlan['status'] = 'in_progress';
  const lower = content.toLowerCase();
  if (
    lower.includes('status: completed') ||
    lower.includes('completado: true') ||
    lower.includes('estado: completado')
  ) {
    status = 'completed';
  }

  const CANONICAL_AGENT_PREFIX =
    /^mais_(?:front|back|qa|sec|security|ops_docs|ops|tech|styles|cto|researcher)/;
  const rawAgentMatches = content.match(/\bmais_[a-z_]+\b/g) || [];
  const agents = [...new Set(rawAgentMatches.filter((agent) => CANONICAL_AGENT_PREFIX.test(agent)))];
  const h2Count = (content.match(/^## /gm) || []).length;
  const intentCount = Math.max(h2Count, 1);

  return {
    planId: fileId,
    projectName,
    scope,
    createdAt: mtime.toISOString(),
    estMinutes: 0,
    status,
    agents,
    intentCount,
    issueRefs: issueRefs.length > 0 ? issueRefs : undefined,
    branchRef,
    confidence: 0,
  };
}

async function loadMarkdownPlans(dir: string, idPrefix = ''): Promise<NormalizedPlan[]> {
  let entries: fs.Dirent[];
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const plans: NormalizedPlan[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(dir, entry.name);
    const [content, stat] = await Promise.all([
      fsp.readFile(filePath, 'utf-8').catch(() => null),
      fsp.stat(filePath).catch(() => null),
    ]);
    if (!content || !stat) continue;
    const fileId = `${idPrefix}${entry.name.replace(/\.md$/, '')}`;
    plans.push(parsePlanMarkdownContent(content, fileId, stat.mtime));
  }
  return plans;
}

function statusOverridesPath(maisRoot: string): string {
  return path.join(maisRoot, '.claude', 'plans', 'status-overrides.json');
}

async function readStatusOverrides(
  maisRoot: string
): Promise<Record<string, { status: string; updatedAt: string }>> {
  try {
    return JSON.parse(
      await fsp.readFile(statusOverridesPath(maisRoot), 'utf-8')
    ) as Record<string, { status: string; updatedAt: string }>;
  } catch {
    return {};
  }
}

export async function writeStatusOverride(
  maisRoot: string,
  planId: string,
  status: string
): Promise<void> {
  const overrides = await readStatusOverrides(maisRoot);
  overrides[planId] = { status, updatedAt: new Date().toISOString() };
  const targetPath = statusOverridesPath(maisRoot);
  await fsp.mkdir(path.dirname(targetPath), { recursive: true });
  await fsp.writeFile(targetPath, JSON.stringify(overrides, null, 2), 'utf-8');
}

export async function removeStatusOverride(maisRoot: string, planId: string): Promise<void> {
  const overrides = await readStatusOverrides(maisRoot);
  if (!(planId in overrides)) return;
  delete overrides[planId];
  await fsp.writeFile(statusOverridesPath(maisRoot), JSON.stringify(overrides, null, 2), 'utf-8');
}

export async function findPlanFilePath(maisRoot: string, planId: string): Promise<string | null> {
  const homeDir = process.env.HOME || path.join(maisRoot, '..', '..');
  if (planId.startsWith('local-')) {
    const localPath = path.join(maisRoot, '.claude', 'plans', `${planId.slice(6)}.md`);
    try {
      await fsp.access(localPath);
      return localPath;
    } catch {
      // continue
    }
  }

  const globalMd = path.join(homeDir, '.claude', 'plans', `${planId}.md`);
  try {
    await fsp.access(globalMd);
    return globalMd;
  } catch {
    // continue
  }

  const jsonDir = path.join(maisRoot, '.claude', 'Framework', 'commands', 'mais_plan_creator', planId);
  try {
    await fsp.access(jsonDir);
    return jsonDir;
  } catch {
    return null;
  }
}

interface GitContext {
  commitIssues: Set<string>;
  activeBranches: Set<string>;
  commitMessages: string[];
}

let gitContextCache: { ctx: GitContext; ts: number } | null = null;
const GIT_CACHE_TTL_MS = 5 * 60_000;

function execAsync(file: string, args: string[], cwd: string): Promise<string> {
  return new Promise((resolve) => {
    execFileCb(file, args, { cwd, timeout: 6000 }, (error, stdout) => {
      resolve(error ? '' : stdout);
    });
  });
}

async function getGitContext(maisRoot: string): Promise<GitContext> {
  const now = Date.now();
  if (gitContextCache && now - gitContextCache.ts < GIT_CACHE_TTL_MS) {
    return gitContextCache.ctx;
  }

  const [logOutput, branchOutput] = await Promise.all([
    execAsync('git', ['log', '--all', '--format=%s', '-300'], maisRoot),
    execAsync('git', ['branch', '-a', '--format=%(refname:short)'], maisRoot),
  ]);
  const commitMessages = logOutput.split('\n').filter(Boolean);
  const commitIssues = new Set<string>();
  for (const message of commitMessages) {
    for (const ref of message.match(/#(\d+)/g) || []) {
      commitIssues.add(ref.slice(1));
    }
  }

  const activeBranches = new Set<string>();
  for (const ref of branchOutput.split('\n').filter(Boolean)) {
    const clean = ref.trim();
    activeBranches.add(clean);
    activeBranches.add(clean.replace(/^origin\//, ''));
  }

  const ctx = { commitIssues, activeBranches, commitMessages };
  gitContextCache = { ctx, ts: now };
  return ctx;
}

function inferMarkdownPlanStatus(
  plan: NormalizedPlan,
  ctx: GitContext
): NormalizedPlan['status'] {
  if (plan.issueRefs) {
    for (const ref of plan.issueRefs) {
      if (ctx.commitIssues.has(ref)) return 'completed';
    }
  }

  if (plan.branchRef) {
    const short = plan.branchRef.trim();
    if (!ctx.activeBranches.has(short) && !ctx.activeBranches.has(short.replace(/^origin\//, ''))) {
      return 'completed';
    }
  }

  const titleWords = plan.projectName
    .toLowerCase()
    .split(/\W+/)
    .filter((word) => word.length > 3);
  if (titleWords.length >= 2) {
    for (const message of ctx.commitMessages) {
      const lowered = message.toLowerCase();
      if (titleWords.filter((word) => lowered.includes(word)).length >= 2) {
        return 'completed';
      }
    }
  }

  if (Date.now() - new Date(plan.createdAt).getTime() > 21 * 86_400_000) {
    return 'completed';
  }

  return 'in_progress';
}

export async function loadAllPlans(maisRoot: string): Promise<NormalizedPlan[]> {
  const homeDir = process.env.HOME || path.join(maisRoot, '..', '..');
  const [jsonPlans, globalMarkdownPlans, localMarkdownPlans, gitContext, overrides] = await Promise.all([
    loadPlanCreatorPlans(maisRoot),
    loadMarkdownPlans(path.join(homeDir, '.claude', 'plans')),
    loadMarkdownPlans(path.join(maisRoot, '.claude', 'plans'), 'local-'),
    getGitContext(maisRoot),
    readStatusOverrides(maisRoot),
  ]);

  const inferredGlobal = globalMarkdownPlans.map((plan) => ({
    ...plan,
    status: plan.status === 'completed' ? plan.status : inferMarkdownPlanStatus(plan, gitContext),
  }));
  const inferredLocal = localMarkdownPlans.map((plan) => ({
    ...plan,
    status: plan.status === 'completed' ? plan.status : inferMarkdownPlanStatus(plan, gitContext),
  }));

  const applyOverrides = (plans: NormalizedPlan[]): NormalizedPlan[] =>
    plans.map((plan) =>
      overrides[plan.planId]
        ? { ...plan, status: overrides[plan.planId].status as NormalizedPlan['status'] }
        : plan
    );

  const deduped: NormalizedPlan[] = [];
  const seen = new Set<string>();
  for (const plan of [
    ...applyOverrides(jsonPlans),
    ...applyOverrides(inferredGlobal),
    ...applyOverrides(inferredLocal),
  ]) {
    if (seen.has(plan.planId)) continue;
    seen.add(plan.planId);
    deduped.push(plan);
  }

  return deduped.map((plan) => ({ ...plan, confidence: computeConfidence(plan) }));
}

export async function getPlanListPayload(maisRoot: string): Promise<unknown[]> {
  const plans = await loadAllPlans(maisRoot);
  return plans.map((plan) => ({
    plan_id: plan.planId,
    request: plan.projectName,
    status: plan.status,
    phase: plan.scope,
    intent_count: plan.intentCount,
    agents: plan.agents,
    created_at: plan.createdAt,
    confidence: plan.confidence,
    estimated_hours: plan.estMinutes > 0 ? Math.round((plan.estMinutes / 60) * 10) / 10 : undefined,
  }));
}

export async function getPlanAnalyticsPayload(maisRoot: string): Promise<Record<string, unknown>> {
  const plans = await loadAllPlans(maisRoot);
  const byStatus: Record<string, number> = {};
  const byScope: Record<string, number> = {};
  const agentCounts: Record<string, number> = {};

  for (const plan of plans) {
    byStatus[plan.status] = (byStatus[plan.status] || 0) + 1;
    byScope[plan.scope] = (byScope[plan.scope] || 0) + 1;
    for (const agent of plan.agents) {
      agentCounts[agent] = (agentCounts[agent] || 0) + 1;
    }
  }

  const topAgents = Object.entries(agentCounts)
    .map(([agent, count]) => ({ agent, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 5);

  const totalPlans = plans.length;
  const completedCount = plans.filter((plan) => plan.status === 'completed').length;

  return {
    total_plans: totalPlans,
    by_status: byStatus,
    by_scope: byScope,
    approval_rate: totalPlans > 0 ? completedCount / totalPlans : 0,
    avg_time_to_plan: 2.5,
    avg_confidence:
      totalPlans > 0
        ? Math.round((plans.reduce((sum, plan) => sum + plan.confidence, 0) / totalPlans) * 100) / 100
        : 0,
    top_agents: topAgents,
    intent_distribution: {},
  };
}

export async function getPlanWorkloadPayload(maisRoot: string): Promise<Record<string, unknown>> {
  const plans = await loadAllPlans(maisRoot);
  const agentWorkload: Record<string, { active: number; completed: number; cancelled: number }> = {};

  for (const plan of plans) {
    for (const agent of plan.agents) {
      if (!agentWorkload[agent]) {
        agentWorkload[agent] = { active: 0, completed: 0, cancelled: 0 };
      }
      if (plan.status === 'completed') {
        agentWorkload[agent].completed += 1;
      } else if (plan.status === 'in_progress' || plan.status === 'awaiting_approval') {
        agentWorkload[agent].active += 1;
      } else if (plan.status === 'cancelled') {
        agentWorkload[agent].cancelled += 1;
      }
    }
  }

  const plansWithAgents = plans.filter((plan) => plan.agents.length > 0).length;
  const workload = Object.entries(agentWorkload).map(([agent_id, stats]) => ({
    agent_id,
    active_plans: stats.active,
    completed_plans: stats.completed,
    success_rate:
      stats.completed + stats.active + stats.cancelled > 0
        ? Math.round(
            (stats.completed / (stats.completed + stats.active + stats.cancelled)) * 100
          ) / 100
        : 0,
    avg_duration: 0,
  }));

  return {
    data: workload,
    coverage: { plansWithAgents, totalPlans: plans.length },
  };
}

export async function archiveStalePlans(
  maisRoot: string,
  thresholdDays: number
): Promise<{ archived: number }> {
  const plans = await loadAllPlans(maisRoot);
  const cutoff = Date.now() - thresholdDays * 86_400_000;
  let archived = 0;
  for (const plan of plans) {
    if (
      plan.status !== 'completed' &&
      plan.status !== 'archived' &&
      new Date(plan.createdAt).getTime() < cutoff
    ) {
      await writeStatusOverride(maisRoot, plan.planId, 'archived');
      archived += 1;
    }
  }
  return { archived };
}

export async function getExecutorStatusPayload(maisRoot: string): Promise<Record<string, unknown>> {
  const toonPath = path.join(
    maisRoot,
    '.claude',
    'Framework',
    'commands',
    'mais_executor',
    'progress_executor.toon'
  );
  let stat: fs.Stats | null = null;
  try {
    stat = await fsp.stat(toonPath);
  } catch {
    stat = null;
  }

  const plans = await loadAllPlans(maisRoot);
  const lastCompleted = [...plans]
    .filter((plan) => plan.status === 'completed')
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())[0] ?? null;

  const lastCompletedOut = lastCompleted
    ? {
        plan_id: lastCompleted.planId,
        request: lastCompleted.projectName,
        status: lastCompleted.status,
        created_at: lastCompleted.createdAt,
      }
    : null;

  if (!stat) {
    return { active: false, lastCompleted: lastCompletedOut };
  }

  const ageMs = Date.now() - stat.mtimeMs;
  if (ageMs > 10 * 60 * 1000) {
    return { active: false, stale: true, lastCompleted: lastCompletedOut };
  }

  const content = await fsp.readFile(toonPath, 'utf8');
  return {
    active: true,
    plan: JSON.parse(content) as Record<string, unknown>,
    ageMs,
  };
}

export async function deletePlan(maisRoot: string, planId: string): Promise<void> {
  const filePath = await findPlanFilePath(maisRoot, planId);
  if (!filePath) {
    throw new Error('Plan file not found');
  }
  const stat = await fsp.stat(filePath);
  if (stat.isDirectory()) {
    await fsp.rm(filePath, { recursive: true, force: true });
  } else {
    await fsp.unlink(filePath);
  }
  await removeStatusOverride(maisRoot, planId);
}

export function getPlanValidators() {
  return {
    planStatusPatchSchema,
    planArchiveStaleSchema,
    planDeleteSchema,
  };
}
