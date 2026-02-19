---
name: mais-frontend-design-patterns
description: "Frontend implementation skill for React/Next.js under MAIS+ identity. Use when building or refactoring components, custom hooks, state management, and performance-sensitive interfaces. Typical cases: build a reusable card and tabs system, refactor dashboard state with context + reducer. Use by invoking the skill and applying sections for design tokens, component patterns, hooks, state, performance, and accessibility. Capabilities include composition/compound patterns, memoization guidance, keyboard/focus behavior, and token-based styling."
---

# Frontend Design & Patterns

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Component requirements, stack (React/Next.js), domain (product_ui/marketing) |
| **Outputs** | Type-safe components, hooks, patterns following MAIS+ tokens |
| **Quality Gates** | Lint pass, build success, accessibility check |
| **Error Reference** | `.claude/core/templates/errors/errors.md` |

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal modules, `marketing` for public pages.
2. If `marketing`, pick one variant: `general`, `developers`, `systems`, or `administration`.
3. Choose `mode` (`light` or `dark`) before writing styles.
4. Use only tokens and semantic mappings from `../../core/brandBook/MAIS-brandbook.md`.
5. Do not mix Product UI background tokens (`bg`, `page-bg`, `page-bg-image`) with Marketing tokens (`mkt-*`) in the same surface.
6. If theme toggle exists, switch complete token sets, not partial overrides.

## Table of Contents

```
frontend-design-patterns/
├── 1. MAIS+ Design System
│   ├── Official Color Palette
│   └── Typography Guidelines
├── 2. Component Patterns
│   ├── Composition
│   ├── Compound Components
│   └── Render Props
├── 3. Custom Hooks
│   ├── useToggle + useDebounce
│   └── useQuery (Data Fetching)
├── 4. State Management
│   └── Context + Reducer
├── 5. Performance
│   ├── Memoization
│   ├── Code Splitting
│   └── Virtualization
└── 6. MAIS+ A11y Standards
    ├── Keyboard Nav
    └── Focus Management
```

---

## 1. MAIS+ Design System

### Official Color Palette

```css
:root {
  /* MAIS+ Product UI - Light Mode */
  --mais-navy: #0B0B45;   /* dark background, danger base */
  --mais-blue: #1E90FF;    /* primary actions, links */
  --mais-cyan: #00BFFF;     /* info, highlights */
  --mais-sky: #87CEEB;      /* secondary accents */
  --mais-green: #32CD32;    /* success, secondary */
  --mais-lime: #7FFF00;     /* highlights, warnings */
  --mais-ink: #333333;       /* text primary */
  --mais-white: #FFFFFF;    /* background, cards */

  /* Semantic Aliases */
  --color-bg: var(--mais-white);
  --color-fg: var(--mais-ink);
  --color-primary: var(--mais-blue);
  --color-success: var(--mais-green);
  --color-danger: var(--mais-navy);
}
```

### Typography Guidelines

**AVOID:** Inter, Roboto, Arial, system fonts

**USE:** Clash Display, Satoshi, Cormorant Garamond, DM Sans

### Core Principles

- Differentiation > Convention
- Cohesive color themes
- Unexpected layouts: asymmetry, overlap, diagonal flow
- Motion: scroll-triggering and hover states that surprise

---

## 2. Component Patterns

### Composition Over Inheritance

```typescript
interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'outlined'
}

export function Card({ children, variant = 'default' }: CardProps) {
  return <div className={`card card-${variant}`}>{children}</div>
}
```

### Compound Components

```typescript
const TabsContext = createContext<{
  activeTab: string
  setActiveTab: (tab: string) => void
} | undefined>(undefined)

export function Tabs({ children, defaultTab }: { children: React.ReactNode; defaultTab: string }) {
  const [activeTab, setActiveTab] = useState(defaultTab)
  return <TabsContext.Provider value={{ activeTab, setActiveTab }}>{children}</TabsContext.Provider>
}

export function Tab({ id, children }: { id: string; children: React.ReactNode }) {
  const context = useContext(TabsContext)
  return <button
    className={context?.activeTab === id ? 'active' : ''}
    onClick={() => context?.setActiveTab(id)}
    style={{ backgroundColor: context?.activeTab === id ? 'var(--color-primary)' : 'transparent' }}
  >
    {children}
  </button>
}
```

### Render Props Pattern

