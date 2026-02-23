# Legion 3 - Performance Analysis Report

**Project**: pokedex-javier
**Date**: 2026-02-21
**Analyst**: mais_z_legion3 (MAIS+ Framework)
**Scope**: Performance patterns, hot paths, memory analysis

---

## Executive Summary

| Metric | Value | Status |
|--------|-------|--------|
| Total Pokemon | 1025 | HIGH VOLUME |
| Virtual Grid | Implemented | OPTIMIZED |
| Cache Strategy | 24h stale / 7d GC | GOOD |
| Bundle Size | ~15 dependencies | MODERATE |
| Overall Status | | **WARN** |

---

## Hot Paths

### 1. PokedexGrid.tsx - Virtual List Rendering

**File**: `src/components/pokedex/PokedexGrid.tsx`
**Hot Path**: Virtual row rendering loop (lines 92-132)

```typescript
// HOT PATH: Row virtualization for 1025 entries
const rowVirtualizer = useVirtualizer({
  count: rowCount,                    // ~171 rows for 1025 items (6 cols)
  getScrollElement: () => parentRef.current,
  estimateSize: () => 200,            // Fixed row height
  overscan: 5,                        // Pre-render 5 rows
});
```

**Performance Characteristics**:
- Uses `@tanstack/react-virtual` - GOOD
- Row-based virtualization (not item-based) - OPTIMIZED
- Overscan of 5 rows balances memory/render - GOOD
- Dynamic column count with resize listener - ACCEPTABLE

**Concern**: Resize listener on every resize event (line 38)
```typescript
window.addEventListener('resize', updateColumnCount); // No debounce!
```

**Severity**: MEDIUM - Unnecessary re-renders on rapid resize

---

### 2. usePokemonList.ts - Infinite Query

**File**: `src/lib/hooks/usePokemonList.ts`
**Hot Path**: Data transformation (lines 211-213)

```typescript
// HOT PATH: Flattening pages on every render
const allPokemon: PokemonSummary[] = (data?.pages ?? []).flatMap((page) =>
  page.results.map((resource) => resourceToSummary(resource))
);
```

**Performance Characteristics**:
- Uses `useInfiniteQuery` from React Query - GOOD
- 24h staleTime - OPTIMIZED for static data
- `flatMap` + `map` creates new array on every render - POTENTIAL ISSUE

**Concern**: `resourceToSummary()` called for every item on every render
- No memoization detected
- Creates new sprite URL objects on each call

**Severity**: MEDIUM - Could cause unnecessary object allocations

---

### 3. QueryProvider.tsx - Cache Configuration

**File**: `src/providers/QueryProvider.tsx`
**Hot Path**: Query client configuration (lines 30-56)

```typescript
staleTime: 1000 * 60 * 60 * 24,     // 24h - GOOD
gcTime: 1000 * 60 * 60 * 24 * 7,    // 7d - AGGRESSIVE
retry: 3,                            // GOOD
retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
```

**Performance Characteristics**:
- 24h staleTime is optimal for Pokemon (static data)
- 7d gcTime may cause memory accumulation for long sessions
- Exponential backoff retry - GOOD

**Concern**: Global `globalQueryClient` singleton (line 152)
```typescript
let globalQueryClient: QueryClient | null = null;
```
- Potential memory leak if not properly cleaned up

**Severity**: LOW - Acceptable for typical usage patterns

---

### 4. battle-store.ts - Zustand State Management

**File**: `src/lib/stores/battle-store.ts`
**Hot Path**: Event logging (line 441)

```typescript
// HOT PATH: Event array mutation
events: [...state.events, event].slice(-100), // Keep last 100 events
```

**Performance Characteristics**:
- Uses Zustand with devtools + subscribeWithSelector - GOOD
- Event capping at 100 - GOOD
- Spread operator creates new array every event - ACCEPTABLE

**Concern**: No selector memoization for derived state
```typescript
// These selectors are NOT memoized
export const selectPlayerActivePokemon = (state: BattleStore) =>
  state.playerTeam?.pokemon[state.playerTeam.activeIndex] ?? null;
```

