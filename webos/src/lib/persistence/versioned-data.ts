export interface VersionedDocument<T> {
  schema: string;
  version: string;
  producer: string;
  generated_at: string;
  checksum?: string;
  data: T;
}

export interface AgentMemoryEntry {
  id: string;
  agent?: string;
  scope?: string;
  metrics?: unknown;
  notes?: string;
  timestamp?: string;
  date?: string;
}

export interface FrameworkMemoryEntry {
  id: string;
  trigger?: string;
  details?: string;
  decision_rule?: string;
  date?: string;
  timestamp?: string;
  type?: string;
  status?: string;
  intent_type?: string;
}

export interface BenchmarkAgentScore {
  agent: string;
  tier?: string;
  sc?: number;
  cq?: number;
  td?: number;
  op?: number;
  total?: number;
  grade?: string;
  classification?: string;
}

export interface BenchmarkData {
  generated: string;
  iteration?: number;
  agents: BenchmarkAgentScore[];
  byTier: Record<string, { avg: number; count: number }>;
  regression: {
    regressions: unknown[];
    improvements: unknown[];
    stable: unknown[];
  };
}

export function isVersionedDocument(value: unknown): value is VersionedDocument<unknown> {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'schema' in value &&
    'version' in value &&
    'data' in value
  );
}

export function unwrapVersionedDocument<T>(value: T | VersionedDocument<T>): T {
  return isVersionedDocument(value) ? value.data : value;
}

export function parseVersionedJsonText<T = unknown>(raw: string): T {
  return unwrapVersionedDocument(JSON.parse(raw) as T | VersionedDocument<T>);
}

export function parseVersionedJsonValue<T = unknown>(value: unknown): T {
  return unwrapVersionedDocument(value as T | VersionedDocument<T>);
}

export function normalizeAgentMemoryEntries(value: unknown): AgentMemoryEntry[] {
  const payload = unwrapVersionedDocument(value);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return [];
  }

  const record = payload as Record<string, unknown>;
  if (record.memory_bank && typeof record.memory_bank === 'object') {
    const entries = (record.memory_bank as { entries?: unknown[] }).entries;
    if (Array.isArray(entries)) {
      return entries
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry, index) => ({
          id: String(entry.id ?? `MB-${index + 1}`),
          agent: typeof entry.agent === 'string' ? entry.agent : undefined,
          scope: typeof entry.scope === 'string' ? entry.scope : undefined,
          metrics: entry.metrics,
          notes: typeof entry.notes === 'string' ? entry.notes : undefined,
          timestamp: typeof entry.timestamp === 'string' ? entry.timestamp : undefined,
          date: typeof entry.date === 'string' ? entry.date : undefined
        }));
    }
  }

  return Object.entries(record)
    .filter(([key, entry]) => key.startsWith('MB-') && entry && typeof entry === 'object' && !Array.isArray(entry))
    .map(([key, entry]) => {
      const current = entry as Record<string, unknown>;
      return {
        id: typeof current.id === 'string' ? current.id : key,
        agent: typeof current.agent === 'string' ? current.agent : undefined,
        scope: typeof current.scope === 'string' ? current.scope : undefined,
        metrics: current.metrics,
        notes: typeof current.notes === 'string' ? current.notes : undefined,
        timestamp: typeof current.timestamp === 'string' ? current.timestamp : undefined,
        date: typeof current.date === 'string' ? current.date : undefined
      };
    });
}

export function normalizeFrameworkMemoryEntries(value: unknown): FrameworkMemoryEntry[] {
  const payload = unwrapVersionedDocument(value);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return [];
  }

  const record = payload as Record<string, unknown>;
  if (record.knowledge_base && typeof record.knowledge_base === 'object') {
    const entries = (record.knowledge_base as { entries?: unknown[] }).entries;
    if (Array.isArray(entries)) {
      return entries
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry, index) => ({
          id: String(entry.id ?? `K-${index + 1}`),
          trigger: typeof entry.trigger === 'string' ? entry.trigger : undefined,
          details: typeof entry.details === 'string' ? entry.details : undefined,
          decision_rule: typeof entry.decision_rule === 'string' ? entry.decision_rule : undefined,
          date: typeof entry.date === 'string' ? entry.date : undefined,
          timestamp: typeof entry.timestamp === 'string' ? entry.timestamp : undefined,
          type: typeof entry.type === 'string' ? entry.type : undefined,
          status: typeof entry.status === 'string' ? entry.status : undefined,
          intent_type: typeof entry.intent_type === 'string' ? entry.intent_type : undefined
        }));
    }
  }

  return Object.entries(record)
    .filter(([key, entry]) => key.startsWith('K-') && entry && typeof entry === 'object' && !Array.isArray(entry))
    .map(([key, entry]) => {
      const current = entry as Record<string, unknown>;
      return {
        id: typeof current.id === 'string' ? current.id : key,
        trigger: typeof current.trigger === 'string' ? current.trigger : undefined,
        details: typeof current.details === 'string' ? current.details : undefined,
        decision_rule: typeof current.decision_rule === 'string' ? current.decision_rule : undefined,
        date: typeof current.date === 'string' ? current.date : undefined,
        timestamp: typeof current.timestamp === 'string' ? current.timestamp : undefined,
        type: typeof current.type === 'string' ? current.type : undefined,
        status: typeof current.status === 'string' ? current.status : undefined,
        intent_type: typeof current.intent_type === 'string' ? current.intent_type : undefined
      };
    });
}

