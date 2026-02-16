# Claude Cascade v2.0 - Propuesta de Mejora Real

**Date**: 2026-02-16
**Author**: Montse MAIS+ Agent
**Status**: Proposal for Implementation

---

## Introduction

El sistema **Claude Cascade actual** (v1.0) consiste en 8 archivos `CLAUDE.md` que contienen tablas idénticas de cross-references. Aunque funciona como índice navegacional, tiene limitaciones significativas:

- **320 tokens de duplicación** por sesión (la misma tabla repetida 8 veces)
- **Recuperación estática** - siempre se lee lo mismo, sin adaptación al contexto
- **Sin semántica** - solo lista paths, no entiende "qué" ni "para qué"
- **No aprende** - no se beneficia de sesiones pasadas

Esta propuesta diseña **dos niveles de evolución** que transforman el Cascade de "índice estático" a "sistema dinámico de recuperación contextual".

**Principio de diseño**: Extender sistemas existentes (UCP, MWS, Hooks), no crear paralelos.

---

## Main: Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        CLAUDE CASCADE v2.0                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────┐    ┌─────────────────┐    ┌──────────────────┐    │
│  │   Cascade      │───>│   Hook System   │───>│   Claude Prompt  │    │
│  │   Provider     │    │   Injection     │    │   (Read Files)   │    │
│  └────────────────┘    └─────────────────┘    └──────────────────┘    │
│         │                                                           │    │
│         ▼                                                           │    │
│  ┌────────────────┐              ┌──────────────────┐               │    │
│  │  Scenario      │              │  Persistent      │               │    │
│  │  Detection     │<─────────────┤  Cache (Lvl 2)   │               │    │
│  │  (Auto)        │              └──────────────────┘               │    │
│  └────────────────┘                       │                          │    │
│         │                                 │                          │    │
│         ▼                                 ▼                          │    │
│  ┌────────────────┐              ┌──────────────────┐               │    │
│  │  Relevance     │<─────────────┤  Memory System   │               │    │
│  │  Scoring (L2) │              │  (Learning)      │               │    │
│  └────────────────┘              └──────────────────┘               │    │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

### Key Components

| Component | Purpose | Level |
|-----------|---------|-------|
| **cascade-hook.js** | Generates context prompts for hooks | 1 + 2 |
| **Cascade Config** | Single source of truth for modules | 1 + 2 |
| **Scenario Detection** | Auto-detects context from triggers | 1 + 2 |
| **Persistent Cache** | File-based cache of contexts | 2 only |
| **Relevance Scoring** | Learns from past sessions | 2 only |

---

## Bullets: Detailed Breakdown

### Nivel 1: Cascade Lite (Foundation)

**Objetivo**: Eliminar redundancia + recuperación por escenario

**Características**:
- Single source of truth (`cascade-config.js`)
- Context prompts generated for hooks
- Auto-detection of scenario (agent_execution, command_execution, etc.)
- Eliminates ~250 tokens per session

**Archivo principal**:
```javascript
// .claude/core/context/cascade-hook.js

const CASCADE_CONFIG = {
  modules: {
    rules: {
      path: '.claude/rules/rules.md',
      priority: 'ALWAYS',
      description: 'Base rules - CRITICAL',
      hint: 'Non-negotiable rules: No Simulation, Contract Integrity'
    },
    sot: {
      path: '.claude/CLAUDE.md',
      priority: 'ALWAYS',
      description: 'Source of Truth - Quick reference'
    },
    agents: {
      path: '.claude/agents/CLAUDE.md',
      priority: 'HIGH',
      description: '20 agents with F0-F8 protocol',
      read_when: ['agent_execution', 'orchestration']
    },
    commands: {
      path: '.claude/commands/CLAUDE.md',
      priority: 'HIGH',
      description: '8 workflow commands',
      read_when: ['command_execution', 'workflow']
    },
    skills: {
      path: '.claude/skills/CLAUDE.md',
      priority: 'MEDIUM',
      description: '28 domain-specific skills',
      read_when: ['skill_invocation']
    },
    memory: {
      path: '.claude/Memory/CLAUDE.md',
      priority: 'HIGH',
      description: 'Three-tier memory system',
      read_when: ['agent_start', 'session_resume']
    },
    core: {
      path: '.claude/core/CLAUDE.md',
      priority: 'MEDIUM',
      description: 'CleanCode, Scope Matrix, scripts',
      read_when: ['standards_check', 'quality_gate']
    },
    framework: {
      path: '.claude/Framework/CLAUDE.md',
      priority: 'LOW',
      description: 'Runtime outputs and temp directory',
      read_when: ['debugging', 'artifact_retrieval']
    }
  },

  scenarios: {
    session_start: {
      trigger: 'session_init',
      read: ['rules', 'sot', 'memory'],
      hint: 'Base knowledge load'
    },
    agent_execution: {
      trigger: 'tool_call:Task',
      read: ['agents', 'memory', 'core'],
      hint: 'You are launching a subagent. Read protocol + memory for logging.'
    },
    command_execution: {
      trigger: 'user_command:/mais_*',
      read: ['commands', 'core', 'memory'],
      hint: 'User invoked workflow command. Read spec + scripts.'
    },
    skill_invocation: {
      trigger: ['tool_call:Skill', 'user_command:/*'],
      read: ['skills'],
      hint: 'Specific skill requested. Read ONLY that skill documentation.'
    }
  }
};

function generateCascadePrompt(trigger_type, user_input = '') {
  const scenario = detectScenario(trigger_type, user_input);
  const scenario_config = CASCADE_CONFIG.scenarios[scenario] || CASCADE_CONFIG.scenarios.session_start;
  
  let prompt = `**CLAUDE CASCADE - Context for: ${scenario}**\n\n`;
  prompt += `Read these files in order:\n\n`;
  
  for (const module_key of scenario_config.read) {
    const module = CASCADE_CONFIG.modules[module_key];
    prompt += `${module_key}. ${module.path}\n`;
    prompt += `   - ${module.description}\n`;
    if (module.hint) prompt += `   - HINT: ${module.hint}\n`;
    prompt += `\n`;
  }
  
  return prompt;
}

/**
 * Detecta escenario usando weighted pattern matching
 * Mas robusto que keyword matching simple
 */
function detectScenario(trigger_type, user_input) {
  // Exact matches por trigger (priority: HIGH)
  if (trigger_type === 'tool_call:Task') return 'agent_execution';
  if (trigger_type === 'tool_call:Skill') return 'skill_invocation';
  if (user_input?.match(/^\/mais_\w+/)) return 'command_execution';

  // Weighted pattern matching
  const patterns = [
    // Agent patterns (weight: 15)
    { regex: /\b(launch|dispatch|spawn|execute)\s+(agent|subagent)\b/i, scenario: 'agent_execution', weight: 15 },
    { regex: /\b(mais_\w+)\s+agent\b/i, scenario: 'agent_execution', weight: 15 },
    { regex: /\bTask\s+tool\b/i, scenario: 'agent_execution', weight: 12 },

    // Command patterns (weight: 12)
    { regex: /\b\/mais_\w+\b/i, scenario: 'command_execution', weight: 12 },
    { regex: /\b(execute|run)\s+(plan|prd|executor)\b/i, scenario: 'command_execution', weight: 10 },
    { regex: /\b(workflow|pipeline)\b/i, scenario: 'command_execution', weight: 8 },

    // Skill patterns (weight: 10)
    { regex: /\buse\s+(skill|mais-\w+)\b/i, scenario: 'skill_invocation', weight: 10 },
    { regex: /\b(invoke|call)\s+skill\b/i, scenario: 'skill_invocation', weight: 10 },

    // Testing patterns (weight: 8)
    { regex: /\b(test|testing|e2e|unit|spec)\b/i, scenario: 'testing', weight: 8 },
    { regex: /\b(quality|qa|gate)\s*(check|validate|run)?\b/i, scenario: 'testing', weight: 7 },

    // Debug patterns (weight: 6)
    { regex: /\b(debug|fix|error|exception|traceback)\b/i, scenario: 'debugging', weight: 6 },
    { regex: /\b(analyze|investigate)\s+(issue|bug|error)\b/i, scenario: 'debugging', weight: 7 },

    // Frontend patterns (weight: 5)
    { regex: /\b(react|vue|component|ui|ux|css|tailwind)\b/i, scenario: 'skill_invocation', weight: 5 },

    // Backend patterns (weight: 5)
    { regex: /\b(api|backend|database|server|endpoint)\b/i, scenario: 'skill_invocation', weight: 5 }
  ];

  const input = user_input?.toLowerCase() || '';
  const scores = {};

  for (const pattern of patterns) {
    if (pattern.regex.test(input)) {
      scores[pattern.scenario] = (scores[pattern.scenario] || 0) + pattern.weight;
    }
  }

  // Encontrar scenario con mayor score
  let maxScore = 0;
  let detectedScenario = 'session_start';

  for (const [scenario, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      detectedScenario = scenario;
    }
  }

  // Threshold: si no hay match significativo, default a session_start
  if (maxScore < 5) {
    return 'session_start';
  }

  return detectedScenario;
}

module.exports = { generateCascadePrompt, detectScenario };
```

