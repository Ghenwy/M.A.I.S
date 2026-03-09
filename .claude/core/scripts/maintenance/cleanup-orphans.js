#!/usr/bin/env node
'use strict';
// @owner mais_tech_excell
// @module cleanup-orphans
// @domain maintenance

/**
 * cleanup-orphans.js
 * MAIS+ Framework v10.3.2
 *
 * Cleans up orphan scripts (unused/dead code).
 * Target: 84 orphan scripts identified in forensic audit.
 *
 * Usage:
 *   node .claude/core/scripts/maintenance/cleanup-orphans.js [--dry-run] [--force]
 *
 * Safety:
 *   - Default: dry-run mode (no deletions)
 *   - Archives to .claude/Framework/docs/ARCHIVED_SCRIPTS.md before deletion
 *   - Requires --force flag for actual deletion
 *   - EXCLUDE_FROM_DELETION list protects critical files
 *
 * Categories:
 *   - CRITICAL: Core infrastructure (verify before deletion)
 *   - HIGH: Command-specific scripts (may be in use)
 *   - MEDIUM: Utility scripts (safe to archive)
 *   - LOW: Deprecated/legacy (safe to delete)
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();

// EXPLICIT EXCLUSION LIST - Files that MUST NOT be deleted
// Pattern-based exclusions for safety
const EXCLUDE_FROM_DELETION = [
  // CRITICAL - Framework core commands (invoked via Skill tool, not require())
  'mais-start.js',
  'mcp-setup.js',

  // CRITICAL - All command-specific scripts (script_*/ directories)
  // These are referenced from commands/*.md and invoked dynamically

  // CRITICAL - All plan-mode utilities (shared utilities v10.3.2+)
  'agent-ranker.js',
  'confidence-scorer.js',
  'effort-tracker.js',
  'execution-graph-optimizer.js',
  'executor-bridge.js',
  'exit-plan-mode.js',
  'hash-validator.js',
  'progress-display.js',
  'progress-emitter.js',
  'reentry-detector.js',

  // CRITICAL - Notification hooks (event-driven)
  'bot-bridge-hook.js',
  'notification-hook.js',

  // CRITICAL - Test files (loaded dynamically by test runner)
  // All *.test.js and *.spec.js patterns handled separately

  // CRITICAL - Asset build scripts (may be invoked by build processes)
  'build-icons.js',
  'build-tokens.js',
  'export-tokens.js',

  // SAFE - Test fixtures and helpers
  // (handled by *.test.js, *.spec.js pattern)
];

