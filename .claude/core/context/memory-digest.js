'use strict';
/**
 * Memory digest for hook context.
 *
 * Builds a short text summary of the three memory files so that a
 * session or a subagent starts with the stored patterns and knowledge without
 * reading the JSON files. Never throws: a hook must not fail because memory is
 * missing or unreadable.
 */

const fs = require('fs');
const path = require('path');

const MEMORY_DIR_PARTS = ['.claude', 'Memory'];
const DIGEST_LIMITS = {
  maxChars: 2400,
  maxLineChars: 220,
  maxNegative: 6,
  maxPositive: 4,
  maxKnowledge: 5
};
const PROTECTED_SECTIONS = ['identity', 'language'];

function resolveRoot() {
  const envRoot = process.env.FRAMEWORK_ROOT || process.env.CLAUDE_PROJECT_DIR;
  if (envRoot) {
    return path.resolve(envRoot);
  }
  return path.resolve(__dirname, '..', '..', '..');
}

function readMemoryFile(root, fileName) {
  const filePath = path.join(root, ...MEMORY_DIR_PARTS, fileName);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const { readJson } = require('../scripts/shared/file-utils');
  return readJson(filePath, null);
}

function newestFirst(entries) {
  const copy = [...entries];
  copy.sort((left, right) => {
    const leftStamp = String(left.timestamp || left.timestamp_utc || left.date || '');
    const rightStamp = String(right.timestamp || right.timestamp_utc || right.date || '');
    return rightStamp.localeCompare(leftStamp);
  });
  return copy;
}

function oneLine(text) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (flat.length <= DIGEST_LIMITS.maxLineChars) {
    return flat;
  }
  const cut = flat.slice(0, DIGEST_LIMITS.maxLineChars - 3);
  return `${cut}...`;
}

// "when -> what to do": the trigger and the rule are the lesson; details are context
function describeEntry(entry) {
  const when = entry.trigger || entry.pattern || entry.details || '';
  const rule = entry.decision_rule || entry.avoid || entry.result || '';
  const text = rule ? `${when} -> ${rule}` : when;
  return oneLine(`- [${entry.id}] ${text}`);
}

function collectPatterns(maisMemory) {
  const { normalizeMaisMemory } = require('../scripts/shared/memory-normalizers');
  const sections = normalizeMaisMemory(maisMemory).behaviors.sections;
  const always = [];
  const positive = [];
  const negative = [];
  for (const [sectionName, section] of Object.entries(sections)) {
    const isProtected = PROTECTED_SECTIONS.includes(sectionName);
    if (isProtected) {
      always.push(...section.positive, ...section.negative);
      continue;
    }
    positive.push(...section.positive);
    negative.push(...section.negative);
  }
  return { always, positive, negative };
}

function buildSections(root) {
  const { listFrameworkMemoryEntries } = require('../scripts/shared/memory-normalizers');
  const sections = [];

  const maisMemory = readMemoryFile(root, 'maisMemory.json');
  if (maisMemory) {
    const patterns = collectPatterns(maisMemory);
    const avoid = newestFirst(patterns.negative).slice(0, DIGEST_LIMITS.maxNegative);
    const repeat = newestFirst(patterns.positive).slice(0, DIGEST_LIMITS.maxPositive);
    if (patterns.always.length > 0) {
      sections.push({ title: 'Identity and language (always apply):', entries: patterns.always.map(describeEntry), isProtected: true });
    }
    if (avoid.length > 0) {
      sections.push({ title: 'Avoid (learned mistakes, newest first):', entries: avoid.map(describeEntry), isProtected: false });
    }
    if (repeat.length > 0) {
      sections.push({ title: 'Repeat (what worked, newest first):', entries: repeat.map(describeEntry), isProtected: false });
    }
  }

  const frameworkMemory = readMemoryFile(root, 'frameworkMemory.json');
  if (frameworkMemory) {
    const knowledge = listFrameworkMemoryEntries(frameworkMemory);
    const recent = newestFirst(knowledge).slice(0, DIGEST_LIMITS.maxKnowledge);
    if (recent.length > 0) {
      sections.push({ title: 'Project knowledge (newest first):', entries: recent.map(describeEntry), isProtected: false });
    }
  }

  return sections;
}

/**
 * Lines of one section that fit in the remaining budget. A protected section
 * (identity, language) is never cut: those patterns are never archived and
 * must always reach the session. The others give up their last entries.
 */
function fitSection(section, remainingChars) {
  if (section.isProtected) {
    return [section.title, ...section.entries, ''];
  }
  const lines = [section.title];
  let used = section.title.length + 1;
  for (const entry of section.entries) {
    const cost = entry.length + 1;
    if (used + cost > remainingChars) {
      break;
    }
    lines.push(entry);
    used += cost;
  }
  if (lines.length === 1) {
    return [];
  }
  lines.push('');
  return lines;
}

function countChars(lines) {
  let total = 0;
  for (const line of lines) {
    total += line.length + 1;
  }
  return total;
}

/**
 * @param {string} [root] - Project root (defaults to FRAMEWORK_ROOT / CLAUDE_PROJECT_DIR / repo root)
 * @returns {string} Digest text, or '' when there is nothing stored
 */
function buildMemoryDigest(root) {
  try {
    const sections = buildSections(root || resolveRoot());
    if (sections.length === 0) {
      return '';
    }
    const header = ['**MAIS+ Memory digest** (stored patterns and knowledge; do not read the memory JSON files)', ''];
    const footer = [
      'More: search with the `mais_memory_search` MCP tool or `node .claude/core/scripts/context/tfidf-search.js "<query>"`.',
      'Save a learning: `/mais-learn`, or `node .claude/core/scripts/operativa/memory-bank-writer.js --framework|--mais`.'
    ];
    const body = [];
    let remainingChars = DIGEST_LIMITS.maxChars - countChars(header) - countChars(footer);
    for (const section of sections) {
      const sectionLines = fitSection(section, remainingChars);
      body.push(...sectionLines);
      remainingChars -= countChars(sectionLines);
    }
    const lines = [...header, ...body, ...footer];
    return lines.join('\n');
  } catch (_error) {
    // A hook must not fail because memory is unreadable; the session starts without the digest
    return '';
  }
}

module.exports = { buildMemoryDigest, DIGEST_LIMITS };
