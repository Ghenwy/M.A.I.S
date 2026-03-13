'use strict';

const crypto = require('crypto');

function sortByTimestamp(entries) {
  return [...entries].sort((left, right) => {
    const leftTs = left.timestamp || left.date || '';
    const rightTs = right.timestamp || right.date || '';
    return String(rightTs).localeCompare(String(leftTs));
  });
}

function buildHash(input) {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function normalizeAgentMemoryEntry(entry, index) {
  const source = entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...entry } : {};
  const id = typeof source.id === 'string' && source.id.length > 0
    ? source.id
    : `MB-LEGACY-${String(index + 1).padStart(3, '0')}`;
  const timestamp = source.timestamp || source.date || new Date(0).toISOString();
  const agent = typeof source.agent === 'string' && source.agent.length > 0 ? source.agent : 'legacy';
  const scope = typeof source.scope === 'string' && source.scope.length > 0
    ? source.scope
    : (typeof source.type === 'string' && source.type.length > 0 ? source.type : 'legacy');
  const metrics = source.metrics && typeof source.metrics === 'object' && !Array.isArray(source.metrics)
    ? source.metrics
    : { legacy: true, type: source.type || 'unknown' };
  const refs = Array.isArray(source.refs) ? source.refs : [];
  const notes = typeof source.notes === 'string' ? source.notes : '';
  const refsMissing = typeof source.refs_missing === 'boolean' ? source.refs_missing : false;
  const agentId = typeof source.agent_id === 'string' && source.agent_id.length > 0 ? source.agent_id : null;
  const contentHash = typeof source.content_hash === 'string' && source.content_hash.length > 0
    ? source.content_hash
    : buildHash(`${JSON.stringify(metrics)}|${refs.join(',')}|${notes}`).substring(0, 16);
  const entryHash = typeof source.entry_hash === 'string' && source.entry_hash.length > 0
    ? source.entry_hash
    : buildHash(`${scope}|${JSON.stringify(metrics)}|${refs.join(',')}|${notes}`);

  const canonical = {
    id,
    timestamp,
    agent,
    scope,
    metrics,
    refs,
    refs_missing: refsMissing,
    notes,
    entry_hash: entryHash,
    content_hash: contentHash
  };

  if (agentId) {
    canonical.agent_id = agentId;
  }

  const legacyPayload = {};
  for (const [key, value] of Object.entries(source)) {
    if (!['id', 'timestamp', 'date', 'agent', 'scope', 'type', 'metrics', 'refs', 'refs_missing', 'notes', 'entry_hash', 'content_hash', 'agent_id'].includes(key)) {
      legacyPayload[key] = value;
    }
  }
  if (source.date && source.timestamp === undefined) legacyPayload.date = source.date;
  if (source.type && source.scope === undefined) legacyPayload.type = source.type;

  if (Object.keys(legacyPayload).length > 0) {
    canonical.legacy_payload = legacyPayload;
  }

  return canonical;
}

function normalizeAgentMemory(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { memory_bank: { version: '1.0', compact_count: 0, entries: [] } };
  }

  if (raw.memory_bank && Array.isArray(raw.memory_bank.entries)) {
    return {
      ...raw,
      memory_bank: {
        version: raw.memory_bank.version || '1.0',
        compact_count: typeof raw.memory_bank.compact_count === 'number' ? raw.memory_bank.compact_count : 0,
        entries: sortByTimestamp(raw.memory_bank.entries.map(normalizeAgentMemoryEntry))
      }
    };
  }

  const entries = Object.entries(raw)
    .filter(([key, value]) => key.startsWith('MB-') && value && typeof value === 'object' && !Array.isArray(value))
    .map(([key, value], index) => normalizeAgentMemoryEntry({ id: value.id || key, ...value }, index));

  return {
    memory_bank: {
      version: 'legacy',
      compact_count: 0,
      entries: sortByTimestamp(entries)
    }
  };
}

function normalizeFrameworkMemory(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { knowledge_base: { version: '1.0', entries: [] } };
  }

  if (raw.knowledge_base && Array.isArray(raw.knowledge_base.entries)) {
    return {
      ...raw,
      knowledge_base: {
        version: raw.knowledge_base.version || '1.0',
        entries: raw.knowledge_base.entries
      }
    };
  }

  const entries = Object.entries(raw)
    .filter(([key, value]) => key.startsWith('K-') && value && typeof value === 'object' && !Array.isArray(value))
    .map(([key, value]) => ({ id: value.id || key, ...value }));

  return {
    knowledge_base: {
      version: 'legacy',
      entries: sortByTimestamp(entries)
    }
  };
}

