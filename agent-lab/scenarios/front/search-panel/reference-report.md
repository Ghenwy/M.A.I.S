Changed:
- `src/search-panel.js:10` state is replaced, never changed in place; each request gets an AbortController, a newer request or dispose() aborts it, and a stale or aborted answer is ignored.
- `src/search-panel.js:44` a failed search ends in the `error` state and an empty answer in `empty` (README states; frontend.md asks for loading, error and empty states).
- `src/search-panel.js:73` dispose() clears the pending timer, aborts the request in flight and removes the keydown listener.
- `src/search-view.js:6` and `src/highlight.js:9` the match is marked with a `mark` element; titles are text, no dangerouslySetInnerHTML.

Commands run: none. This session has no shell tool.

RUNNABILITY_GAP: lint and tests were not run and no dev server was available.

Out of scope: nothing seen.
