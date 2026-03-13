'use strict';
// @owner mais_tech_excell
// @module frontmatter-parser
// @domain shared

/**
 * Parse YAML-like frontmatter from markdown/toon content.
 * Supports both simple and complex formats (arrays, multiline strings, etc.)
 *
 * @param {string} content - File content with optional YAML frontmatter
 * @returns {{ frontmatter: Object | null, body: string }} Parsed frontmatter and remaining body
 */
function parseFrontmatter(content) {
  if (!content) {
    return { frontmatter: null, body: '' };
  }

  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);

  if (!match) {
    return { frontmatter: null, body: content };
  }

  const frontmatter = {};
  const lines = match[1].split('\n');
  let currentKey = null;
  let currentValue = '';
  let inMultilineString = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle multiline strings
    if (inMultilineString) {
      if (line.includes('"') && !line.endsWith('\\')) {
        currentValue += ' ' + line.trim();
        frontmatter[currentKey] = currentValue.replace(/^"|"$/g, '').replace(/\s+/g, ' ');
        inMultilineString = false;
        currentKey = null;
        currentValue = '';
      } else {
        currentValue += ' ' + line.trim();
      }
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    let value = line.slice(colonIndex + 1).trim();

    // Handle arrays
    if (value.startsWith('[') && value.endsWith(']')) {
      const inner = value.slice(1, -1).trim();
      frontmatter[key] = inner === '' ? [] : inner.split(',').map(s => s.trim().replace(/['"]/g, ''));
    }
    // Handle quoted strings
    else if (value.startsWith('"')) {
      if (value.endsWith('"') && value.length > 1) {
        frontmatter[key] = value.slice(1, -1);
      } else {
        inMultilineString = true;
        currentKey = key;
        currentValue = value;
      }
    }
    // Handle single-quoted strings
    else if (value.startsWith("'") && value.endsWith("'")) {
      frontmatter[key] = value.slice(1, -1);
    }
    // Handle plain values
    else {
      frontmatter[key] = value;
    }
  }

  const body = normalized.replace(/^---\n[\s\S]*?\n---\n/, '');
  return { frontmatter, body };
}

module.exports = { parseFrontmatter };