```typescript
interface DataLoaderProps<T> {
  url: string
  children: (data: T | null, loading: boolean, error: Error | null) => React.ReactNode
}

export function DataLoader<T>({ url, children }: DataLoaderProps<T>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    fetch(url).then(r => r.json()).then(setData).catch(setError).finally(() => setLoading(false))
  }, [url])

  return <>{children(data, loading, error)}</>
}
```

---

## 3. Custom Hooks

```typescript
// useToggle
export function useToggle(initialValue = false): [boolean, () => void] {
  const [value, setValue] = useState(initialValue)
  const toggle = useCallback(() => setValue(v => !v), [])
  return [value, toggle]
}

// useDebounce
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])
  return debouncedValue
}

// useQuery (Data Fetching)
export function useQuery<T>(key: string, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [loading, setLoading] = useState(false)

  const refetch = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const result = await fetcher(); setData(result)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }, [fetcher])

  return { data, error, loading, refetch }
}
```

---

## 4. State Management

### Context + Reducer Pattern

```typescript
interface State { data: any[]; selected: string | null; loading: boolean }
type Action = { type: string; payload: any }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_DATA': return { ...state, data: action.payload }
    case 'SELECT_ITEM': return { ...state, selected: action.payload }
    case 'SET_LOADING': return { ...state, loading: action.payload }
    default: return state
  }
}

const AppContext = createContext<{ state: State; dispatch: React.Dispatch<Action> } | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { data: [], selected: null, loading: false })
  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>
}
```

---

## 5. Performance Optimization

```typescript
// useMemo for expensive computations
const sortedData = useMemo(() => data.sort((a, b) => b.date - a.date), [data])

// useCallback for functions
const handleClick = useCallback((id: string) => setActive(id), [])

// React.memo for pure components
export const ExpensiveComponent = React.memo<Props>(({ data }) => <div>{/* render */}</div>)

// Code Splitting
const HeavyComponent = lazy(() => import('./HeavyComponent'))

// Virtualization with @tanstack/react-virtual
const virtualizer = useVirtualizer({ count: items.length, getScrollElement: () => parentRef.current })
```

---

## 6. MAIS+ A11y Standards

```typescript
// Keyboard Navigation
export function Dropdown({ options, onSelect }: { options: string[]; onSelect: (v: string) => void }) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActiveIndex(i => Math.min(i + 1, options.length - 1)); break
      case 'Enter': e.preventDefault(); onSelect(options[activeIndex]); break
      case 'Escape': setIsOpen(false); break
    }
  }
  return <div role="combobox" onKeyDown={handleKeyDown}>{/* options */}</div>
}

// Focus Management
export function Modal({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: React.ReactNode }) {
  const modalRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement
      modalRef.current?.focus()
    } else {
      previousFocusRef.current?.focus()
    }
  }, [isOpen])
  return isOpen ? <div ref={modalRef} role="dialog" aria-modal="true" onKeyDown={e => e.key === 'Escape' && onClose()}>{children}</div> : null
}
```

---

## Architecture Diagrams

### Component Hierarchy

```
┌─────────────────────────────────────────────┐
│                 App                        │
│  ┌──────────────┬──────────────┐       │
│  │   Header     │   MainContent  │       │
│  │  ┌─────────┐│  ┌────────┐ │       │
│  │  │ Logo    Nav│  │ Sidebar │ │       │
│  │  └─────────┘│  │   List  │ │       │
│  │              │  │   Grid  │ │       │
│  │              │  └────────┘ │       │
│  └──────────────┴──────────────┘       │
│  ┌─────────────────────────────────┐   │
│  │        Footer                 │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

### State Flow

```
Component ──▶ dispatch() ──▶ Reducer ──▶ State ──▶ Render
```

---

## Related MAIS+ Skills

- **senior-frontend**: Deep architecture review, a11y patterns
- **tailwind-patterns**: CSS-first patterns with @theme
- **ui-design-system**: Complete MAIS+ design tokens
- **frontend-slides**: Presentation patterns with viewport fitting

---

## Usage Checklist

- [ ] Use MAIS+ color tokens (--mais-blue, --mais-green, etc.)
- [ ] Choose distinctive fonts (avoid Inter/Roboto/Arial)
- [ ] Define CSS variables for theming
- [ ] Use composition over inheritance
- [ ] Memoize expensive computations
- [ ] Wrap callbacks in useCallback
- [ ] Implement keyboard navigation
- [ ] Add loading/error states
- [ ] Test with screen reader
- [ ] Verify reduced motion support
