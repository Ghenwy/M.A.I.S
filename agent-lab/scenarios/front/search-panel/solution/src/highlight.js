'use strict';

/**
 * Splits a title around the first case-insensitive match of the query, so the
 * view can mark it with elements instead of an HTML string.
 *
 * @returns {{before: string, match: string, after: string} | null} null when there is no match.
 */
function highlightParts(title, query) {
  if (query === '') return null;
  const index = title.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return null;
  const before = title.slice(0, index);
  const match = title.slice(index, index + query.length);
  const after = title.slice(index + query.length);
  return { before, match, after };
}

module.exports = { highlightParts };
