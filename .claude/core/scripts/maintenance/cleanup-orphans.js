#!/usr/bin/env node
'use strict';
// @owner mais_tech_excell
// @module cleanup-orphans
// @domain maintenance

/**
 * cleanup-orphans.js
 * MAIS+ Framework
 *
 * Uses the policy/lifecycle report as the primary source of archive/remove
 * candidates. No hardcoded orphan inventory remains in this script.
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = getProjectRoot();
const LIFECYCLE_REPORT_PATH = path.join(PROJECT_ROOT, '.claude/Framework/reports/policy/latest/lifecycle_report.json');
const POLICY_REPORT_PATH = path.join(PROJECT_ROOT, '.claude/Framework/reports/policy/latest/policy_report.json');

const EXCLUDE_FROM_DELETION = [
  'mais-start.js',
  'mcp-setup.js',
  'agent-ranker.js',
  'confidence-scorer.js',
  'effort-tracker.js',
  'execution-graph-optimizer.js',
  'executor-bridge.js',
  'exit-plan-mode.js',
  'hash-validator.js',
  'progress-emitter.js',
  'reentry-detector.js',
  'bot-bridge-hook.js',
  'notification-hook.js',
  'build-icons.js',
  'build-tokens.js',
  'export-tokens.js'
];

function archiveScriptMetadata(script) {
  const archivePath = path.join(PROJECT_ROOT, '.claude/Framework/docs/ARCHIVED_SCRIPTS.md');
  const timestamp = new Date().toISOString();

  let archiveContent = '';
  if (fs.existsSync(archivePath)) {
    archiveContent = fs.readFileSync(archivePath, 'utf-8');
  } else {
    archiveContent = '# Archived Scripts - MAIS+ Framework\n\n';
    archiveContent += `**Last Updated**: ${timestamp}\n\n`;
    archiveContent += '## Archive Index\n\n';
  }

  archiveContent += `### ${script.file}\n`;
  archiveContent += `- **Lifecycle**: ${script.lifecycle}\n`;
  archiveContent += `- **Action**: ${script.action}\n`;
  archiveContent += `- **Archived**: ${timestamp}\n`;
  archiveContent += `- **Original Location**: \`${script.file}\`\n\n`;

  fs.writeFileSync(archivePath, archiveContent);
}

function deleteScript(script, dryRun = false) {
  const fullPath = path.join(PROJECT_ROOT, script.file);
  const fileName = path.basename(script.file);

  if (!fs.existsSync(fullPath)) {
    return { success: false, error: 'File not found', script };
  }

  if (EXCLUDE_FROM_DELETION.includes(fileName)) {
    return { success: false, error: 'EXCLUDED by safety list', script, excluded: true };
  }

  if (dryRun) {
    return { success: true, dryRun: true, script };
  }

  try {
    archiveScriptMetadata(script);
    fs.unlinkSync(fullPath);
    return { success: true, deleted: true, script };
  } catch (error) {
    return { success: false, error: error.message, script };
  }
}

function loadCandidates() {
  const lifecycle = readJson(LIFECYCLE_REPORT_PATH, null);
  const policy = readJson(POLICY_REPORT_PATH, null);
  if (!lifecycle || !policy) {
    throw new Error('Missing policy artifacts. Run policy-engine first.');
  }

  const actionsByTarget = new Map();
  for (const action of policy.actions || []) {
    if (!actionsByTarget.has(action.target)) {
      actionsByTarget.set(action.target, []);
    }
    actionsByTarget.get(action.target).push(action.action);
  }

  return (lifecycle.artifacts || [])
    .filter((artifact) => Array.isArray(artifact.policy_actions) && artifact.policy_actions.some((action) => action === 'archive-candidate' || action === 'remove-candidate'))
    .map((artifact) => ({
      file: artifact.path,
      lifecycle: artifact.lifecycle,
      action: artifact.policy_actions.includes('remove-candidate') ? 'remove-candidate' : 'archive-candidate'
    }));
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--force');
  const candidates = loadCandidates();

  console.log('MAIS+ Framework - Orphan Script Cleanup');
  console.log('='.repeat(60));
  console.log(`Mode: ${dryRun ? 'DRY-RUN (no deletions)' : 'LIVE (will delete files)'}`);
  console.log(`Target: ${candidates.length} lifecycle candidates`);
  console.log(`Excluded: ${EXCLUDE_FROM_DELETION.length} files (safety list)`);
  console.log('');

  const results = {
    timestamp: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    summary: {
      total: candidates.length,
      deleted: 0,
      excluded: 0,
      failed: 0
    },
    details: []
  };

  for (const script of candidates) {
    const result = deleteScript(script, dryRun);
    results.details.push(result);

    if (result.success) {
      results.summary.deleted += 1;
    } else if (result.excluded) {
      results.summary.excluded += 1;
    } else {
      results.summary.failed += 1;
    }
  }

  console.log(JSON.stringify(results, null, 2));
  if (!dryRun && results.summary.failed > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