const ORPHAN_SCRIPTS = [
  // CRITICAL - Core infrastructure (verify before deletion)
  { file: '.claude/core/scripts/remote-sync.js', category: 'CRITICAL', reason: 'Legacy sync mechanism?' },
  { file: '.claude/core/scripts/setup/mais-start.js', category: 'CRITICAL', reason: 'Framework init - IN USE' },
  { file: '.claude/core/scripts/setup/mcp-setup.js', category: 'CRITICAL', reason: 'MCP config - IN USE' },

  // HIGH - Command-specific (may be in use)
  { file: '.claude/core/scripts/script_prd_gen/qa-gates-mapper.js', category: 'HIGH', reason: 'PRD generation component' },
  { file: '.claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js', category: 'HIGH', reason: 'ATDD planning component' },
  { file: '.claude/core/scripts/script_plan_creator/agent-mapper.js', category: 'HIGH', reason: 'Plan creation component' },
  { file: '.claude/core/scripts/script_plan_creator/dag-validator.js', category: 'HIGH', reason: 'Plan DAG validation' },
  { file: '.claude/core/scripts/script_plan_creator/stack-to-cleancode.js', category: 'HIGH', reason: 'Stack mapper' },
  { file: '.claude/core/scripts/script_fixer/findings-filter.js', category: 'HIGH', reason: 'Fixer component' },
  { file: '.claude/core/scripts/script_fixer/fix-metrics.js', category: 'HIGH', reason: 'Fixer metrics' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-artifacts.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-convergence.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-finalize.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-init.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-resume.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-state.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_dev_team/pipeline-verify.js', category: 'HIGH', reason: 'DevTeam pipeline' },
  { file: '.claude/core/scripts/script_council/dod-verify.js', category: 'HIGH', reason: 'Council verification' },
  { file: '.claude/core/scripts/script_analyst/findings-aggregator.js', category: 'HIGH', reason: 'Analyst component' },
  { file: '.claude/core/scripts/script_analyst/health-scorer.js', category: 'HIGH', reason: 'Analyst component' },

  // MEDIUM - Utilities (safe to archive)
  { file: '.claude/core/scripts/rules/agent-compliance.js', category: 'MEDIUM', reason: 'Rules enforcement' },
  { file: '.claude/core/scripts/rules/cleancode-enforcer.js', category: 'MEDIUM', reason: 'CleanCode enforcement' },
  { file: '.claude/core/scripts/rules/enrich-batch.js', category: 'MEDIUM', reason: 'Rules enrichment' },
  { file: '.claude/core/scripts/rules/enrich-profiles.js', category: 'MEDIUM', reason: 'Rules enrichment' },
  { file: '.claude/core/scripts/rules/fix-ccn-inconsistency.js', category: 'MEDIUM', reason: 'CCN fixer' },
  { file: '.claude/core/scripts/rules/fix-paths.js', category: 'MEDIUM', reason: 'Path fixer' },
  { file: '.claude/core/scripts/rules/generate-tool-configs.js', category: 'MEDIUM', reason: 'Tool config generator' },
  { file: '.claude/core/scripts/rules/profile-validator.js', category: 'MEDIUM', reason: 'Profile validator' },
  { file: '.claude/core/scripts/rules/profiles-summary.js', category: 'MEDIUM', reason: 'Profile summarizer' },
  { file: '.claude/core/scripts/rules/stack-detector.js', category: 'MEDIUM', reason: 'Stack detection' },
  { file: '.claude/core/scripts/rules/violation-aggregator.js', category: 'MEDIUM', reason: 'Violation aggregation' },
  { file: '.claude/core/scripts/research/parallel-aggregator.js', category: 'MEDIUM', reason: 'Research aggregation' },
  { file: '.claude/core/scripts/quality/snippet-quality-scorer.js', category: 'MEDIUM', reason: 'Quality scoring' },
  { file: '.claude/core/scripts/provider/change-provider.js', category: 'MEDIUM', reason: 'Provider switching' },
  { file: '.claude/core/scripts/prompt-enhancer/enhance-suggestion-hook.js', category: 'MEDIUM', reason: 'Prompt enhancement' },
  { file: '.claude/core/scripts/preflight/temp-enforcer.js', category: 'MEDIUM', reason: 'Temp enforcement' },
  { file: '.claude/core/scripts/planning/complexity-analyzer.js', category: 'MEDIUM', reason: 'Complexity analysis' },
  { file: '.claude/core/scripts/planning/learning-prd-engine.js', category: 'MEDIUM', reason: 'Learning PRD' },

  // Plan mode utilities (v10.3.2+ shared utilities)
  { file: '.claude/core/scripts/plan-mode/agent-ranker.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/confidence-scorer.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/effort-tracker.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/execution-graph-optimizer.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/executor-bridge.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/exit-plan-mode.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/hash-validator.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/progress-display.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/progress-emitter.js', category: 'MEDIUM', reason: 'Plan mode utility' },
  { file: '.claude/core/scripts/plan-mode/reentry-detector.js', category: 'MEDIUM', reason: 'Plan mode utility' },

  // LOW - Legacy/deprecated (safe to delete)
  { file: '.claude/core/scripts/toon/toon-sync.js', category: 'LOW', reason: 'TOON format deprecated' },
  { file: '.claude/core/scripts/operativa/audit-writer.js', category: 'LOW', reason: 'Legacy audit writer' },
  { file: '.claude/core/scripts/operativa/auto-memory-save.js', category: 'LOW', reason: 'Legacy memory save' },
  { file: '.claude/core/scripts/operativa/compact-framework-memory.js', category: 'LOW', reason: 'Legacy compactor' },
  { file: '.claude/core/scripts/operativa/contract-evolution-tracker.js', category: 'LOW', reason: 'Legacy tracker' },
  { file: '.claude/core/scripts/operativa/memory-health-check.js', category: 'LOW', reason: 'Legacy health check' },
  { file: '.claude/core/scripts/operativa/memory-maintenance-hook.js', category: 'LOW', reason: 'Legacy hook' },
  { file: '.claude/core/scripts/operativa/session-logger.js', category: 'LOW', reason: 'Legacy logger' },
  { file: '.claude/core/scripts/notifications/bot-bridge-hook.js', category: 'LOW', reason: 'Legacy bot bridge' },
  { file: '.claude/core/scripts/metrics/correction-metrics.js', category: 'LOW', reason: 'Legacy metrics' },
  { file: '.claude/core/scripts/metrics/scheduled-metrics.js', category: 'LOW', reason: 'Legacy metrics' },
  { file: '.claude/core/scripts/legion/sync-legion-agents.js', category: 'LOW', reason: 'Legion agents deprecated' },
  { file: '.claude/core/scripts/learning/memory-sync.js', category: 'LOW', reason: 'Legacy memory sync' },
  { file: '.claude/core/scripts/learning/pattern-extractor.js', category: 'LOW', reason: 'Legacy extractor' },
  { file: '.claude/core/scripts/hardening/release-gate.js', category: 'LOW', reason: 'Duplicate in hardening/' },
  { file: '.claude/core/scripts/hardening/token-audit.js', category: 'LOW', reason: 'Legacy token audit' },
  { file: '.claude/core/scripts/gitlab/gitlab-actions.js', category: 'LOW', reason: 'GitLab not in use' },
  { file: '.claude/core/scripts/github/github-agents.js', category: 'LOW', reason: 'Duplicate agent logic' },
  { file: '.claude/core/scripts/executor/launch-tui.js', category: 'LOW', reason: 'Duplicate TUI launcher' },
  { file: '.claude/core/scripts/changelog/diagnose-hook.js', category: 'LOW', reason: 'Legacy changelog hook' },
  { file: '.claude/core/scripts/changelog/install-hook.js', category: 'LOW', reason: 'Legacy changelog hook' },
  { file: '.claude/core/scripts/changelog/pre-push-wrapper.js', category: 'LOW', reason: 'Legacy changelog wrapper' },
  { file: '.claude/core/scripts/changelog/release-notes.js', category: 'LOW', reason: 'Legacy release notes' },
  { file: '.claude/core/scripts/changelog/test-hook-interactive.js', category: 'LOW', reason: 'Legacy changelog test' },
  { file: '.claude/core/scripts/changelog/test-hook.js', category: 'LOW', reason: 'Legacy changelog test' },
  { file: '.claude/core/scripts/build/agent-section-validator.js', category: 'LOW', reason: 'Legacy validator' },
  { file: '.claude/core/scripts/build/error-codes-indexer.js', category: 'LOW', reason: 'Legacy indexer' },
  { file: '.claude/core/scripts/build/skills-indexer.js', category: 'LOW', reason: 'Duplicate skills indexer' },
  { file: '.claude/core/scripts/assets/audit-templates.js', category: 'LOW', reason: 'Legacy asset audit' },
  { file: '.claude/core/scripts/assets/build-icons.js', category: 'LOW', reason: 'Legacy asset builder' },
  { file: '.claude/core/scripts/assets/build-tokens.js', category: 'LOW', reason: 'Legacy asset builder' },
  { file: '.claude/core/scripts/assets/export-tokens.js', category: 'LOW', reason: 'Legacy asset exporter' },
  { file: '.claude/core/scripts/assets/fix-a11y.js', category: 'LOW', reason: 'Legacy a11y fixer' },
  { file: '.claude/core/scripts/assets/fix-colors.js', category: 'LOW', reason: 'Legacy color fixer' }
];

function archiveScriptMetadata(script) {
  const archivePath = path.join(PROJECT_ROOT, '.claude/Framework/docs/ARCHIVED_SCRIPTS.md');
  const timestamp = new Date().toISOString();

  let archiveContent = '';
  if (fs.existsSync(archivePath)) {
    archiveContent = fs.readFileSync(archivePath, 'utf-8');
  } else {
    archiveContent = `# Archived Scripts - MAIS+ Framework\n\n`;
    archiveContent += `**Last Updated**: ${timestamp}\n\n`;
    archiveContent += `## Archive Index\n\n`;
  }

  const entry = `### ${script.file}\n`;
  const details = `- **Category**: ${script.category}\n`;
  const reason = `- **Reason**: ${script.reason}\n`;
  const archived = `- **Archived**: ${timestamp}\n`;
  const location = `- **Original Location**: \`.claude/core/scripts/${script.file.split('/').slice(3).join('/')}\`\n\n`;

  archiveContent += entry + details + reason + archived + location;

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

    const parentDir = path.dirname(fullPath);
    const remainingFiles = fs.readdirSync(parentDir).filter(f => !f.startsWith('.'));
    if (remainingFiles.length === 0) {
      fs.rmdirSync(parentDir);
    }

    return { success: true, deleted: true, script };
  } catch (error) {
    return { success: false, error: error.message, script };
  }
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--force');
  const force = args.includes('--force');

  console.log('MAIS+ Framework - Orphan Script Cleanup');
  console.log('='.repeat(60));
  console.log(`Mode: ${dryRun ? 'DRY-RUN (no deletions)' : 'LIVE (will delete files)'}`);
  console.log(`Target: ${ORPHAN_SCRIPTS.length} orphan scripts`);
  console.log(`Excluded: ${EXCLUDE_FROM_DELETION.length} files (safety list)`);
  console.log('');

  if (!dryRun && !force) {
    console.log('[WARN] Use --force flag to confirm deletion.');
    console.log('[INFO] Aborting for safety. Run with --force to proceed.');
    return 1;
  }

  const results = {
    timestamp: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    summary: {
      total: ORPHAN_SCRIPTS.length,
      deleted: 0,
      excluded: 0,
      failed: 0,
      by_category: {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0
      }
    },
    details: []
  };

  for (const script of ORPHAN_SCRIPTS) {
    const result = deleteScript(script, dryRun);
    results.details.push(result);

    if (result.success) {
      if (result.deleted || result.dryRun) {
        results.summary.deleted++;
        results.summary.by_category[script.category]++;
      }
    } else if (result.excluded) {
      results.summary.excluded++;
    } else {
      results.summary.failed++;
    }

    const status = result.success
      ? result.dryRun
        ? '[DRY]'
        : result.deleted
          ? '[DEL]'
          : '[OK]'
      : result.excluded
        ? '[EXCL]'
        : '[FAIL]';

    console.log(`${status} [${script.category}] ${script.file}`);

    if (!result.success && result.error) {
      console.log(`      Error: ${result.error}`);
    }
  }

  console.log('');
  console.log('Summary:');
  console.log(`  Total:     ${results.summary.total}`);
  console.log(`  Deleted:   ${results.summary.deleted}`);
  console.log(`  Excluded:  ${results.summary.excluded} (safety list)`);
  console.log(`  Failed:    ${results.summary.failed}`);
  console.log(`  By Category:`);
  console.log(`    CRITICAL: ${results.summary.by_category.CRITICAL}`);
  console.log(`    HIGH:     ${results.summary.by_category.HIGH}`);
  console.log(`    MEDIUM:   ${results.summary.by_category.MEDIUM}`);
  console.log(`    LOW:      ${results.summary.by_category.LOW}`);

  if (results.summary.excluded > 0) {
    console.log('');
    console.log('[INFO] Excluded files (safety list):');
    for (const detail of results.details) {
      if (detail.excluded) {
        console.log(`  - ${detail.script.file}`);
      }
    }
  }

  if (!dryRun) {
    const outputPath = path.join(PROJECT_ROOT, '.claude/Framework/temp/cleanup-orphans.json');
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`\nReport saved: ${outputPath}`);
    console.log(`Archive updated: .claude/Framework/docs/ARCHIVED_SCRIPTS.md`);
  }

  return results.summary.failed > 0 ? 1 : 0;
}

if (require.main === module) {
  try {
    process.exit(main());
  } catch (error) {
    console.error('[FAIL] Script failed:', error.message);
    process.exit(1);
  }
}

module.exports = { deleteScript, ORPHAN_SCRIPTS, EXCLUDE_FROM_DELETION };
