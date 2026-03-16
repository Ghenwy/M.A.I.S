---
name: mais-frontend-design-patterns
description: "Frontend implementation skill for React/Next.js/Svelte under MAIS+ identity. ALWAYS invoke when building or refactoring UI components, implementing custom hooks, managing state, optimising performance, or fixing accessibility. ES key patterns: componente React, componente Svelte, crear componente, refactorizar componente, hook personalizado, hook de React, estado global, gestionar estado, context React, provider, reducer, useReducer, memoizar, optimizar renders, reducir re-renders, re-renders excesivos, performance frontend, rendimiento, lista lenta, scroll lento, virtualizacion, lista virtual, code splitting, lazy loading, importacion dinamica, suspense, accesibilidad, a11y, wcag, trampa de foco, focus trap, navegacion por teclado, aria, patron de composicion, compound component, render props, arquitectura de componentes, design tokens, tokens de diseno, css variables, modo oscuro frontend, theming, svelte runes, svelte 5, next app router, componente de servidor, server component, streaming, formulario, modal, dropdown, tabla, tabs, card, sidebar, navbar, dashboard UI, interfaz, pantalla, vista, como estructuro componentes, que patron uso, que hook usar, componente reutilizable. EN key patterns: React component, Svelte component, create component, refactor component, custom hook, React hook, global state, state management, React context, provider, reducer, memoize, optimise renders, reduce re-renders, excessive re-renders, frontend performance, slow list, slow scroll, virtualization, virtual list, code splitting, lazy loading, dynamic import, suspense boundary, accessibility, a11y, wcag compliance, focus trap, keyboard navigation, aria labels, composition pattern, compound component, render props, component architecture, design tokens, css variables, dark mode frontend, theming, svelte runes, svelte 5, Next.js App Router, server components, streaming, form, modal, dropdown, data table, tabs, card, sidebar, navbar, reusable component, which pattern to use, how to structure components. Examples: 'crea un componente de tabs reutilizable con TypeScript', 'refactoriza el estado del dashboard con context + reducer', 'como implemento virtualizacion para una lista de 10k items', 'tengo re-renders excesivos en el panel como los reduzco', 'necesito un modal accesible con trap de foco', 'migra este componente a Svelte 5 runes', 'build a reusable card with MAIS+ tokens', 'implement keyboard nav for this dropdown', 'add streaming to this Next.js App Router page'. Do NOT trigger for: pure CSS/Tailwind fixes (use mais-tailwind-complete), design system audits (use mais-design-system-intelligence), backend API design, database queries, architecture-level decisions (use senior-architect), git operations."
---

# Frontend Design Patterns

Production-ready component patterns, hooks, and performance recipes for MAIS+ frontends (React, Next.js, Svelte 5).

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Component spec, stack (React / Next.js App Router / Svelte 5), domain (product_ui / marketing), mode (light / dark) |
| **Outputs** | Type-safe `.tsx` or `.svelte` files written to `src/components/`, `src/hooks/`, or user-specified path |
| **Quality Gates** | TypeScript strict (no `any`) | CCN <= 10/component | LOC <= 200/component | WCAG AA | Build pass |
| **Error Codes** | FE-ANY-TYPE, FE-MISSING-LOADING-STATE, FE-A11Y-VIOLATION, FE-BUNDLE-TOO-LARGE, FE-MISSING-KEYBOARD-NAV, FE-SSR-MISMATCH, FE-MISSING-DEPS, FE-UNABORTED-FETCH |

---

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal modules, `marketing` for public pages.
2. If `marketing`, pick variant: `general`, `developers`, `systems`, or `administration`.
3. Choose `mode` (`light` or `dark`) before writing styles.
4. Use only tokens from `../../core/brandBook/MAIS-brandbook.md` (SOT).
5. Never mix Product UI tokens (`bg`, `page-bg`) with Marketing tokens (`mkt-*`) on the same surface.
6. Theme toggle: switch the complete token set — no partial overrides.

---

## WORKFLOW

**Step 1 — Detect framework**: React (hooks + JSX) / Next.js App Router (server + client components) / Svelte 5 (runes). If ambiguous, ask once before writing code.

**Step 2 — Identify domain**: `product_ui` (dashboard, internal tool) or `marketing` (public page). Drives token and typography selection.

**Step 3 — Select pattern**: For composition: Compound Component. For complex state: Context + Reducer. For lists >500 items: Virtualization. For heavy imports: `lazy()`. For async: always loading + error + empty states.

**Step 4 — Implement with quality gates**: TypeScript strict — no `any`, use discriminated unions. CCN <= 10. LOC <= 200/component. WCAG AA keyboard + aria. No floating promises — abort controllers on fetch.

**Step 5 — Deliver**: Write file(s) to target path. Provide inline usage example. Flag any FE-* violations found during implementation.

---

## 1. Design Tokens