**Severity**: LOW - Zustand handles shallow comparisons well

---

### 5. BattleHUD.tsx - Animation Component

**File**: `src/components/battle/BattleHUD.tsx`
**Hot Path**: AnimatePresence with framer-motion (lines 93-105)

```typescript
<AnimatePresence mode="wait">
  {lastEvent && (
    <motion.div
      key={`${lastEvent.type}-${turn}`}  // Key changes every turn
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
```

**Performance Characteristics**:
- Uses Framer Motion for animations - MODERATE overhead
- `mode="wait"` prevents overlapping animations - GOOD
- Key changes trigger unmount/remount every turn

**Concern**: No `React.memo` on EventMessage component
- Re-renders on every parent update

**Severity**: LOW - Battle scenes have acceptable performance budget

---

## Concerns

### Critical Concerns (P0)

**NONE DETECTED**

---

### High Concerns (P1)

#### H1. Phaser Library Memory Management

**File**: `package.json` (line 51)
**Issue**: Phaser 3.80.0 is a heavy game engine (~1.5MB minified)

```json
"phaser": "^3.80.0"
```

**Concern**:
- No visible cleanup/dispose pattern in battle-store.ts
- Phaser creates WebGL contexts that must be explicitly destroyed
- Potential memory leak if battle scenes not properly cleaned

**Evidence**: Line 636 in battle-store.ts shows partial cleanup:
```typescript
reset: () => {
  const adapter = getBattleAdapter();
  adapter.destroy(); // Assumes adapter properly cleans Phaser
  set(createInitialBattleState(), false, 'reset');
}
```

**Recommendation**: Verify `BattleAdapter.destroy()` properly cleans up Phaser instances

---

### Medium Concerns (P2)

#### M1. Resize Handler Without Debounce

**File**: `PokedexGrid.tsx` (lines 27-40)
**Issue**: Window resize handler fires on every pixel change

```typescript
React.useEffect(() => {
  const updateColumnCount = (): void => { /* ... */ };
  window.addEventListener('resize', updateColumnCount);
  return () => window.removeEventListener('resize', updateColumnCount);
}, []);
```

**Impact**: Potential jank during window resize
**Fix**: Add 150ms debounce

---

#### M2. Data Transformation Without Memoization

**File**: `usePokemonList.ts` (lines 211-213)
**Issue**: `flatMap` + `map` creates new array every render

```typescript
const allPokemon: PokemonSummary[] = (data?.pages ?? []).flatMap((page) =>
  page.results.map((resource) => resourceToSummary(resource))
);
```

**Impact**: Unnecessary object allocations for 1025 items
**Fix**: Wrap in `useMemo` with proper dependencies

---

#### M3. Framer Motion Bundle Size

**File**: `package.json` (line 38)
**Issue**: Framer Motion is ~45KB gzipped

```json
"framer-motion": "^11.0.0"
```

**Impact**: Adds to initial bundle size
**Mitigation**: Already using Next.js code splitting - animations are lazy-loaded

---

### Low Concerns (P3)

#### L1. Event Array Spread on Every Add

**File**: `battle-store.ts` (line 441)
**Issue**: `[...state.events, event]` creates new array

**Impact**: Negligible - events capped at 100, Zustand optimizes

---

#### L2. Missing React.memo on EventMessage

**File**: `BattleHUD.tsx` (line 153)
**Issue**: EventMessage re-renders on parent updates

```typescript
function EventMessage({ event }: { event: BattleEvent }): React.ReactElement {
  // No memoization
}
```

**Impact**: Minimal - simple switch statement, no heavy computation

---

## Bundle Size Analysis

### Production Dependencies (15)