export function normalizeMaisSections(value: unknown): Record<string, { positive: unknown[]; negative: unknown[] }> {
  const payload = unwrapVersionedDocument(value);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {};
  }

  const record = payload as Record<string, unknown>;
  const behaviors = record.behaviors && typeof record.behaviors === 'object'
    ? (record.behaviors as Record<string, unknown>)
    : {};
  const sections = behaviors.sections && typeof behaviors.sections === 'object'
    ? (behaviors.sections as Record<string, unknown>)
    : {};

  const normalized: Record<string, { positive: unknown[]; negative: unknown[] }> = {};

  for (const [key, section] of Object.entries(sections)) {
    const current = section && typeof section === 'object' ? section as Record<string, unknown> : {};
    normalized[key] = {
      positive: Array.isArray(current.positive) ? current.positive : [],
      negative: Array.isArray(current.negative) ? current.negative : []
    };
  }

  if (Object.keys(normalized).length === 0) {
    normalized.technical = {
      positive: Array.isArray(behaviors.positive) ? behaviors.positive : [],
      negative: Array.isArray(behaviors.negative) ? behaviors.negative : []
    };
  }

  return normalized;
}

export function normalizeBenchmarkData(value: unknown): BenchmarkData {
  const payload = parseVersionedJsonValue<Record<string, unknown>>(value);
  const rawAgents = Array.isArray(payload?.agents)
    ? payload.agents
    : Array.isArray(payload?.scores)
      ? payload.scores
      : [];

  const agents = rawAgents
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      agent: typeof entry.agent === 'string' ? entry.agent : 'unknown',
      tier: typeof entry.tier === 'string' ? entry.tier : undefined,
      sc: typeof entry.sc === 'number' ? entry.sc : undefined,
      cq: typeof entry.cq === 'number' ? entry.cq : undefined,
      td: typeof entry.td === 'number' ? entry.td : undefined,
      op: typeof entry.op === 'number' ? entry.op : undefined,
      total: typeof entry.total === 'number' ? entry.total : undefined,
      grade: typeof entry.grade === 'string' ? entry.grade : undefined,
      classification: typeof entry.classification === 'string' ? entry.classification : undefined
    }));

  const byTierInput = payload?.byTier && typeof payload.byTier === 'object'
    ? payload.byTier as Record<string, { avg?: unknown; count?: unknown }>
    : {};
  const byTier: Record<string, { avg: number; count: number }> = {};

  for (const [tier, stats] of Object.entries(byTierInput)) {
    byTier[tier] = {
      avg: typeof stats.avg === 'number' ? stats.avg : 0,
      count: typeof stats.count === 'number' ? stats.count : 0
    };
  }

  if (Object.keys(byTier).length === 0) {
    const grouped = new Map<string, number[]>();
    for (const agent of agents) {
      const tier = agent.tier ?? 'unknown';
      const current = grouped.get(tier) ?? [];
      if (typeof agent.total === 'number') {
        current.push(agent.total);
      }
      grouped.set(tier, current);
    }
    for (const [tier, totals] of grouped.entries()) {
      byTier[tier] = {
        count: totals.length,
        avg: totals.length > 0 ? Math.round(totals.reduce((sum, current) => sum + current, 0) / totals.length) : 0
      };
    }
  }

  const regressionInput = payload?.regression && typeof payload.regression === 'object'
    ? payload.regression as Record<string, unknown>
    : {};

  return {
    generated: typeof payload?.generated === 'string' ? payload.generated : new Date(0).toISOString(),
    iteration: typeof payload?.iteration === 'number' ? payload.iteration : undefined,
    agents,
    byTier,
    regression: {
      regressions: Array.isArray(regressionInput.regressions) ? regressionInput.regressions : [],
      improvements: Array.isArray(regressionInput.improvements) ? regressionInput.improvements : [],
      stable: Array.isArray(regressionInput.stable) ? regressionInput.stable : []
    }
  };
}

export function flattenMemoryTierEntries(tier: 'agent' | 'framework' | 'mais', value: unknown): Array<{ key: string; value: unknown }> {
  if (tier === 'agent') {
    return normalizeAgentMemoryEntries(value).map((entry) => ({ key: entry.id, value: entry }));
  }
  if (tier === 'framework') {
    return normalizeFrameworkMemoryEntries(value).map((entry) => ({ key: entry.id, value: entry }));
  }
  const sections = normalizeMaisSections(value);
  return Object.entries(sections).map(([key, section]) => ({
    key,
    value: section
  }));
}
