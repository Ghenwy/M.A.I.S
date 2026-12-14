'use strict';

// Wraps the first case-insensitive match of the query in a <mark>.
function highlight(title, query) {
  const index = title.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0 || query === '') return title;
  const before = title.slice(0, index);
  const match = title.slice(index, index + query.length);
  const after = title.slice(index + query.length);
  return `${before}<mark>${match}</mark>${after}`;
}

module.exports = { highlight };
