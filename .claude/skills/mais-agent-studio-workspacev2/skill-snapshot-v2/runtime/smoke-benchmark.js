'use strict';

const { lintAgentFile } = require('./semantic-agent-linter');
const { buildIntentFingerprint } = require('./intent-fingerprint');
const { CONTRACT } = require('./studio-contract');

function runSmokeBenchmark(filePath) {
  const lint = lintAgentFile(filePath);
  const fingerprint = buildIntentFingerprint(filePath);
  const checks = [
    {
      name: 'frontmatter',
      passed: lint.errors.filter(error => error.includes('frontmatter') || error.includes('model') || error.includes('color')).length === 0,
      evidence: lint.errors.join(' | ') || 'frontmatter validated'
    },
    {
      name: 'scope_discipline',
      passed: fingerprint.negative_triggers.length > 0 && fingerprint.escalation_keywords.length > 0,
      evidence: 'negative=' + fingerprint.negative_triggers.length + ' escalation=' + fingerprint.escalation_keywords.length
    },
    {
      name: 'minimum_behavior',
      passed: fingerprint.positive_triggers.length >= 3 && fingerprint.task_flow_keywords.length >= 6,
      evidence: 'positive=' + fingerprint.positive_triggers.length + ' task_flow=' + fingerprint.task_flow_keywords.length
    }
  ];

  const passed = checks.every(check => check.passed);
  return {
    contract_version: CONTRACT.version,
    passed,
    score: Math.round((checks.filter(check => check.passed).length / checks.length) * 100),
    checks
  };
}

if (require.main === module) {
  const fileArg = process.argv.find(arg => arg.startsWith('--file='));
  if (!fileArg) {
    console.error('Usage: node smoke-benchmark.js --file=/abs/path/to/agent.md');
    process.exit(1);
  }
  const result = runSmokeBenchmark(fileArg.split('=')[1]);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.passed ? 0 : 1);
}

module.exports = { runSmokeBenchmark };