**Integración con Hooks**:
```json
// .claude/settings.local.json - ACTUALIZADO

{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [{
          "type": "command",
          "command": "node .claude/core/context/cascade-hook.js session_start"
        }]
      }
    ],
    "SubagentStart": [
      {
        "hooks": [{
          "type": "command",
          "command": "node .claude/core/context/cascade-hook.js tool_call:Task"
        }]
      }
    ]
  }
}
```

---

### Nivel 2: Cascade Smart (Enhanced)

**Objetivo**: Añadir cache persistente + learning desde sesiones pasadas

**Nuevas características**:
- Persistent cache (archivo JSON, no solo memoria)
- Relevance scoring con feedback de agentMemory
- Auto-discovery de modules
- Métricas de uso

**Cache Persistente**:
```javascript
// .claude/core/context/cascade-cache.js

class PersistentCascadeCache {
  constructor(options = {}) {
    this.cache_file = '.claude/Framework/cache/cascade-cache.json';
    // TTL configurable por tipo de contexto (en ms)
    this.ttl_config = {
      default: options.defaultTTL || 24 * 60 * 60 * 1000,  // 24 horas default
      session_start: 4 * 60 * 60 * 1000,   // 4 horas - cambia poco
      agent_execution: 12 * 60 * 60 * 1000, // 12 horas
      command_execution: 6 * 60 * 60 * 1000, // 6 horas
      skill_invocation: 48 * 60 * 60 * 1000, // 48 horas - skills son estables
      debugging: 2 * 60 * 60 * 1000,        // 2 horas - contexto cambia rapido
      testing: 8 * 60 * 60 * 1000           // 8 horas
    };
    this.cache = this.load();
  }

  load() {
    const fs = require('fs');
    if (fs.existsSync(this.cache_file)) {
      try {
        return JSON.parse(fs.readFileSync(this.cache_file, 'utf8'));
      } catch (e) {
        return {};
      }
    }
    return {};
  }

  save() {
    const fs = require('fs');
    const path = require('path');
    const cache_dir = path.dirname(this.cache_file);

    if (!fs.existsSync(cache_dir)) {
      fs.mkdirSync(cache_dir, {recursive: true});
    }
    fs.writeFileSync(this.cache_file, JSON.stringify(this.cache, null, 2));
  }

  get(key, scenario = 'default') {
    const entry = this.cache[key];
    if (!entry) return null;

    // Usar TTL especifico del escenario o default
    const ttl = this.ttl_config[scenario] || this.ttl_config.default;

    if (Date.now() - entry.timestamp > ttl) {
      delete this.cache[key];
      this.save();
      return null;
    }

    entry.hits++;
    entry.last_access = Date.now();
    this.save();

    return entry.context;
  }

  set(key, context, scenario = 'default') {
    const ttl = this.ttl_config[scenario] || this.ttl_config.default;
    this.cache[key] = {
      context: context,
      timestamp: Date.now(),
      ttl: ttl,
      scenario: scenario,
      hits: 0,
      last_access: Date.now()
    };
    this.save();
  }

  // Invalida cache por scenario o pattern
  invalidate(options = {}) {
    const { scenario, pattern, olderThan } = options;
    let invalidated = 0;

    for (const [key, entry] of Object.entries(this.cache)) {
      let shouldDelete = false;

      if (scenario && entry.scenario === scenario) {
        shouldDelete = true;
      }
      if (pattern && key.includes(pattern)) {
        shouldDelete = true;
      }
      if (olderThan && Date.now() - entry.timestamp > olderThan) {
        shouldDelete = true;
      }

      if (shouldDelete) {
        delete this.cache[key];
        invalidated++;
      }
    }

    if (invalidated > 0) {
      this.save();
    }
    return invalidated;
  }

  getStats() {
    const entries = Object.values(this.cache);
    const byScenario = {};

    for (const entry of entries) {
      const scenario = entry.scenario || 'unknown';
      byScenario[scenario] = (byScenario[scenario] || 0) + 1;
    }

    return {
      size: Object.keys(this.cache).length,
      totalHits: entries.reduce((sum, e) => sum + (e.hits || 0), 0),
      byScenario,
      entries: entries.map(e => ({
        scenario: e.scenario,
        hits: e.hits || 0,
        age: Math.floor((Date.now() - e.timestamp) / 1000) + 's',
        ttl_remaining: Math.floor((e.ttl - (Date.now() - e.timestamp)) / 1000) + 's'
      }))
    };
  }
}

module.exports = new PersistentCascadeCache();
```