| Package | Est. Size | Impact |
|---------|-----------|--------|
| next | ~85KB | Core framework |
| react + react-dom | ~130KB | Core library |
| @tanstack/react-query | ~13KB | Data fetching |
| @tanstack/react-virtual | ~8KB | Virtualization |
| zustand | ~3KB | State management |
| framer-motion | ~45KB | Animations |
| phaser | ~1.5MB | Game engine |
| radix-ui/* | ~25KB | UI components |
| @pkmn/* | ~200KB | Battle simulation |
| lucide-react | ~15KB | Icons |

**Total Estimated**: ~2MB (uncompressed)
**With Tree-shaking**: ~400-500KB (gzipped)

### Recommendations:
- Phaser should be dynamically imported (`import()`)
- Consider `@react-spring` instead of Framer Motion (smaller)

---

## Memory Leak Analysis

### Potential Leaks

| Source | Risk | Evidence |
|--------|------|----------|
| Phaser instances | HIGH | No visible cleanup in component unmount |
| Event listeners | LOW | Proper cleanup in useEffect |
| React Query cache | LOW | 7d GC time is aggressive but acceptable |
| Zustand store | LOW | Proper reset pattern |

### Phaser Cleanup Verification Needed

```typescript
// REQUIRED CHECK: Does BattleAdapter properly destroy Phaser?
// Expected pattern:
class BattleAdapter {
  private game: Phaser.Game | null = null;

  destroy() {
    if (this.game) {
      this.game.destroy(true); // true = remove canvas
      this.game = null;
    }
  }
}
```

---

## Unnecessary Re-renders Analysis

### Identified Re-render Sources

1. **PokedexGrid**: Resize without debounce -> column recalc
2. **usePokemonList**: Data transformation without memoization
3. **BattleHUD**: EventMessage not memoized
4. **Battle Store**: No shallow comparison for selectors

### Recommendations

```typescript
// Fix M1: Debounced resize
const debouncedUpdate = useMemo(
  () => debounce(updateColumnCount, 150),
  []
);

// Fix M2: Memoized transformation
const allPokemon = useMemo(
  () => (data?.pages ?? []).flatMap((page) =>
    page.results.map(resourceToSummary)
  ),
  [data?.pages]
);

// Fix L2: Memoized EventMessage
const EventMessage = React.memo(function EventMessage({ event }) { ... });
```

---

## Files Checked

| File | Lines | Status |
|------|-------|--------|
| PokedexGrid.tsx | 140 | ANALYZED |
| usePokemonList.ts | 318 | ANALYZED |
| QueryProvider.tsx | 164 | ANALYZED |
| battle-store.ts | 712 | ANALYZED |
| BattleHUD.tsx | 185 | ANALYZED |
| package.json | 82 | ANALYZED |

**Total Lines Analyzed**: 1,601

---

## Severity Summary

| Severity | Count | Findings |
|----------|-------|----------|
| CRITICAL | 0 | None |
| HIGH | 1 | Phaser cleanup verification needed |
| MEDIUM | 3 | Resize debounce, memoization, bundle size |
| LOW | 2 | Event spread, component memoization |

---

## Status

**WARN**

The codebase shows good architectural decisions (virtual grid, React Query caching, Zustand state management) but has several optimization opportunities:

1. **CRITICAL**: None - no blocking issues
2. **HIGH**: Phaser memory cleanup needs verification
3. **MEDIUM**: Performance optimizations available (debounce, memoization)
4. **LOW**: Minor improvements possible

### Recommended Actions

1. **IMMEDIATE**: Verify Phaser cleanup in BattleAdapter.destroy()
2. **SHORT-TERM**: Add debounce to resize handler
3. **SHORT-TERM**: Memoize usePokemonList data transformation
4. **CONSIDER**: Dynamic import for Phaser to reduce initial bundle

---

## Skills Used

- `mais-backend-mastery`: Cache strategy analysis
- `senior-frontend`: Virtual list patterns, React performance
- `senior-architect`: Memory leak patterns, bundle analysis
- `mais-typescript`: Type safety review
- `mais-frontend-design-patterns`: Component patterns

---

*MAIS+ Framework Legion #3 | Performance Analysis Report*
*Generated: 2026-02-21 | Session: COUNCIL-20260221060311*
