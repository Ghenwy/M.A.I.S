'use strict';
/**
 * Memory digest for hook context.
 *
 * Builds a short, bounded text summary of the three memory files so that a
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

function describeEntry(entry) {
  const body = entry.details || entry.pattern || '';
  const rule = entry.decision_rule || entry.avoid || entry.result || '';
  const text = rule ? `${body} -> ${rule}` : body;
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
      sections.push(['Identity and language (always apply):', patterns.always.map(describeEntry)]);
    }
    if (avoid.length > 0) {
      sections.push(['Avoid (learned mistakes, newest first):', avoid.map(describeEntry)]);
    }
    if (repeat.length > 0) {
      sections.push(['Repeat (what worked, newest first):', repeat.map(describeEntry)]);
    }
  }

  const frameworkMemory = readMemoryFile(root, 'frameworkMemory.json');
  if (frameworkMemory) {
    const knowledge = listFrameworkMemoryEntries(frameworkMemory);
    const recent = newestFirst(knowledge).slice(0, DIGEST_LIMITS.maxKnowledge);
    if (recent.length > 0) {
      sections.push(['Project knowledge (newest first):', recent.map(describeEntry)]);
    }
  }

  return sections;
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
    const lines = ['**MAIS+ Memory digest** (stored patterns and knowledge; do not read the memory JSON files)', ''];
    for (const [title, entries] of sections) {
      lines.push(title, ...entries, '');
    }
    lines.push('More: search with the `mais_memory_search` MCP tool or `node .claude/core/scripts/context/tfidf-search.js "<query>"`.');
    lines.push('Save a learning: `/mais-learn`, or `node .claude/core/scripts/operativa/memory-bank-writer.js --framework|--mais`.');
    const digest = lines.join('\n');
    if (digest.length <= DIGEST_LIMITS.maxChars) {
      return digest;
    }
    const cut = digest.slice(0, DIGEST_LIMITS.maxChars - 16);
    return `${cut}\n[digest cut]`;
  } catch (_error) {
    // A hook must not fail because memory is unreadable; the session starts without the digest
    return '';
  }
}

module.exports = { buildMemoryDigest, DIGEST_LIMITS };