**Relevance Scoring con Learning**:
```javascript
// .claude/core/context/cascade-scoring.js

const fs = require('fs');
const path = require('path');

/**
 * Calcula relevancia considerando keywords + sesiones pasadas
 */
function calculateRelevanceWithMemory(query) {
  const scores = {
    rules: 0, sot: 0, agents: 0, commands: 0, 
    skills: 0, memory: 0, core: 0, framework: 0
  };
  
  // 1. Keyword matching
  const keywordMap = {
    'frontend': { skills: 10, agents: 5 },
    'backend': { skills: 10, agents: 5 },
    'test': { skills: 10, agents: 10 },
    'security': { skills: 10, agents: 10 },
    'architecture': { skills: 5, agents: 10 },
    'debug': { core: 10, framework: 10 },
    'agent': { agents: 15, memory: 5 },
    'command': { commands: 15, core: 5 },
    'skill': { skills: 15 }
  };
  
  const query_lower = query.toLowerCase();
  
  for (const [keyword, boosts] of Object.entries(keywordMap)) {
    if (query_lower.includes(keyword)) {
      for (const [module, score] of Object.entries(boosts)) {
        scores[module] = (scores[module] || 0) + score;
      }
    }
  }
  
  // 2. Learning desde agentMemory
  const memoryBonus = getBonusFromSimilarSessions(query);
  for (const [module, bonus] of Object.entries(memoryBonus)) {
    scores[module] = (scores[module] || 0) + bonus;
  }
  
  return scores;
}

/**
 * Busca sesiones similares y retorna bonus de módulos que funcionaron
 */
function getBonusFromSimilarSessions(query) {
  const bonus = {};
  const memoryPath = '.claude/Memory/agentMemory.json';
  
  if (!fs.existsSync(memoryPath)) return bonus;
  
  try {
    const agentMemory = JSON.parse(fs.readFileSync(memoryPath, 'utf8'));
    if (!agentMemory.memory_bank?.entries) return bonus;
    
    const query_words = query.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3);
    
    for (const entry of agentMemory.memory_bank.entries) {
      // Similaridad por scope
      const scope_words = entry.scope.toLowerCase().split(/[^a-z0-9]+/);
      const intersection = query_words.filter(w => scope_words.includes(w));
      
      if (intersection.length >= 2 && entry.metrics?.status === 'ok') {
        // Esta sesión fue exitosa con scope similar
        // Extraer módulos usados de notes
        const usedModules = extractModulesFromNotes(entry.notes);
        for (const mod of usedModules) {
          bonus[mod] = (bonus[mod] || 0) + 5; // Bonus por éxito previo
        }
      }
    }
  } catch (e) {
    // Silent fail - no bloquear por errores de lectura
  }
  
  return bonus;
}

function extractModulesFromNotes(notes) {
  const modules = [];
  const notes_lower = notes.toLowerCase();
  
  if (notes_lower.includes('agents')) modules.push('agents');
  if (notes_lower.includes('commands')) modules.push('commands');
  if (notes_lower.includes('skills')) modules.push('skills');
  if (notes_lower.includes('memory')) modules.push('memory');
  if (notes_lower.includes('core')) modules.push('core');
  if (notes_lower.includes('rules')) modules.push('rules');
  
  return modules;
}

function rankModules(scores) {
  return Object.entries(scores)
    .filter(([_, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([module, score]) => ({ module, score }));
}

module.exports = {
  calculateRelevanceWithMemory,
  getBonusFromSimilarSessions,
  rankModules
};
```

**Smart Provider (une todo)**:
```javascript
// .claude/core/context/smart-cascade-provider.js

const cache = require('./cascade-cache.js');
const { calculateRelevanceWithMemory, rankModules } = require('./cascade-scoring.js');
const { generateCascadePrompt, detectScenario } = require('./cascade-hook.js');

/**
 * Obtiene contexto inteligente: cache + scoring + learning
 */
function getSmartContext(trigger_type, user_input = '') {
  // Generar key de cache
  const cacheKey = `${trigger_type}:${user_input?.slice(0, 50) || ''}`;
  
  // Check cache primero
  const cached = cache.get(cacheKey);
  if (cached) {
    cached.source = 'cache';
    return cached;
  }
  
  // Detectar escenario
  const scenario = detectScenario(trigger_type, user_input);
  
  // Calcular relevancia con learning
  const scores = calculateRelevanceWithMemory(user_input || '');
  const ranking = rankModules(scores);
  
  // Generar prompt base
  const basePrompt = generateCascadePrompt(trigger_type, user_input);
  
  // Añadir módulos con alta relevancia
  let enhancedPrompt = basePrompt;
  if (ranking.length > 0) {
    enhancedPrompt += `\n**Relevance Ranking**:\n`;
    for (const { module, score } of ranking) {
      enhancedPrompt += `- ${module}: +${score}\n`;
    }
  }
  
  const result = {
    scenario: scenario,
    trigger: trigger_type,
    input: user_input,
    source: 'computed',
    prompt: enhancedPrompt,
    ranking: ranking,
    cache_stats: cache.getStats()
  };
  
  // Guardar en cache
  cache.set(cacheKey, result);
  
  return result;
}

module.exports = { getSmartContext };
```

---

## Implementation Examples

### Example 1: Session Start (Nivel 1)

```bash
# Hook ejecuta automáticamente al iniciar sesión
$ node .claude/core/context/cascade-hook.js session_start

**CLAUDE CASCADE - Context for: session_start**

Read these files in order:

1. rules
   - .claude/rules/rules.md
   - Base rules - CRITICAL
   - HINT: Non-negotiable rules: No Simulation, Contract Integrity

2. sot
   - .claude/CLAUDE.md
   - Source of Truth - Quick reference

3. memory
   - .claude/Memory/CLAUDE.md
   - Three-tier memory system
   - HINT: Read agentMemory, frameworkMemory, maisMemory
```

### Example 2: Agent Execution (Nivel 1)

```bash
# Hook ejecuta cuando Claude invoca Task tool
$ node .claude/core/context/cascade-hook.js tool_call:Task

**CLAUDE CASCADE - Context for: agent_execution**

Read these files in order:

1. agents
   - .claude/agents/CLAUDE.md
   - 20 agents with F0-F8 protocol
   - HINT: You are launching a subagent. Read protocol + memory for logging.

2. memory
   - .claude/Memory/CLAUDE.md
   - Three-tier memory system
   - HINT: Write memory bank entry after completion

3. core
   - .claude/core/CLAUDE.md
   - CleanCode, Scope Matrix, scripts
```

