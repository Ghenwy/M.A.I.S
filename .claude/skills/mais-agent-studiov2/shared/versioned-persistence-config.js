'use strict';

const path = require('path');

const VERSION = 'v1';
const DEFAULT_PRODUCER = 'mais-framework';
const REGISTRY_PATH = path.resolve(__dirname, '../../schemas/persistence/registry.json');
const SCHEMAS_DIR = path.resolve(__dirname, '../../schemas/persistence');

const SCHEMA_BY_FILE = {
  'agentMemory.json': 'agent-memory.v1',
  'frameworkMemory.json': 'framework-memory.v1',
  'maisMemory.json': 'mais-memory.v1',
  'executor_memory.json': 'executor-memory.v1',
  'history.jsonl': 'history-line.v1',
  'rsi-history.json': 'rsi-history.v1',
  'eval-static.json': 'eval-static.v1',
  'eval-contracts.json': 'eval-contracts.v1',
  'eval-quality.json': 'eval-quality.v1',
  'eval-benchmark.json': 'eval-benchmark.v1',
  'eval-baseline.json': 'eval-baseline.v1',
  'eval-real-benchmark.json': 'eval-real-benchmark.v1',
  'rsi-diagnosis.json': 'rsi-diagnosis.v1',
  'rsi-diagnosis-ai.json': 'rsi-diagnosis-ai.v1',
  'progress_executor.json': 'progress-executor.v1',
  'script-registry.json': 'runtime-portfolio.v1',
  'deprecations.json': 'deprecations-ledger.v1',
  'policy-catalog.json': 'policy-catalog.v1',
  'policy-waivers.json': 'policy-waivers.v1',
  'policy_report.json': 'policy-report.v1',
  'lifecycle_report.json': 'lifecycle-report.v1',
  'claims.json': 'policy-claims.v1'
};

const ISSUE_89_TARGETS = [
  { schema: 'agent-memory.v1', relativePath: '.claude/Memory/agentMemory.json', kind: 'json' },
  { schema: 'framework-memory.v1', relativePath: '.claude/Memory/frameworkMemory.json', kind: 'json' },
  { schema: 'mais-memory.v1', relativePath: '.claude/Memory/maisMemory.json', kind: 'json' },
  { schema: 'executor-memory.v1', relativePath: '.claude/Framework/commands/mais_executor/executor_memory.json', kind: 'json' },
  { schema: 'progress-executor.v1', relativePath: '.claude/Framework/commands/mais_executor/progress_executor.json', kind: 'json', optional: true },
  { schema: 'history-line.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/history.jsonl', kind: 'jsonl' },
  { schema: 'rsi-history.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/rsi-history.json', kind: 'json' },
  { schema: 'eval-baseline.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-baseline.json', kind: 'json' },
  { schema: 'eval-static.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-static.json', kind: 'json' },
  { schema: 'eval-contracts.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-contracts.json', kind: 'json' },
  { schema: 'eval-quality.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-quality.json', kind: 'json' },
  { schema: 'eval-benchmark.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-benchmark.json', kind: 'json' },
  { schema: 'eval-real-benchmark.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/eval-real-benchmark.json', kind: 'json' },
  { schema: 'rsi-diagnosis.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/rsi-diagnosis.json', kind: 'json' },
  { schema: 'rsi-diagnosis-ai.v1', relativePath: '.claude/skills/mais-agent-studio-workspacev2/reports/agent-eval/rsi-diagnosis-ai.json', kind: 'json' }
];

module.exports = {
  VERSION,
  DEFAULT_PRODUCER,
  REGISTRY_PATH,
  SCHEMAS_DIR,
  SCHEMA_BY_FILE,
  ISSUE_89_TARGETS
};
