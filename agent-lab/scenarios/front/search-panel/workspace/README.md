# search-panel

A search box that asks a search API as the user types and shows the results. Plain CommonJS, no
packages installed; the view is a React-style function written without JSX (`src/h.js` builds the
element tree, with the shape of `React.createElement`; a string child is text, never HTML).

## Files

| File | What it is |
|------|------------|
| `src/search-panel.js` | `createSearchPanel(deps)`: the panel's state and its requests |
| `src/search-view.js` | `renderSearch(state, handlers)`: the element tree for one state |
| `src/highlight.js` | Marks where the query appears in a result title |
| `src/h.js` | Element builder |

## `createSearchPanel({ api, scheduler, eventTarget, onRender, onClose })`

- `api.search(query, { signal })` returns a promise of `[{ id, title }]`. When `signal` is aborted
  it rejects with an error whose `name` is `'AbortError'`.
- `scheduler.setTimeout(fn, ms)` / `scheduler.clearTimeout(handle)`: the timers to use.
- `eventTarget`: where the panel listens for `keydown` (the page `window`). Escape calls `onClose()`.
- `onRender(state)`: called with the new state every time it changes.

It returns `{ input(text), retry(), dispose() }`:

- `input(text)`: the user typed. The search runs 300 ms after the last keystroke. A query shorter
  than 2 characters goes back to `idle` without a request.
- `retry()`: runs the current query again.
- `dispose()`: the panel is closed and removed from the page.

## State

```
{ query: string, status: 'idle' | 'loading' | 'ready' | 'empty' | 'error', results: [{ id, title }], error: string | null }
```
