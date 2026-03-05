#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * Release Notes Generator - MAIS+ Framework v3.0
 * Simplified JavaScript version
 *
 * Usage:
 *   node release-notes.js --from=v1.0.0 --to=HEAD --version=1.1.0
 *   node release-notes.js --last-tag --version=2.0.0
 *   node release-notes.js --from=main --to=develop --format=json
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const {
  getGitCommits,
  categorizeCommit,
  isBreakingChange,
  formatDate,
  CATEGORIES
} = require('./common');

// Parse CLI args
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    from: null,
    to: 'HEAD',
    version: 'unreleased',
    lastTag: false,
    format: 'markdown',
    output: null
  };

  args.forEach(arg => {
    if (arg.startsWith('--from=')) {
      options.from = arg.split('=')[1];
    } else if (arg.startsWith('--to=')) {
      options.to = arg.split('=')[1];
    } else if (arg.startsWith('--version=')) {
      options.version = arg.split('=')[1];
    } else if (arg === '--last-tag') {
      options.lastTag = true;
    } else if (arg.startsWith('--format=')) {
      options.format = arg.split('=')[1];
    } else if (arg.startsWith('--output=')) {
      options.output = arg.split('=')[1];
    }
  });

  return options;
}

// Get last tag
function getLastTag() {
  try {
    return execSync('git describe --tags --abbrev=0', { encoding: 'utf-8' }).trim();
  } catch {
    return null;
  }
}

// Group commits by category
function groupCommits(commits) {
  const groups = {
    features: [],
    fixes: [],
    breaking: [],
    other: {}
  };

  const contributors = new Set();

  commits.forEach(commit => {
    contributors.add(commit.author);

    const cat = categorizeCommit(commit.subject);

    if (isBreakingChange(commit)) {
      groups.breaking.push({ ...commit, category: cat });
    }

    if (cat.name === 'NEW') {
      groups.features.push({ ...commit, category: cat });
    } else if (cat.name === 'FIX') {
      groups.fixes.push({ ...commit, category: cat });
    } else {
      if (!groups.other[cat.name]) {
        groups.other[cat.name] = [];
      }
      groups.other[cat.name].push({ ...commit, category: cat });
    }
  });

  return { groups, contributors: [...contributors].sort() };
}

// Render markdown
function renderMarkdown(data) {
  const { groups, contributors, version, from, to, date, totalCommits } = data;
  const lines = [];

  lines.push(`# Release ${version}`);
  lines.push(`**Date:** ${date}`);
  lines.push(`**Commits:** ${totalCommits}`);
  lines.push(`**Range:** \`${from}...${to}\``);
  lines.push('');

  // Breaking changes
  if (groups.breaking.length > 0) {
    lines.push('## [WARN] Breaking Changes');
    lines.push('');
    groups.breaking.forEach(bc => {
      lines.push(`- **${bc.subject}** (${bc.hash})`);
    });
    lines.push('');
  }

  // Features
  if (groups.features.length > 0) {
    lines.push('## [STAR] New Features');
    lines.push('');
    groups.features.forEach(f => {
      const subject = f.subject.replace(/^feat(\([^)]+\))?:\s*/i, '');
      lines.push(`- ${subject} (${f.hash})`);
    });
    lines.push('');
  }

  // Bug fixes
  if (groups.fixes.length > 0) {
    lines.push('## [BUG] Bug Fixes');
    lines.push('');
    groups.fixes.forEach(f => {
      const subject = f.subject.replace(/^fix(\([^)]+\))?:\s*/i, '');
      lines.push(`- ${subject} (${f.hash})`);
    });
    lines.push('');
  }

  // Other changes
  Object.entries(groups.other).forEach(([catName, commits]) => {
    if (commits.length > 0) {
      lines.push(`### ${catName}`);
      lines.push('');
      commits.slice(0, 10).forEach(c => {
        lines.push(`- ${c.subject} (${c.hash})`);
      });
      if (commits.length > 10) {
        lines.push(`  ... and ${commits.length - 10} more`);
      }
      lines.push('');
    }
  });

  // Contributors
  if (contributors.length > 0) {
    lines.push('## [PEOPLE] Contributors');
    lines.push('');
    lines.push(`Thanks to our ${contributors.length} contributors:`);
    contributors.forEach(c => lines.push(`- @${c}`));
    lines.push('');
  }

  return lines.join('\n');
}

// Render JSON
function renderJson(data) {
  const { groups, contributors, version, from, to, date, totalCommits } = data;

  return JSON.stringify({
    version,
    date,
    from_ref: from,
    to_ref: to,
    total_commits: totalCommits,
    features: groups.features.map(c => ({ hash: c.hash, subject: c.subject, author: c.author })),
    fixes: groups.fixes.map(c => ({ hash: c.hash, subject: c.subject, author: c.author })),
    breaking_changes: groups.breaking.map(c => ({ hash: c.hash, subject: c.subject })),
    contributors
  }, null, 2);
}

function main() {
  const options = parseArgs();

  // Determine from ref
  let from = options.from;
  if (options.lastTag) {
    from = getLastTag();
    if (from) {
      console.log(`Using last tag: ${from}`);
    } else {
      console.log('No tags found, using first commit');
      from = null;
    }
  }

  if (!from) {
    console.error('Error: --from or --last-tag is required');
    process.exit(1);
  }

  // Get commits
  console.log(`Generating release notes: ${from}...${options.to}`);
  const commits = getGitCommits({ fromRef: from, toRef: options.to });

  if (commits.length === 0) {
    console.error(`No commits found between ${from} and ${options.to}`);
    process.exit(1);
  }

  console.log(`Found ${commits.length} commits`);

  // Group commits
  const { groups, contributors } = groupCommits(commits);

  // Prepare data
  const data = {
    groups,
    contributors,
    version: options.version,
    from,
    to: options.to,
    date: new Date().toISOString().substring(0, 10),
    totalCommits: commits.length
  };

  // Render
  let content;
  if (options.format === 'json') {
    content = renderJson(data);
  } else {
    content = renderMarkdown(data);
  }

  // Output
  if (options.output) {
    fs.mkdirSync(path.dirname(options.output), { recursive: true });
    fs.writeFileSync(options.output, content, 'utf-8');
    console.log(`Release notes saved to: ${options.output}`);
  } else {
    console.log('\n' + content);
  }
}

main();