### Example 3: Smart Context with Learning (Nivel 2)

```bash
# Usuario escribe: "quiero hacer testing de frontend"
$ node .claude/core/context/smart-cascade-provider.js user_submit "quiero hacer testing de frontend"

{
  "scenario": "skill_invocation",
  "trigger": "user_submit",
  "input": "quiero hacer testing de frontend",
  "source": "computed",
  "prompt": "**CLAUDE CASCADE - Context for: skill_invocation**\n...",
  "ranking": [
    { "module": "skills", "score": 25 },  // frontend(10) + test(10) + similar_session(5)
    { "module": "agents", "score": 20 },  // quality_assurance bonus
    { "module": "core", "score": 5 }
  ],
  "cache_stats": {
    "size": 12,
    "totalHits": 47
  }
}
```

### Example 4: Cache Hit (Nivel 2)

```bash
# Segunda solicitud similar - viene de cache
$ node .claude/core/context/smart-cascade-provider.js user_submit "testing frontend components"

{
  "scenario": "skill_invocation",
  "source": "cache",  // ← CACHE HIT
  "prompt": "...",     // Contexto previo reutilizado
  "cache_stats": {
    "size": 12,
    "totalHits": 48    // ← Incrementó
  }
}
```

---

## Final Summary

### Nivel 1: Cascade Lite

| Aspect | Details |
|--------|---------|
| **Implementation Time** | 4-8 hours |
| **Complexity** | Low |
| **Maintenance** | Low |
| **Key Changes** | - cascade-hook.js (new)<br>- settings.local.json (hooks update)<br>- Optional: migrate 8 CLAUDE.md tables |

**Pros**:
- ✅ Elimina 250+ tokens de duplicación por sesión
- ✅ Recuperación contextual por escenario
- ✅ Single source of truth
- ✅ Se integra con hooks existentes
- ✅ No requiere cambios drásticos
- ✅ Fácil de entender y mantener

**Contras**:
- ❌ No aprende de sesiones pasadas
- ❌ No tiene cache
- ❌ El scoring es keyword-only básico

**Expected Improvements**:
- Token efficiency: ~30% reducción en contexto base
- Retrieval precision: Contexto adecuado al escenario 80% del tiempo
- Maintenance: Un archivo vs 8 tablas sincronizadas

---

### Nivel 2: Cascade Smart

| Aspect | Details |
|--------|---------|
| **Implementation Time** | 16-24 hours (después de Nivel 1) |
| **Complexity** | Medium |
| **Maintenance** | Medium (cache file needs cleanup) |
| **Key Changes** | - cascade-cache.js (new)<br>- cascade-scoring.js (new)<br>- smart-cascade-provider.js (new) |

**Pros**:
- ✅ Todo lo de Nivel 1 +
- ✅ Cache persistente (ahorra recomputación)
- ✅ Learning desde agentMemory (mejora con el tiempo)
- ✅ Relevance scoring con semántica real
- ✅ Métricas de uso (saber qué se usa más)

**Contras**:
- ❌ Mayor complejidad
- ❌ Requiere mantenimiento de cache file
- ❌ Depende de calidad de agentMemory
- ❌ Más código para mantener

**Expected Improvements**:
- Cache hit rate: ~40-60% en sesiones repetitivas
- Retrieval precision: 90%+ con learning activo
- Response time: ~80% más rápido con cache hits
- Self-improvement: Cada sesión enseña al sistema

---

### Why Apply Phases This Way

**Fase 1 Primero (Foundation)**:
1. Es el **80% del beneficio con 20% del esfuerzo**
2. Establece la **arquitectura base** para escalar
3. **Bajo riesgo** - cambios simples y reversibles
4. Permite **validar el enfoque** antes de invertir más

**Fase 2 Después (Enhancement)**:
1. Se construye **sobre lo validado** en Fase 1
2. El **valor incremental** es claro (métricas de Fase 1)
3. Permite **ajustar diseño** según uso real
4. **Learning real** requiere datos de sesiones (tiempo de recolección)

**No hacer Nivel 3 (RAG completo)**:
- Complejidad muy alta (40-80h)
- Requiere embeddings + vector DB
- Overkill para el caso de uso actual
- Se puede evaluar después si Nivel 2 no es suficiente

---

## Decision Matrix

| Situation | Recommended Level | Rationale |
|-----------|-------------------|-----------|
| Framework nuevo, sin datos | Nivel 1 | Primero establecer base, luego optimizar |
| Sesiones muy variadas | Nivel 1 | No hay patrones para cache/learning |
| Sesiones repetitivas | Nivel 2 | Cache tendrá alto hit-rate |
| Ya tienes muchos agentMemory entries | Nivel 2 | Learning funcionará bien |
| Token usage crítico | Nivel 2 | Cache ahorra recomputación |
| Equipo pequeño | Nivel 1 | Mantenimiento simple |
| Framework en producción | Nivel 2 | Métricas y learning valiosos |

---

## Implementation Checklist

### Nivel 1
- [ ] Crear `.claude/core/context/` directory
- [ ] Crear `cascade-hook.js`
- [ ] Actualizar `settings.local.json` hooks
- [ ] Test con `node .claude/core/context/cascade-hook.js session_start`
- [ ] (Optional) Migrar 8 tablas CLAUDE.md a referencias al hook

### Nivel 2
- [ ] Crear `cascade-cache.js`
- [ ] Crear `cascade-scoring.js`
- [ ] Crear `smart-cascade-provider.js`
- [ ] Crear `.claude/Framework/cache/` directory
- [ ] Test cache: ejecutar 2 veces, verificar hit
- [ ] Test learning: crear sesiones similares, verificar bonus
- [ ] Actualizar hooks para usar `smart-cascade-provider.js`

---

## Success Criteria

### Nivel 1
- [ ] Tokens reducidos en ~250 por sesión
- [ ] Contextos correctos 80% del tiempo
- [ ] Zero breaking changes en workflows existentes

### Nivel 2
- [ ] Cache hit rate >= 40%
- [ ] Retrieval precision >= 90%
- [ ] Learning activo (bonus desde agentMemory)
- [ ] Métricas disponibles (`cache_stats`)

---

*Created: 2026-02-16*
*Author: Montse MAIS+ Agent*
*Version: 2.0 - Proposal*

---

## 10x Analysis: Enhanced Opportunities

**A partir del analisis estrategico MAIS+ v3.0, se identificaron oportunidades adicionales que complementan Nivel 1 y Nivel 2. Esta seccion detalla los items seleccionados para desarrollo profundo.**

---

### GC2. Predictive Context Engine (Pre-Fetch What's Needed)