function normalizeMaisMemory(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { behaviors: { version: '2.0', sections: {} }, learning: {} };
  }

  const behaviors = raw.behaviors && typeof raw.behaviors === 'object' ? { ...raw.behaviors } : { version: '2.0' };
  const sections = behaviors.sections && typeof behaviors.sections === 'object' ? { ...behaviors.sections } : {};
  const defaultSections = {
    identity: { description: 'Core identity and self-awareness patterns', positive: [], negative: [] },
    framework: { description: 'Framework usage and script patterns', positive: [], negative: [] },
    technical: { description: 'Technical patterns (CI, tests, code quality)', positive: [], negative: [] },
    language: { description: 'Language and communication preferences', positive: [], negative: [] },
    legacy: { description: 'Preserved from previous iterations', positive: [], negative: [] }
  };

  for (const [name, value] of Object.entries(defaultSections)) {
    const current = sections[name] || {};
    sections[name] = {
      description: current.description || value.description,
      positive: Array.isArray(current.positive) ? current.positive : [],
      negative: Array.isArray(current.negative) ? current.negative : []
    };
  }

  if (Array.isArray(behaviors.positive)) {
    sections.technical.positive = sections.technical.positive.concat(behaviors.positive);
  }
  if (Array.isArray(behaviors.negative)) {
    sections.technical.negative = sections.technical.negative.concat(behaviors.negative);
  }

  return {
    ...raw,
    behaviors: {
      version: behaviors.version || '2.0',
      sections
    },
    learning: raw.learning && typeof raw.learning === 'object' ? raw.learning : {}
  };
}

function normalizeExecutorMemory(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      sessions_analyzed: 0,
      sessions_since_sync: 0,
      failure_patterns: [],
      escalation_history: [],
      session_history: [],
      learning_stats: {
        patterns_learned: 0,
        patterns_promoted: 0,
        syncs_to_mais_memory: 0
      }
    };
  }

  return {
    sessions_analyzed: raw.sessions_analyzed || 0,
    sessions_since_sync: raw.sessions_since_sync || 0,
    last_sync_to_mais_memory: raw.last_sync_to_mais_memory || null,
    failure_patterns: Array.isArray(raw.failure_patterns) ? raw.failure_patterns : [],
    escalation_history: Array.isArray(raw.escalation_history) ? raw.escalation_history : [],
    session_history: Array.isArray(raw.session_history) ? raw.session_history : [],
    learning_stats: {
      patterns_learned: raw.learning_stats?.patterns_learned || 0,
      patterns_promoted: raw.learning_stats?.patterns_promoted || 0,
      syncs_to_mais_memory: raw.learning_stats?.syncs_to_mais_memory || 0
    },
    agent_performance: raw.agent_performance && typeof raw.agent_performance === 'object' ? raw.agent_performance : {},
    graph_optimization: raw.graph_optimization && typeof raw.graph_optimization === 'object' ? raw.graph_optimization : undefined,
    last_updated: raw.last_updated || null
  };
}

function listAgentMemoryEntries(raw) {
  return normalizeAgentMemory(raw).memory_bank.entries;
}

function listFrameworkMemoryEntries(raw) {
  return normalizeFrameworkMemory(raw).knowledge_base.entries;
}

function listMaisPatterns(raw) {
  const normalized = normalizeMaisMemory(raw);
  const sections = normalized.behaviors?.sections || {};
  const positive = [];
  const negative = [];
  for (const value of Object.values(sections)) {
    if (Array.isArray(value.positive)) {
      positive.push(...value.positive);
    }
    if (Array.isArray(value.negative)) {
      negative.push(...value.negative);
    }
  }
  return { positive, negative };
}

module.exports = {
  normalizeAgentMemory,
  normalizeFrameworkMemory,
  normalizeMaisMemory,
  normalizeExecutorMemory,
  listAgentMemoryEntries,
  listFrameworkMemoryEntries,
  listMaisPatterns
};