```css
:root {
  /* MAIS+ Fixed Tokens */
  --mais-navy:  #0B0B45;   /* dark bg, danger base     */
  --mais-blue:  #1E90FF;   /* primary actions, links   */
  --mais-cyan:  #00BFFF;   /* info, highlights         */
  --mais-sky:   #87CEEB;   /* soft surfaces, borders   */
  --mais-green: #32CD32;   /* success                  */
  --mais-lime:  #7FFF00;   /* warnings                 */
  --mais-ink:   #333333;   /* text on light            */
  --mais-white: #FFFFFF;   /* text on dark             */

  /* Semantic Aliases */
  --color-bg:      var(--mais-white);
  --color-fg:      var(--mais-ink);
  --color-primary: var(--mais-blue);
  --color-success: var(--mais-green);
  --color-danger:  var(--mais-navy);
  --color-info:    var(--mais-cyan);
  --color-warning: var(--mais-lime);
}
```

**Typography — `product_ui`**: Inter, DM Sans, or system font stack are all acceptable. Prioritise legibility over brand distinctiveness.

**Typography — `marketing`**: Clash Display, Satoshi, Cormorant Garamond. Avoid generic system fonts to differentiate brand.

---

## 2. Component Patterns

### React — Composition

```typescript
interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'outlined'
  className?: string
}

export function Card({ children, variant = 'default', className }: CardProps) {
  return (
    <div className={`card card--${variant}${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  )
}
```

### React — Compound Components (Tabs)

```typescript
type TabsCtx = { activeTab: string; setActiveTab: (id: string) => void }
const TabsContext = createContext<TabsCtx | null>(null)

export function Tabs({ children, defaultTab }: { children: React.ReactNode; defaultTab: string }) {
  const [activeTab, setActiveTab] = useState(defaultTab)
  return <TabsContext.Provider value={{ activeTab, setActiveTab }}>{children}</TabsContext.Provider>
}

export function Tab({ id, children }: { id: string; children: React.ReactNode }) {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error('Tab must be used inside Tabs')
  return (
    <button
      role="tab"
      aria-selected={ctx.activeTab === id}
      onClick={() => ctx.setActiveTab(id)}
      style={{ backgroundColor: ctx.activeTab === id ? 'var(--color-primary)' : 'transparent' }}
    >
      {children}
    </button>
  )
}
```

### Svelte 5 — Runes Pattern

```svelte
<script lang="ts">
  // $state, $derived, $effect, $props — Svelte 5 runes API
  interface Props { items: string[]; onSelect: (item: string) => void }

  let { items, onSelect }: Props = $props()
  let selected = $state<string | null>(null)
  let count = $derived(items.length)

  function handleSelect(item: string) {
    selected = item
    onSelect(item)
  }
</script>

<ul role="listbox" aria-label="Item list">
  {#each items as item}
    <li role="option" aria-selected={selected === item} onclick={() => handleSelect(item)}>
      {item}
    </li>
  {/each}
</ul>
```

---

## 3. Custom Hooks (React)

```typescript
// useToggle
export function useToggle(initial = false): [boolean, () => void] {
  const [value, setValue] = useState(initial)
  const toggle = useCallback(() => setValue(v => !v), [])
  return [value, toggle]
}

// useDebounce
export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

// useFetch — AbortController prevents FE-UNABORTED-FETCH
export function useFetch<T>(url: string) {
  const [data, setData]     = useState<T | null>(null)
  const [error, setError]   = useState<Error | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true); setError(null)

    fetch(url, { signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<T> })
      .then(setData)
      .catch(e => { if ((e as Error).name !== 'AbortError') setError(e as Error) })
      .finally(() => setLoading(false))

    return () => ctrl.abort()
  }, [url])

  return { data, error, loading }
}
```

---

## 4. State Management — Context + Reducer

```typescript
// Discriminated union — no `any` (prevents FE-ANY-TYPE)
type Item = { id: string; label: string }

type State = { items: Item[]; selected: string | null; loading: boolean }

type Action =
  | { type: 'SET_ITEMS';   payload: Item[]  }
  | { type: 'SELECT';      payload: string  }
  | { type: 'SET_LOADING'; payload: boolean }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_ITEMS':   return { ...state, items: action.payload }
    case 'SELECT':      return { ...state, selected: action.payload }
    case 'SET_LOADING': return { ...state, loading: action.payload }
  }
}

type StoreCtx = { state: State; dispatch: React.Dispatch<Action> }
const StoreContext = createContext<StoreCtx | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [], selected: null, loading: false })
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
```

---

## 5. Performance

```typescript
// useMemo — expensive computations only
const sorted = useMemo(() => [...data].sort((a, b) => b.date - a.date), [data])

// useCallback — include ALL referenced values in deps (prevents FE-MISSING-DEPS)
const handleSelect = useCallback((id: string) => {
  dispatch({ type: 'SELECT', payload: id })
}, [dispatch])

// React.memo — referentially stable props
export const Row = React.memo<{ item: Item; onSelect: (id: string) => void }>(
  ({ item, onSelect }) => <li onClick={() => onSelect(item.id)}>{item.label}</li>
)