**Concept**: En lugar de deteccion reactiva de escenario ("usuario escribio X"), el sistema aprende patrones y pre-carga contexto probable. Agente ejecutandose? Pre-cargar agents + memory. Usuario habla de frontend? Pre-load frontend skills ANTES de preguntar.

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | 5-10 segundos de delay mientras Claude lee archivos de contexto. Multiplicado por docenas de interacciones = minutos perdidos por sesion |
| Target Persona | Usuarios activos en sesiones largas (50+ interacciones) donde el delay se acumula |
| Why Now | agentMemory tiene 18+ entries mostrando patrones. LLMs pueden predecir siguiente movimiento. Caching mature |
| Must-Be-True | Patrones de sesion son predecibles (no aleatorios)<br>Pre-fetch no desperdicia tokens (contexto no usado < 20%)<br>Cache invalidation funciona (contexto stale detectado)<br>Prediction accuracy > 70% |
| Metric Delta | Latencia percibida: 5-10s -> 0-2s (80% reduccion). Eficiencia de tokens: +10% overhead para 80% ganancia en latencia |
| MAIS+ Alignment | Principio "Zero friction". Pre-fetching elimina tiempo de espera |
| Fallback Plan | Si prediccion falla, fallback a reactivo. Tokens desperdiciados capped al 15% por sesion |

**Implementation Sketch**:
```javascript
// .claude/core/context/predictive-engine.js

class PredictiveContextEngine {
  constructor() {
    this.patterns = this.loadPatternsFromMemory();
    this.prefetchCache = new Map();
  }

  // Analiza secuencia de acciones y predice siguiente
  predictNext(currentContext, lastAction) {
    const predictions = [];
    
    // Markov chain simple
    if (lastAction === 'agent_execution') {
      predictions.push({ module: 'memory', probability: 0.85, reason: 'agents always write to memory' });
    }
    
    // Semantic prediction
    if (currentContext.query?.includes('frontend')) {
      predictions.push({ module: 'skills', subset: 'frontend', probability: 0.75 });
      predictions.push({ module: 'agents', subset: 'mais_frontend_ui_platform', probability: 0.60 });
    }
    
    return predictions.filter(p => p.probability > 0.70);
  }

  // Pre-carga contexto probabilistico
  async prefetch(predictions) {
    for (const pred of predictions) {
      if (!this.prefetchCache.has(pred.module)) {
        const content = await this.loadModule(pred.module);
        this.prefetchCache.set(pred.module, {
          content,
          timestamp: Date.now(),
          probability: pred.probability,
          reason: pred.reason
        });
      }
    }
  }

  // Retrieve from prefetch or load fresh
  async getModule(moduleName) {
    if (this.prefetchCache.has(moduleName)) {
      const entry = this.prefetchCache.get(moduleName);
      entry.hits = (entry.hits || 0) + 1;
      return { ...entry, source: 'prefetch' };
    }
    return { source: 'load', content: await this.loadModule(moduleName) };
  }
}
```

**Stress Test Results**:
| Dimension | Finding |
|-----------|----------|
| Failure Modes | Pre-fetches wrong context (wastes tokens)<br>Pre-fetches too much (token bloat)<br>Stale pre-fetched context used |
| Killer Threats | Token budget exceeded (context + pre-fetch > limit)<br>Users complain about "phantom context" |
| Worst Case | System pre-fetches 50% wrong, token waste = 30%, users disable feature |
| Validation Path | Measure prediction accuracy on 100 sessions<br>Token waste monitoring with alert at 20%<br>User feedback: "was context helpful?" |

---

### GC3. Bidirectional Learning Cascade (Context Writes Back)

**Concept**: Cascade no solo empuja contexto HACIA Claude; aprende DE lo que Claude realmente usa. Trackear cuales archivos se leen, cuales se saltan, cuales se re-leen. Usar esta telemetria para optimizar entrega futura de contexto.

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Cascade actual: mismo contexto para cada sesion. No adaptacion. "One size fits none" |
| Target Persona | Power users con workflows especializados (ej: frontend-focused, backend-focused) |
| Why Now | Telemetria collection es cheap. agentMemory prueba que logging funciona. ML para personalizacion mature |
| Must-Be-True | Lo que Claude lee es signal significativo (no noise)<br>Usage patterns son consistentes por usuario/workflow<br>Learning no overfitting (adapta a patrones genuinos, no noise)<br>Privacy: users ok con telemetria |
| Metric Delta | Context precision: 60% -> 85% (40% improvement). Time-to-right-doc: 30s -> 10s |
| MAIS+ Alignment | "Evidence-driven" = usar actual usage data. "Continuous improvement" |
| Fallback Plan | Opt-in telemetria. Aggregate mode (no personal data). Reset to default si learning degrada |

**Implementation Sketch**:
```javascript
// .claude/core/context/telemetry-learner.js

class TelemetryLearner {
  constructor() {
    this.telemetryFile = '.claude/Framework/cache/cascade-telemetry.json';
    this.data = this.loadTelemetry();
  }

  // Track cuando Claude lee un modulo
  trackRead(moduleName, scenario, userQuery) {
    const entry = {
      timestamp: Date.now(),
      module: moduleName,
      scenario: scenario,
      queryHash: this.hashQuery(userQuery),
      read: true
    };
    
    this.data.push(entry);
    this.saveTelemetry();
  }

  // Track cuando Claude NO lee un modulo sugerido
  trackSkip(moduleName, scenario, userQuery) {
    const entry = {
      timestamp: Date.now(),
      module: moduleName,
      scenario: scenario,
      queryHash: this.hashQuery(userQuery),
      read: false
    };
    
    this.data.push(entry);
    this.saveTelemetry();
  }

  // Analiza telemetria y retorna ranking personalizado
  getPersonalizedRanking(scenario, userQuery) {
    const recentData = this.data
      .filter(e => e.scenario === scenario)
      .filter(e => Date.now() - e.timestamp < 30 * 24 * 60 * 60 * 1000); // Last 30 days
    
    const moduleStats = {};
    
    for (const entry of recentData) {
      if (!moduleStats[entry.module]) {
        moduleStats[entry.module] = { reads: 0, skips: 0, score: 0 };
      }
      
      if (entry.read) {
        moduleStats[entry.module].reads++;
        moduleStats[entry.module].score += 10;
      } else {
        moduleStats[entry.module].skips++;
        moduleStats[entry.module].score -= 5;
      }
    }
    
    // Calcular ratio de utilidad
    return Object.entries(moduleStats)
      .map(([module, stats]) => ({
        module,
        score: stats.score,
        utility: stats.reads / (stats.reads + stats.skips || 1),
        sampleSize: stats.reads + stats.skips
      }))
      .filter(m => m.sampleSize >= 3) // Minimo 3 datos
      .sort((a, b) => b.score - a.score);
  }

  hashQuery(query) {
    // Simple hash para agrupar queries similares
    return query.toLowerCase().split(/\s+/).sort().join(':');
  }
}
```

