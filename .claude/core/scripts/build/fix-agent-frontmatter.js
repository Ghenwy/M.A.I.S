#!/usr/bin/env node
'use strict';
// @owner mais_tech_excell
// @module fix-agent-frontmatter
// @domain build

/**
 * fix-agent-frontmatter.js
 * MAIS+ Framework v10.3.2
 *
 * Adds missing 'memory' field to agent frontmatter.
 * Target: 17 worker agents missing memory field.
 *
 * Usage:
 *   node .claude/core/scripts/build/fix-agent-frontmatter.js [--dry-run]
 *
 * Canonical memory value: "Session-based task execution, no persistent memory required."
 */

const fs = require('fs');
const path = require('path');
const { getProjectRoot } = require('../shared/project-root');

const PROJECT_ROOT = getProjectRoot();
const CANONICAL_MEMORY_VALUE = 'Session-based task execution, no persistent memory required.';

const AGENTS_MISSING_MEMORY = [
  '.claude/agents/mais_back_worker_one.md',
  '.claude/agents/mais_back_worker_three.md',
  '.claude/agents/mais_back_worker_two.md',
  '.claude/agents/mais_front_worker_one.md',
  '.claude/agents/mais_front_worker_three.md',
  '.claude/agents/mais_front_worker_two.md',
  '.claude/agents/mais_ops_docs_worker_one.md',
  '.claude/agents/mais_qa_worker_one.md',
  '.claude/agents/mais_qa_worker_three.md',
  '.claude/agents/mais_qa_worker_two.md',
  '.claude/agents/mais_sec_worker_one.md',
  '.claude/agents/mais_sec_worker_two.md',
  '.claude/agents/mais_styles_worker_one.md',
  '.claude/agents/mais_tech_worker_one.md'
];

function extractFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter = {};
  const lines = match[1].split('\n');

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim();
      frontmatter[key] = value;
    }
  }

  return {
    frontmatter,
    frontmatterText: match[1],
    startIndex: match.index,
    endIndex: match.index + match[0].length
  };
}

function hasMemoryField(frontmatter) {
  return frontmatter && frontmatter.memory !== undefined;
}

function addMemoryField(content, agentFile) {
  const parsed = extractFrontmatter(content);
  if (!parsed) {
    return { success: false, error: 'No frontmatter found' };
  }

  if (hasMemoryField(parsed.frontmatter)) {
    return { success: true, skipped: true, message: 'Memory field already exists' };
  }

  const { frontmatterText, startIndex, endIndex } = parsed;

  const newFrontmatterText = frontmatterText.trim() + `\nmemory: ${CANONICAL_MEMORY_VALUE}`;
  const newFrontmatterBlock = `---\n${newFrontmatterText}\n---`;

  const newContent =
    content.slice(0, startIndex) +
    newFrontmatterBlock +
    content.slice(endIndex);

  return {
    success: true,
    skipped: false,
    original: frontmatterText,
    updated: newFrontmatterText,
    newContent
  };
}

function fixAgentFrontmatter(agentFile, dryRun = false) {
  const fullPath = path.join(PROJECT_ROOT, agentFile);

  if (!fs.existsSync(fullPath)) {
    return { success: false, error: `File not found: ${agentFile}` };
  }

  const content = fs.readFileSync(fullPath, 'utf-8');
  const result = addMemoryField(content, agentFile);

  if (!result.success) {
    return result;
  }

  if (result.skipped) {
    return result;
  }

  if (dryRun) {
    return { success: true, skipped: false, dryRun: true };
  }

  if (!result.newContent) {
    return { success: false, error: 'No new content generated' };
  }

  fs.writeFileSync(fullPath, result.newContent);
  return { success: true, modified: true };
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');







  const results = {
    timestamp: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    summary: {
      total: AGENTS_MISSING_MEMORY.length,
      modified: 0,
      skipped: 0,
      failed: 0
    },
    details: []
  };

  for (const agentFile of AGENTS_MISSING_MEMORY) {
    const result = fixAgentFrontmatter(agentFile, dryRun);
    results.details.push({ file: agentFile, result });

    if (result.success) {
      if (result.skipped) {
        results.summary.skipped++;
      } else if (result.modified || result.dryRun) {
        results.summary.modified++;
      }
    } else {
      results.summary.failed++;
    }

    const status = result.success
      ? result.skipped
        ? '[SKIP]'
        : result.dryRun
          ? '[DRY]'
          : '[OK]'
      : '[FAIL]';


    if (!result.success && result.error) {

    }
  }








  if (!dryRun && results.summary.modified > 0) {
    const outputPath = path.join(PROJECT_ROOT, '.claude/Framework/temp/fix-agent-frontmatter.json');
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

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

module.exports = { fixAgentFrontmatter, AGENTS_MISSING_MEMORY };