// Lazy loading (prevents FE-BUNDLE-TOO-LARGE)
const HeavyChart = lazy(() => import('./HeavyChart'))
// Usage: <Suspense fallback={<Spinner />}><HeavyChart /></Suspense>

// Virtualisation — @tanstack/react-virtual
export function VirtualList({ items }: { items: Item[] }) {
  const parentRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 40,
  })
  return (
    <div ref={parentRef} style={{ overflow: 'auto', height: '400px' }}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map(v => (
          <div key={v.key} style={{ position: 'absolute', top: v.start, width: '100%' }}>
            {items[v.index].label}
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 6. Accessibility (A11y)

```typescript
// Keyboard-accessible Dropdown (prevents FE-MISSING-KEYBOARD-NAV)
export function Dropdown({ options, onSelect }: { options: string[]; onSelect: (v: string) => void }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isOpen, setIsOpen] = useState(false)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActiveIndex(i => Math.min(i + 1, options.length - 1)); break
      case 'ArrowUp':   e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)); break
      case 'Enter':     e.preventDefault(); onSelect(options[activeIndex]); setIsOpen(false); break
      case 'Escape':    setIsOpen(false); break
    }
  }
  return (
    <div role="combobox" aria-expanded={isOpen} onKeyDown={handleKeyDown}>
      {isOpen && options.map((opt, i) => (
        <div key={opt} role="option" aria-selected={i === activeIndex}>{opt}</div>
      ))}
    </div>
  )
}

// Modal with focus trap (prevents FE-A11Y-VIOLATION)
export function Modal({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: React.ReactNode }) {
  const modalRef    = useRef<HTMLDivElement>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)   // declared — fixes missing ref bug

  useEffect(() => {
    if (isOpen) {
      prevFocusRef.current = document.activeElement as HTMLElement
      modalRef.current?.focus()
    } else {
      prevFocusRef.current?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null
  return (
    <div ref={modalRef} role="dialog" aria-modal="true" tabIndex={-1}
      onKeyDown={e => e.key === 'Escape' && onClose()}>
      {children}
    </div>
  )
}
```

---

## 7. Next.js App Router (14+)

```typescript
// Server Component — async, no 'use client', no browser APIs
export default async function Dashboard() {
  const data = await fetch('/api/metrics', { next: { revalidate: 60 } }).then(r => r.json())
  return <MetricsGrid data={data} />
}

// Client Component — only where interactivity required
'use client'
export function SearchBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [query, setQuery] = useState('')
  return <input value={query} onChange={e => { setQuery(e.target.value); onSearch(e.target.value) }} />
}

// Streaming with Suspense
export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <SlowDataComponent />   {/* server component — streamed */}
    </Suspense>
  )
}
```

**SSR guard (prevents FE-SSR-MISMATCH)**: Never use `window`, `document`, or `localStorage` in server components. Move to `'use client'` or guard with `if (typeof window === 'undefined') return`.

---

## OUTPUT ARTIFACTS

```
src/
+-- components/<ComponentName>.tsx     # React components
+-- components/<ComponentName>.svelte  # Svelte 5 components
+-- hooks/use<HookName>.ts             # Custom React hooks
+-- store/<domain>Store.tsx            # Context + Reducer
```

All generated files: TypeScript strict, no `any`, JSDoc on exported public API.

---

## ERROR CODES

| Code | Cause | Action |
|------|-------|--------|
| `FE-ANY-TYPE` | `any` or `any[]` found | Replace with discriminated union or `unknown` + narrowing |
| `FE-MISSING-LOADING-STATE` | Async op without loading/error/empty UI | Add all three states per section 3 |
| `FE-A11Y-VIOLATION` | Missing aria, no focus trap, no keyboard nav | Apply patterns from section 6 |
| `FE-BUNDLE-TOO-LARGE` | Import >100 KB in hot path | Wrap with `lazy()` + `Suspense` |
| `FE-MISSING-KEYBOARD-NAV` | Clickable element not keyboard-accessible | Add `onKeyDown` + `role` + `tabIndex` |
| `FE-SSR-MISMATCH` | `window`/`document` in server component | Move to `'use client'` or add `typeof window` guard |
| `FE-MISSING-DEPS` | `useCallback`/`useMemo` deps incomplete | Add all referenced values to deps array |
| `FE-UNABORTED-FETCH` | `fetch` in `useEffect` without cleanup | Use `AbortController` pattern (section 3) |

---

## Related Skills

- `mais-tailwind-complete` — CSS/Tailwind v4 migration, dark mode QA, token enforcement
- `mais-design-system-intelligence` — Full WCAG audit and brandbook compliance review
- `mais-typescript` — Advanced type system: generics, conditional types, mapped types

---

*mais-frontend-design-patterns v2.0 | React + Next.js App Router + Svelte 5 | MAIS+ Framework*