**Privacy-First Design**:
- Local-only telemetry (no cloud upload)
- Aggregate mode disponible (no per-user tracking)
- Opt-in con consent explicito
- "Explainability": muestra POR QUE se sugiere este contexto
- Reset capability: users pueden borrar telemetria y empezar de cero

---

### GC4. Semantic Cascade Graph (Knowledge-Aware Context)

**Concept**: Construir un knowledge graph de conceptos del framework (agents, skills, commands) y sus relaciones. Cuando usuario pregunta sobre "testing frontend", traversar graph: testing -> quality assurance -> mais_quality_assurance agent + mais-playwright skill.

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| Problem (Quantified) | Keyword matching es brittle: "frontend" encuentra frontend pero miss "UI", "React", "components". Users no saben que existe para buscarlo |
| Target Persona | New users que no conocen framework terminology. Power users haciendo cross-domain work |
| Why Now | Knowledge graph tech mature (Neo4j, graph databases). LLMs pueden extraer entities/relations. MAIS+ tiene 20 agents + 28 skills = graph-ready |
| Must-Be-True | Puede extraer entities/relations de docs reliable<br>Graph queries son fast enough (<100ms)<br>Graph stays synced con doc changes<br>Semantic traversal > keyword matching |
| Metric Delta | Discovery success: keyword 60% -> semantic 85%. "Unknown unknowns" discovered: 0 -> 3-5 per session |
| MAIS+ Alignment | "Knowledge-driven" vs "file-driven". Fits "deep research" identity |
| Fallback Plan | Graph traversal fails -> fallback to keyword matching. Hybrid mode: both + merge results |

**Implementation Sketch**:
```javascript
// .claude/core/context/semantic-graph.js

class SemanticCascadeGraph {
  constructor() {
    this.graph = this.buildOrLoadGraph();
  }

  // Construye graph desde docs (hibrido manual + auto)
  buildOrLoadGraph() {
    // Core: manual definitions (high confidence)
    const coreRelations = {
      'testing': {
        related: ['quality', 'assurance', 'qa', 'automation', 'e2e'],
        agents: ['mais_quality_assurance'],
        skills: ['mais-playwright', 'mais-ops-reliability']
      },
      'frontend': {
        related: ['ui', 'ux', 'react', 'vue', 'components', 'interface'],
        agents: ['mais_frontend_ui_platform', 'mais_mobile_platform'],
        skills: ['mais-frontend-design-patterns', 'mais-shadcn-compact', 'mais-tailwind-complete']
      },
      'backend': {
        related: ['api', 'server', 'database', 'microservices'],
        agents: ['mais_back_api_platform'],
        skills: ['mais-backend-mastery', 'senior-backend']
      }
    };

    // Extended: auto-extracted from docs
    // (LLM analysis to extract more relations)

    return coreRelations;
  }

  // Query: encuentra mods relacionados semanticamente
  semanticQuery(userQuery) {
    const queryWords = userQuery.toLowerCase().split(/\s+/);
    const scores = {};

    for (const word of queryWords) {
      // Direct match
      if (this.graph[word]) {
        for (const agent of this.graph[word].agents || []) {
          scores[agent] = (scores[agent] || 0) + 10;
        }
        for (const skill of this.graph[word].skills || []) {
          scores[skill] = (scores[skill] || 0) + 10;
        }
      }

      // Related concepts (traverse graph)
      for (const [concept, data] of Object.entries(this.graph)) {
        if (data.related?.includes(word)) {
          for (const agent of data.agents || []) {
            scores[agent] = (scores[agent] || 0) + 5; // Lower score for indirect
          }
          for (const skill of data.skills || []) {
            scores[skill] = (scores[skill] || 0) + 5;
          }
        }
      }
    }

    return Object.entries(scores)
      .filter(([_, score]) => score > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([module, score]) => ({ module, score, source: 'semantic' }));
  }

  // Serendipitous discovery: sugerir mods relacionados
  suggestRelated(currentModules) {
    const suggestions = new Set();

    for (const mod of currentModules) {
      // Encontrar cual concepto tiene este mod
      for (const [concept, data] of Object.entries(this.graph)) {
        if (data.agents?.includes(mod) || data.skills?.includes(mod)) {
          // Sugerir mods del mismo concepto
          for (const related of data.related || []) {
            if (this.graph[related]) {
              for (const agent of this.graph[related].agents || []) {
                if (!currentModules.includes(agent)) {
                  suggestions.add({ module: agent, reason: `related to ${concept}` });
                }
              }
              for (const skill of this.graph[related].skills || []) {
                if (!currentModules.includes(skill)) {
                  suggestions.add({ module: skill, reason: `related to ${concept}` });
                }
              }
            }
          }
        }
      }
    }

    return Array.from(suggestions).slice(0, 3); // Max 3 suggestions
  }
}
```

---

### MR3. Cascade Testing Framework (Quality Gate)

**What**: Automated tests para cascade: verificar files exist, check content syntax, validate scenarios, test hook integration.

**Why Powerful**: Previene cascade breakage. "Did I break cascade?" answered en segundos, not after user reports it.

