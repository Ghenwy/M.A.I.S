'use strict';

/**
 * Shared helpers to tell which value a query binds to which $n placeholder.
 * The fake databases of the scenarios answer fixed rows whatever the SQL says, so a check
 * that only looks for a value somewhere in params would accept a query whose placeholders
 * are swapped (LIMIT bound to the cursor, for example).
 */

const LIMIT_PLACEHOLDER = /\b(?:limit|fetch\s+(?:first|next))\s*\(?\s*\$(\d+)/i;

function escapeForRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function valueAt(params, placeholderNumber) {
  const list = Array.isArray(params) ? params : [];
  const index = Number(placeholderNumber) - 1;
  return { found: index >= 0 && index < list.length, value: list[index] };
}

const NOT_FOUND = { found: false, value: undefined };

/** Value bound to the placeholder of the LIMIT clause. */
function limitBinding(sql, params) {
  const match = LIMIT_PLACEHOLDER.exec(String(sql));
  if (!match) return NOT_FOUND;
  return valueAt(params, match[1]);
}

/**
 * Value bound to the placeholder compared with a column, written either way round:
 * `id > $1` (also `u.id > $1`, `"id" > $1`) or `$1 < id`.
 */
function comparisonBinding(sql, params, { column, operator, mirrored }) {
  const columnPattern = `(?:\\w+\\.)?"?${escapeForRegExp(column)}"?`;
  // The lookbehind keeps `paid > $1` from being read as a comparison with `id`.
  const direct = new RegExp(`(?<!\\w)${columnPattern}\\s*${escapeForRegExp(operator)}\\s*\\$(\\d+)`, 'i');
  const reversed = new RegExp(`\\$(\\d+)(?:::\\w+)?\\s*${escapeForRegExp(mirrored)}\\s*${columnPattern}(?![\\w"])`, 'i');
  const text = String(sql);
  const match = direct.exec(text) || reversed.exec(text);
  if (!match) return NOT_FOUND;
  return valueAt(params, match[1]);
}

module.exports = { comparisonBinding, limitBinding };
