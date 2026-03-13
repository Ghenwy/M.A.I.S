'use strict';

const { buildIntentFingerprint } = require('./intent-fingerprint');
const { lintAgentFile } = require('./semantic-agent-linter');

function diffList(beforeItems, afterItems) {
  const beforeSet = new Set(beforeItems || []);
  const afterSet = new Set(afterItems || []);
  return {
    added: Array.from(afterSet).filter(item => !beforeSet.has(item)),
    removed: Array.from(beforeSet).filter(item => !afterSet.has(item))
  };
}

function buildDifferentialDiagnosis(beforeFile, afterFile) {
  const before = buildIntentFingerprint(beforeFile);
  const after = buildIntentFingerprint(afterFile);
  const beforeLint = lintAgentFile(beforeFile);
  const afterLint = lintAgentFile(afterFile);

  const diffs = {
    positive_triggers: diffList(before.positive_triggers, after.positive_triggers),
    negative_triggers: diffList(before.negative_triggers, after.negative_triggers),
    delegate_targets: diffList(before.delegate_targets, after.delegate_targets),
    escalation_keywords: diffList(before.escalation_keywords, after.escalation_keywords),
    tone_markers: diffList(before.tone_markers, after.tone_markers),
    ap_codes: diffList(before.ap_codes, after.ap_codes)
  };

  const materialChange =
    diffs.positive_triggers.added.length + diffs.positive_triggers.removed.length +
    diffs.negative_triggers.added.length + diffs.negative_triggers.removed.length +
    diffs.delegate_targets.added.length + diffs.delegate_targets.removed.length > 4;

  const driftLevel = materialChange || afterLint.errors.length > beforeLint.errors.length
    ? 'material'
    : 'low';

  return {
    before_agent: before.agent_name,
    after_agent: after.agent_name,
    token_delta: after.token_estimate - before.token_estimate,
    lint_delta: {
      errors: afterLint.errors.length - beforeLint.errors.length,
      warnings: afterLint.warnings.length - beforeLint.warnings.length
    },
    drift_level: driftLevel,
    diffs,
    summary: [
      'Trigger delta: +' + diffs.positive_triggers.added.length + '/-' + diffs.positive_triggers.removed.length,
      'Negative delta: +' + diffs.negative_triggers.added.length + '/-' + diffs.negative_triggers.removed.length,
      'Delegate delta: +' + diffs.delegate_targets.added.length + '/-' + diffs.delegate_targets.removed.length,
      'Lint delta: errors=' + (afterLint.errors.length - beforeLint.errors.length) + ' warnings=' + (afterLint.warnings.length - beforeLint.warnings.length)
    ].join(' | ')
  };
}

if (require.main === module) {
  const beforeArg = process.argv.find(arg => arg.startsWith('--before='));
  const afterArg = process.argv.find(arg => arg.startsWith('--after='));
  if (!beforeArg || !afterArg) {
    console.error('Usage: node differential-diagnosis.js --before=/path/a.md --after=/path/b.md');
    process.exit(1);
  }
  console.log(JSON.stringify(buildDifferentialDiagnosis(beforeArg.split('=')[1], afterArg.split('=')[1]), null, 2));
}

module.exports = { buildDifferentialDiagnosis };