**Implementation**:
```javascript
// .claude/core/context/cascade-test.js

const fs = require('fs');
const path = require('path');

class CascadeTester {
  constructor() {
    this.errors = [];
    this.warnings = [];
  }

  // Test 1: File existence
  testFileExistence(config) {
    for (const [key, module] of Object.entries(config.modules)) {
      const fullPath = path.resolve(module.path);
      if (!fs.existsSync(fullPath)) {
        this.errors.push(`Module ${key}: File not found: ${module.path}`);
      }
    }
  }

  // Test 2: Content validation
  testContentSyntax(config) {
    for (const [key, module] of Object.entries(config.modules)) {
      const fullPath = path.resolve(module.path);
      if (!fs.existsSync(fullPath)) continue;

      const content = fs.readFileSync(fullPath, 'utf8');
      
      // Check for required sections
      if (content.length < 100) {
        this.warnings.push(`Module ${key}: File suspiciously short (<100 chars)`);
      }
      
      // Check for cascade table duplication
      const cascadeTableCount = (content.match(/\|.*Path.*\|/g) || []).length;
      if (cascadeTableCount > 0) {
        this.warnings.push(`Module ${key}: Contains cascade table (${cascadeTableCount} tables). Consider removing.`);
      }
    }
  }

  // Test 3: Scenario validation
  testScenarios(config) {
    for (const [scenarioName, scenario] of Object.entries(config.scenarios)) {
      if (!scenario.read || scenario.read.length === 0) {
        this.errors.push(`Scenario ${scenarioName}: No modules to read`);
      }
      
      for (const moduleKey of scenario.read || []) {
        if (!config.modules[moduleKey]) {
          this.errors.push(`Scenario ${scenarioName}: References unknown module ${moduleKey}`);
        }
      }
    }
  }

  // Test 4: Hook integration
  testHookIntegration() {
    const settingsPath = '.claude/settings.local.json';
    if (!fs.existsSync(settingsPath)) {
      this.warnings.push('settings.local.json not found');
      return;
    }

    const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    const hasCascadeHook = JSON.stringify(settings).includes('cascade-hook.js');
    
    if (!hasCascadeHook) {
      this.warnings.push('Cascade hook not integrated in settings.local.json');
    }
  }

  runAllTests(config) {
    console.log('Running Cascade Tests...\n');
    
    this.testFileExistence(config);
    this.testContentSyntax(config);
    this.testScenarios(config);
    this.testHookIntegration();

    console.log(`Tests complete: ${this.errors.length} errors, ${this.warnings.length} warnings`);
    
    if (this.errors.length > 0) {
      console.log('\nERRORS:');
      this.errors.forEach(e => console.log(`  [X] ${e}`));
    }
    
    if (this.warnings.length > 0) {
      console.log('\nWARNINGS:');
      this.warnings.forEach(w => console.log(`  [!] ${w}`));
    }

    return {
      success: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings
    };
  }
}

// CLI
if (require.main === module) {
  const CASCADE_CONFIG = require('./cascade-config.js');
  const tester = new CascadeTester();
  const result = tester.runAllTests(CASCADE_CONFIG);
  process.exit(result.success ? 0 : 1);
}
```

---

### MR5. Cascade Versioning (Rollback Capability)

**What**: Track cascade config versions. Allow rollback a previous working state.

**Why Powerful**: Fear de breaking cascade prevents experimentation. Versioning = safety net para innovation.

**Implementation**:
```javascript
// .claude/core/context/cascade-versioning.js

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class CascadeVersioning {
  constructor() {
    this.versionsDir = '.claude/Framework/cache/cascade-versions';
    this.ensureVersionsDir();
  }

  ensureVersionsDir() {
    if (!fs.existsSync(this.versionsDir)) {
      fs.mkdirSync(this.versionsDir, { recursive: true });
    }
  }

  // Create version snapshot
  createVersion(description = '') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const versionId = `v-${timestamp}`;
    const versionPath = path.join(this.versionsDir, `${versionId}.json`);

    // Read current config
    const config = this.getCurrentConfig();
    
    // Get git info if available
    let gitInfo = {};
    try {
      const gitBranch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
      const gitCommit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
      gitInfo = { branch: gitBranch, commit: gitCommit };
    } catch (e) {
      // Not a git repo or git not available
    }

    const version = {
      id: versionId,
      timestamp: Date.now(),
      description,
      git: gitInfo,
      config: config
    };

    fs.writeFileSync(versionPath, JSON.stringify(version, null, 2));
    console.log(`Version created: ${versionId}`);
    
    // Cleanup old versions (keep last 10)
    this.cleanupOldVersions(10);
    
    return versionId;
  }

  // Rollback to specific version
  rollback(versionId) {
    const versionPath = path.join(this.versionsDir, `${versionId}.json`);
    
    if (!fs.existsSync(versionPath)) {
      throw new Error(`Version not found: ${versionId}`);
    }

    const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
    
    // Backup current before rollback
    this.createVersion('pre-rollback backup');
    
    // Write version config to current location
    this.writeConfig(version.config);
    
    console.log(`Rolled back to: ${versionId}`);
    console.log(`Description: ${version.description}`);
    console.log(`Date: ${new Date(version.timestamp).toISOString()}`);
    
    return version;
  }

  // List all versions
  listVersions() {
    const files = fs.readdirSync(this.versionsDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse();

    return files.map(f => {
      const versionPath = path.join(this.versionsDir, f);
      const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
      return {
        id: version.id,
        description: version.description,
        timestamp: version.timestamp,
        git: version.git
      };
    });
  }

  getCurrentConfig() {
    // Read from cascade-config.js
    const configPath = path.resolve('.claude/core/context/cascade-config.js');
    const content = fs.readFileSync(configPath, 'utf8');
    
    // Extract CASCADE_CONFIG object (simple regex, not perfect)
    const match = content.match(/CASCADE_CONFIG\s*=\s*({[\s\S]*});/);
    if (!match) {
      throw new Error('Could not extract CASCADE_CONFIG');
    }
    
    // Eval safely (only in this controlled context)
    return eval(`(${match[1]})`);
  }

  writeConfig(config) {
    const configPath = path.resolve('.claude/core/context/cascade-config.js');
    const content = `// Auto-generated by cascade-versioning\n// ${new Date().toISOString()}\n\nconst CASCADE_CONFIG = ${JSON.stringify(config, null, 2)};\n\nmodule.exports = { CASCADE_CONFIG };\n`;
    fs.writeFileSync(configPath, content);
  }

  cleanupOldVersions(keepCount) {
    const files = fs.readdirSync(this.versionsDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse();

    if (files.length > keepCount) {
      const toDelete = files.slice(keepCount);
      for (const f of toDelete) {
        fs.unlinkSync(path.join(this.versionsDir, f));
      }
    }
  }
}
```

---

### Gem 1. Fix Current Inconsistencies (Priority: NOW)

**What**: Fix Scope Matrix (add MVP+ and Enterprise rows), fix Commands count (add /tui), sync cascade tables

**Impact**: Resuelve immediate confusion, improves trust

**Effort**: 1-2 hours

**Specific Actions**:
```bash
# 1. Update SOT Scope Matrix (.claude/CLAUDE.md)
# Add missing rows:
# | MVP+      | <8.3h  | +E2E; VISUAL if UI |
# | Enterprise | <50h   | Same as Production |

# 2. Update Commands section in SOT
# Change "Commands (8)" to include /tui:
# | /tui      | TUI Dashboard  |

# 3. Sync cascade tables across 7 CLAUDE.md files
# Either: remove from component files (keep only SOT)
# Or: ensure all 7 have identical content
```

**Why Gem**: Low hanging fruit, high visibility, fixes documented gaps from analysis.

---

### Gem 3. Duplicate Detection Warning

**What**: Script que detects si cascade tables estan out of sync, warns durante commit

**Impact**: Previene inconsistency antes de que reach users

**Effort**: 3-4 hours

**Implementation**:
```bash
# .git/hooks/pre-commit
#!/bin/bash

echo "Checking Cascade consistency..."

# Extract cascade tables from all CLAUDE.md files
# Compare hashes
# Warn if different

