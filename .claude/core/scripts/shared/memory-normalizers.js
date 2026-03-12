'use strict';

function sortByTimestamp(entries) {
  return [...entries].sort((left, right) => {
    const leftTs = left.timestamp || left.date || '';
    const rightTs = right.timestamp || right.date || '';
    return String(leftTs).localeCompare(String(rightTs));
  });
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
        entries: raw.memory_bank.entries
      }
    };
  }

  const entries = Object.entries(raw)
    .filter(([key, value]) => key.startsWith('MB-') && value && typeof value === 'object' && !Array.isArray(value))
    .map(([key, value]) => ({ id: value.id || key, ...value }));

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
