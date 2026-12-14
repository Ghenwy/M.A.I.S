/**
 * Cascade v2.1 Configuration
 * Single Source of Truth para contexto de Claude
 *
 * @created 2026-02-16
 * @updated 2026-03-16
 * @author Montse MAIS+ Agent
 * @version 2.1.0
 */

const CASCADE_CONFIG = {
  // Version info
  version: '2.1.0',

  // Module definitions - what can be read
  modules: {
    rules: {
      node_id: 'RULES',
      path: '.claude/rules/rules.md',
      priority: 'ALWAYS',
      description: 'Base rules - CRITICAL',
      hint: 'Non-negotiable rules: No Simulation, Contract Integrity, Context Required'
    },
    sot: {
      node_id: 'SOT',
      path: '.claude/CLAUDE.md',
      priority: 'ALWAYS',
      description: 'Source of Truth - Quick reference',
      hint: 'Read for framework overview, MCP setup, error codes'
    },
    agents: {
      node_id: 'AGENTS',
      path: '.claude/agents/CLAUDE.md',
      priority: 'HIGH',
      description: '10 agents: 9 specialists and the MaisRag analyst',
      hint: 'Read when launching or dispatching agents',
      read_when: ['agent_execution', 'orchestration']
    },
    commands: {
      node_id: 'COMMANDS',
      path: '.claude/commands/CLAUDE.md',
      priority: 'HIGH',
      description: '14 workflow commands',
      hint: 'Read when executing workflow commands',
      read_when: ['command_execution', 'workflow']
    },
    skills: {
      node_id: 'SKILLS',
      path: '.claude/skills/CLAUDE.md',
      priority: 'MEDIUM',
      description: '32 domain-specific skills',
      hint: 'Read when invoking specific skills',
      read_when: ['skill_invocation']
    },
    memory: {
      node_id: 'MEMORY',
      path: '.claude/Memory/CLAUDE.md',
      priority: 'HIGH',
      description: 'Three-tier memory system',
      hint: 'A memory digest is injected at session and subagent start; search the rest with mais_memory_search',
      read_when: ['agent_start', 'session_resume', 'session_start']
    },
    core: {
      node_id: 'CORE',
      path: '.claude/core/CLAUDE.md',
      priority: 'MEDIUM',
      description: 'CleanCode, Scope Matrix, scripts',
      hint: 'Check Scope Matrix for time/QA requirements',
      read_when: ['standards_check', 'quality_gate']
    },
    framework: {
      node_id: 'FRAMEWORK',
      path: '.claude/Framework/CLAUDE.md',
      priority: 'LOW',
      description: 'Runtime outputs and temp directory',
      hint: 'Use for debugging or artifact retrieval',
      read_when: ['debugging', 'artifact_retrieval']
    },
    maisMemory: {
      node_id: 'MEMORY-MAIS',
      path: '.claude/Memory/maisMemory.json',
      priority: 'HIGH',
      description: 'Behavioral patterns - Positive/Negative entries',
      hint: 'Read P-XXXXXX (successful) and N-XXXXXX (errors to avoid) patterns',
      read_when: ['session_start', 'session_resume', 'agent_start']
    },
    frameworkMemory: {
      node_id: 'MEMORY-FRAMEWORK',
      path: '.claude/Memory/frameworkMemory.json',
      priority: 'HIGH',
      description: 'Framework knowledge base - K-XXXXXX entries',
      hint: 'Read architectural decisions, solutions, patterns discovered',
      read_when: ['session_start', 'session_resume', 'agent_start']
    },
    maisMcp: {
      node_id: 'MCP-SERVER',
      path: '.claude/core/software/MaisMcp/src/server/server.js',
      priority: 'HIGH',
      description: 'MaisMcp native MCP server - 8 tools (memory, health, context, state, settings, agents)',
      hint: 'Read when working with MCP tools: mais_memory_search, mais_health_check, mais_release_gate, mais_context_search, mais_state_sync, mais_settings, mais_agent_lookup, mais_memory_write',
      read_when: ['mcp', 'tool_call', 'mcp_server', 'mais_mcp']
    },
    mcpRules: {
      node_id: 'MCP-RULES',
      path: '.claude/rules/mcp-rules.md',
      priority: 'HIGH',
      description: 'MCP triggering matrix - when to use mcp__mais__* vs classic tools',
      hint: 'Read before any MCP tool call to verify correct usage and avoid duplicate classic calls',
      read_when: ['mcp', 'tool_call', 'mcp_rules']
    },
    templates: {
      node_id: 'TEMPLATES',
      path: '.claude/templates/CLAUDE.md',
      priority: 'MEDIUM',
      description: 'Schemas, prompts (95), executor, pipeline, error codes',
      hint: 'Read when working with templates, prompts, error codes',
      read_when: ['skill_invocation', 'command_execution', 'debugging']
    },
    agentMemory: {
      node_id: 'MEMORY-AGENT',
      path: '.claude/Memory/agentMemory.json',
      priority: 'HIGH',
      description: 'Agent execution logs - MB-XXXXXX entries',
      hint: 'Read agent execution history, past task results',
      read_when: ['session_start', 'session_resume', 'agent_start']
    },
    behaviourRules: {
      node_id: 'RULES-BEHAVIOUR',
      path: '.claude/rules/behaviour.md',
      priority: 'HIGH',
      description: 'AI-first mode, evidence requirements, response format',
      hint: 'Read for behavioural constraints: evidence, response format, prohibitions',
      read_when: ['challenger_spawn', 'master_spawn']
    },
    rulesProfile: {
      node_id: 'RULES-PROFILE',
      path: '.claude/core/index/rules-profiles.json',
      priority: 'MEDIUM',
      description: 'Dynamic rule profiles by agent domain (CORE/FRONTEND/BACKEND/QA/OPS/SECURITY/MASTER_PLUS)',
      hint: 'Read to determine which rules apply to current agent domain and tier',
      read_when: ['agent_execution', 'orchestration']
    },
    webosRoot: {
      node_id: 'WEBOS-ROOT',
      path: 'webos/CLAUDE.md',
      priority: 'MEDIUM',
      description: 'WebOS root: boot sequence, services, backend Vite plugins, Svelte 5 rules',
      hint: 'Read when working on WebOS shell, services, backend, or app registration',
      read_when: ['webos']
    },
    webosMaiStack: {
      node_id: 'WEBOS-MAISTACK',
      path: 'webos/src/apps/maistack/CLAUDE.md',
      priority: 'LOW',
      description: 'MaiStack AI IDE: providers, SessionManager, ChatEngine, CSRF, IPC',
      hint: 'Read when working on MaiStack chat IDE or provider adapters',
      read_when: ['webos']
    },
    webosDashboard: {
      node_id: 'WEBOS-DASHBOARD',
      path: 'webos/src/apps/mais-dashboard/CLAUDE.md',
      priority: 'LOW',
      description: '8-tab MAIS dashboard: lazy loading, design tokens, MetricsService, test strategy',
      hint: 'Read when working on MAIS dashboard panels or tokens',
      read_when: ['webos']
    }
  },

  // Scenario definitions - when to read what
  scenarios: {
    session_start: {
      trigger: 'session_init',
      description: 'Initial session context load',
      read: ['rules', 'sot', 'memory'],
      hint: 'Base knowledge load for any session. Stored patterns and knowledge arrive in the memory digest below; do not read the memory JSON files.'
    },
    agent_execution: {
      trigger: 'tool_call:Task',
      description: 'Launching a subagent',
      read: ['agents', 'memory', 'core', 'rulesProfile'],
      hint: 'You are a subagent. Read protocol + rules profile for your domain. Stored patterns arrive in the memory digest below. Temp files: .claude/Framework/temp/agents/'
    },
    command_execution: {
      trigger: 'user_command:/mais_*',
      description: 'User invoked workflow command',
      read: ['commands', 'core', 'memory', 'templates'],
      hint: 'User invoked workflow command. Read spec + scripts + templates.'
    },
    skill_invocation: {
      trigger: ['tool_call:Skill', 'user_command:/*'],
      description: 'Specific skill requested',
      read: ['skills', 'templates'],
      hint: 'Specific skill requested. Read skill documentation + templates if relevant.'
    },
    debugging: {
      trigger: ['error', 'exception', 'traceback'],
      description: 'Debugging mode',
      read: ['rules', 'core', 'framework', 'templates'],
      hint: 'Debugging mode. Check rules, error codes in templates, framework for logs.'
    },
    testing: {
      trigger: ['test', 'spec', 'e2e'],
      description: 'Testing mode',
      read: ['skills', 'core'],
      hint: 'Testing mode. Read QA-related skills and Scope Matrix for gates.'
    },
    webos: {
      trigger: ['webos', 'svelte', 'vite', 'maistack', 'mais-dashboard', 'webos-app'],
      description: 'WebOS subproject context',
      read: ['webosRoot', 'webosMaiStack', 'webosDashboard'],
      hint: 'Working on WebOS subproject. Load webos root + relevant app CLAUDE.md files.'
    }
  },

  // Cache configuration
  cache: {
    enabled: true,
    file: '.claude/Framework/cache/cascade-cache.json',
    ttl_by_scenario: {
      default: 24 * 60 * 60 * 1000,      // 24 horas
      session_start: 4 * 60 * 60 * 1000,  // 4 horas - cambia poco
      agent_execution: 12 * 60 * 60 * 1000, // 12 horas
      command_execution: 6 * 60 * 60 * 1000, // 6 horas
      skill_invocation: 48 * 60 * 60 * 1000, // 48 horas - skills son estables
      debugging: 2 * 60 * 60 * 1000,       // 2 horas - contexto cambia rapido
      testing: 8 * 60 * 60 * 1000          // 8 horas
    }
  },

  // Pattern matching weights for scenario detection
  detection_weights: {
    // Agent patterns
    agent_execution: 15,
    command_execution: 12,
    skill_invocation: 10,
    testing: 8,
    debugging: 6,

    // Threshold for detection
    threshold: 5
  }
};

module.exports = { CASCADE_CONFIG };