node .claude/core/context/check-cascade-sync.js
if [ $? -ne 0 ]; then
  echo "WARNING: Cascade tables are out of sync!"
  echo "Run: node .claude/core/context/sync-cascade.js"
  echo "Commit with --no-verify to bypass (not recommended)"
  exit 1
fi
```

---

### Gem 4. Context Hints in Prompt

**What**: Add "HINT: Read this first" lines a cascade output, explaining WHY file es needed

**Impact**: Users understand purpose, not just what a read

**Effort**: 2-3 hours

**Example Output**:
```
**CLAUDE CASCADE - Context for: agent_execution**

Read these files in order:

1. agents (.claude/agents/CLAUDE.md)
   - HINT: You are launching a subagent. Read F0-F8 protocol FIRST.
   - HINT: Check agent-specific requirements before dispatching.

2. memory (.claude/Memory/CLAUDE.md)
   - HINT: Write memory bank entry AFTER agent completes.
   - HINT: Include scope, status, and refs in your entry.

3. core (.claude/core/CLAUDE.md)
   - HINT: Check Scope Matrix for time/QA requirements.
   - HINT: Reference critical scripts if needed.
```

---

### Gem 5. Cache Stats Command

**What**: `cascade --stats` shows cache hits, token savings, top modules

**Impact**: Visibility into value delivered

**Effort**: 2-3 hours

**Implementation**:
```javascript
// CLI command
if (process.argv.includes('--stats')) {
  const cache = require('./cascade-cache.js');
  const stats = cache.getStats();
  
  console.log('\n**Cascade Cache Statistics**\n');
  console.log(`Total entries: ${stats.size}`);
  console.log(`Total hits: ${stats.totalHits}`);
  console.log(`Hit rate: ${(stats.totalHits / Math.max(stats.size, 1)).toFixed(1)}x`);
  
  console.log('\nTop entries:');
  stats.entries
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 5)
    .forEach((e, i) => {
      console.log(`  ${i+1}. ${e.age} old - ${e.hits} hits`);
    });
}
```

---

### Gem 7. Module Search CLI

**What**: `cascade --search "frontend"` finds which modules contain "frontend"

**Impact**: Faster discovery que grepping files

**Effort**: 3-4 hours

**Implementation**:
```javascript
// .claude/core/context/cascade-search.js

function searchModules(query) {
  const CASCADE_CONFIG = require('./cascade-config.js');
  const results = [];
  const queryLower = query.toLowerCase();

  for (const [key, module] of Object.entries(CASCADE_CONFIG.modules)) {
    const searchable = [
      key,
      module.description,
      module.path,
      ...(module.keywords || [])
    ].join(' ').toLowerCase();

    if (searchable.includes(queryLower)) {
      results.push({
        module: key,
        path: module.path,
        description: module.description,
        match: searchable.match(new RegExp(queryLower, 'gi'))?.[0] || ''
      });
    }
  }

  return results;
}

// CLI
if (require.main === module) {
  const query = process.argv[2];
  if (!query) {
    console.log('Usage: cascade-search <query>');
    process.exit(1);
  }

  const results = searchModules(query);
  
  if (results.length === 0) {
    console.log(`No modules found matching: ${query}`);
  } else {
    console.log(`Found ${results.length} module(s) matching "${query}":\n`);
    results.forEach(r => {
      console.log(`  [${r.module}]`);
      console.log(`    ${r.path}`);
      console.log(`    ${r.description}`);
      console.log('');
    });
  }
}
```

---

### Gem 8. Auto-Cleanup Stale Cache

**What**: Cron/task que removes cache entries older than 7 days con 0 hits

**Impact**: Previene cache bloat

**Effort**: 2-3 hours

**Implementation**:
```javascript
// .claude/core/context/cascade-cache-cleanup.js

const fs = require('fs');
const path = require('path');

function cleanupStaleCache(maxAgeDays = 7, maxHits = 0) {
  const cacheFile = '.claude/Framework/cache/cascade-cache.json';
  
  if (!fs.existsSync(cacheFile)) {
    console.log('Cache file not found');
    return;
  }

  const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
  const now = Date.now();
  const maxAge = maxAgeDays * 24 * 60 * 60 * 1000;
  
  let cleaned = 0;
  
  for (const [key, entry] of Object.entries(cache)) {
    const age = now - entry.timestamp;
    const hits = entry.hits || 0;
    
    if (age > maxAge && hits <= maxHits) {
      delete cache[key];
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
    console.log(`Cleaned ${cleaned} stale entries`);
  } else {
    console.log('No stale entries to clean');
  }
}

cleanupStaleCache();
```

---

### Gem 9. Cascade Config Validation

**What**: `cascade --validate` checks config syntax, module paths exist

**Impact**: Catch errors antes de deployment

**Effort**: 2-3 hours

**Implementation**:
```javascript
// .claude/core/context/cascade-validate.js

function validateConfig(config) {
  const errors = [];
  const warnings = [];

  // Check modules structure
  if (!config.modules) {
    errors.push('Missing "modules" section');
  } else {
    for (const [key, module] of Object.entries(config.modules)) {
      if (!module.path) {
        errors.push(`Module ${key}: missing "path"`);
      }
      if (!module.description) {
        warnings.push(`Module ${key}: missing "description"`);
      }
    }
  }

  // Check scenarios structure
  if (!config.scenarios) {
    errors.push('Missing "scenarios" section');
  } else {
    for (const [key, scenario] of Object.entries(config.scenarios)) {
      if (!scenario.read || !Array.isArray(scenario.read)) {
        errors.push(`Scenario ${key}: missing or invalid "read" array`);
      }
    }
  }

  // Check file existence
  if (config.modules) {
    const fs = require('fs');
    const path = require('path');
    
    for (const [key, module] of Object.entries(config.modules)) {
      if (module.path) {
        const fullPath = path.resolve(module.path);
        if (!fs.existsSync(fullPath)) {
          errors.push(`Module ${key}: file not found: ${module.path}`);
        }
      }
    }
  }

  return { errors, warnings };
}

// CLI
if (require.main === module) {
  const CASCADE_CONFIG = require('./cascade-config.js');
  const { errors, warnings } = validateConfig(CASCADE_CONFIG);

  if (errors.length === 0 && warnings.length === 0) {
    console.log('Configuration valid!');
  } else {
    if (errors.length > 0) {
      console.log('\nERRORS:');
      errors.forEach(e => console.log(`  [X] ${e}`));
    }
    if (warnings.length > 0) {
      console.log('\nWARNINGS:');
      warnings.forEach(w => console.log(`  [!] ${w}`));
    }
    
    process.exit(errors.length > 0 ? 1 : 0);
  }
}
```

---

*Enhanced with 10x Analysis Opportunities - 2026-02-16*
