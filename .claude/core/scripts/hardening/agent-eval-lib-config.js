'use strict';
// @owner mais_back_one | @module agent-eval-lib-config | @domain hardening
// Limits and vocabularies for the static agent evaluation.
// Frontmatter vocabulary follows the Claude Code subagent reference
// (https://code.claude.com/docs/en/sub-agents.md, "Supported frontmatter fields").

const REQUIRED_FM_FIELDS = ['name', 'description'];

const SUPPORTED_FM_FIELDS = [
  'name', 'description', 'tools', 'disallowedTools', 'model', 'permissionMode', 'maxTurns',
  'autoCompactWindow', 'skills', 'mcpServers', 'hooks', 'memory', 'background', 'omitClaudeMd',
  'effort', 'isolation', 'color', 'initialPrompt', 'experimental'
];

const VALID_TOOLS = [
  'Read', 'Edit', 'Write', 'Grep', 'Glob', 'Bash', 'WebFetch', 'WebSearch',
  'Agent', 'Skill', 'NotebookEdit', 'TodoWrite', 'AskUserQuestion'
];
const WRITE_TOOLS = ['Edit', 'Write', 'NotebookEdit'];
const MCP_TOOL_PREFIX = 'mcp__';

const MODEL_ALIASES = ['sonnet', 'opus', 'haiku', 'fable', 'inherit'];
const MODEL_ID_PATTERN = /^claude-[a-z0-9.-]+$/;
const VALID_COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'cyan'];
const VALID_MEMORY_SCOPES = ['user', 'project', 'local'];
const VALID_EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
const VALID_PERMISSION_MODES = [
  'default', 'acceptEdits', 'auto', 'dontAsk', 'bypassPermissions', 'plan', 'manual'
];

// The description is always in the main conversation context: it pays rent on every turn.
const DESCRIPTION_LIMITS = { min: 50, max: 400 };

// Ceiling only. A short prompt that says what is needed is not a defect.
const BODY_TOKEN_LIMITS = { max: 1500, hardMax: 2500 };

// An agent that says it never edits must not carry the tools to do it.
// "read-only" alone is not a claim about the agent ("read-only validation of migrations").
const READ_ONLY_CLAIMS = [
  /^read-only\b/i,
  /\bread-only (?:agent|review|audit|scan|pass)\b/i,
  /\bnever (?:modif(?:y|ies)|edits?)\b/i,
  /\bwrites nothing\b/i
];

// Mechanisms earlier prompts cited as mandatory and that no script, hook or tool implements.
// A prompt that depends on one tells the agent to simulate.
const PHANTOM_MECHANISMS = [
  { id: 'heartbeat', pattern: /agent-heartbeat(?:\.jsonl)?/i },
  { id: 'domain-health', pattern: /domain-health\.json/i },
  { id: 'domain-contracts', pattern: /domain-contracts\//i },
  { id: 'audit-writer', pattern: /audit-writer\.js|mais-audit\.jsonl|recovery-log\.jsonl/i },
  { id: 'coordinate', pattern: /\bCOORDINATE\b/ },
  { id: 'cdis', pattern: /\bCDIS\b/ }
];

// Tools of the `mais` MCP server (.claude/CLAUDE.md, "MCP Infrastructure"): valid mais_* names in a prompt.
const MAIS_MCP_TOOLS = [
  'mais_memory_search', 'mais_memory_write', 'mais_health_check', 'mais_release_gate',
  'mais_context_search', 'mais_state_sync', 'mais_settings', 'mais_agent_lookup', 'mais_rag_query'
];

// Agents dispatched only by a skill (mais-rag-*). Evaluated like any other agent,
// listed separately in reports.
const SKILL_SCOPED_AGENT_PREFIXES = ['mais_rag_'];

const SCORING_WEIGHTS = { sc: 0.40, cq: 0.30, td: 0.30 };
const GRADE_THRESHOLDS = { 'S+': 95, S: 90, A: 85, B: 80, C: 75, D: 70 };
const CLASSIFICATION_THRESHOLDS = { ENTERPRISE: 90, PROFESSIONAL: 75 };
// A blocking defect (body over the hard ceiling, read-only claim with write tools) keeps the
// total under the critical threshold of 70 whatever the rest scores.
const BLOCKED_TOTAL_CAP = 69;

// Behavioural benchmark (agent-grader.js, agent-benchmark-runner.js, grade-report-bridge.js).
// Not used by the static evaluation.
const PHASE3_WEIGHTS = {
  emerald:    { BF: 0.25, SD: 0.25, TE: 0.15, TX: 0.10, OQ: 0.15, EH: 0.05, AP: 0.05, DQ: 0, RA: 0, CO: 0 },
  diamond:    { BF: 0.25, SD: 0.20, TE: 0.10, TX: 0,    OQ: 0.25, EH: 0.10, AP: 0.10, DQ: 0, RA: 0, CO: 0 },
  master:     { BF: 0.15, SD: 0.20, TE: 0.05, TX: 0,    OQ: 0.15, EH: 0.05, AP: 0.10, DQ: 0.25, RA: 0.05, CO: 0 },
  challenger: { BF: 0.10, SD: 0.15, TE: 0,    TX: 0,    OQ: 0.10, EH: 0.05, AP: 0.10, DQ: 0.20, RA: 0.15, CO: 0.15 }
};
const ALL_PHASE3_DIMENSIONS = ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO'];
const TIER_ACTIVE_DIMENSIONS = {
  emerald:    ['BF', 'SD', 'TE', 'TX', 'OQ', 'EH', 'AP'],
  diamond:    ['BF', 'SD', 'TE', 'OQ', 'EH', 'AP'],
  master:     ['BF', 'SD', 'TE', 'OQ', 'EH', 'AP', 'DQ', 'RA'],
  challenger: ['BF', 'SD', 'OQ', 'EH', 'AP', 'DQ', 'RA', 'CO']
};

module.exports = {
  REQUIRED_FM_FIELDS,
  SUPPORTED_FM_FIELDS,
  VALID_TOOLS,
  WRITE_TOOLS,
  MCP_TOOL_PREFIX,
  MODEL_ALIASES,
  MODEL_ID_PATTERN,
  VALID_COLORS,
  VALID_MEMORY_SCOPES,
  VALID_EFFORT_LEVELS,
  VALID_PERMISSION_MODES,
  DESCRIPTION_LIMITS,
  BODY_TOKEN_LIMITS,
  READ_ONLY_CLAIMS,
  PHANTOM_MECHANISMS,
  MAIS_MCP_TOOLS,
  SKILL_SCOPED_AGENT_PREFIXES,
  SCORING_WEIGHTS,
  GRADE_THRESHOLDS,
  CLASSIFICATION_THRESHOLDS,
  BLOCKED_TOTAL_CAP,
  PHASE3_WEIGHTS,
  ALL_PHASE3_DIMENSIONS,
  TIER_ACTIVE_DIMENSIONS
};
