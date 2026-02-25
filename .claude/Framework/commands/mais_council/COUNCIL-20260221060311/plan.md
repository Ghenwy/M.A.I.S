# Plan de Implementacion - Pokedex Javier
## Council: COUNCIL-20260221060311
## Consenso: 100% (5/5 agentes)

---

## 1. Decisiones Tecnicas

### 1.1 Stack Tecnológico (Consenso Total)

| Componente | Tecnología | Versión | Rationale |
|------------|-----------|---------|-----------|
| Framework | Next.js | 15.x (App Router) | ISR, RSC, SEO, TypeScript nativo |
| Lenguaje | TypeScript | ES2022+ | Type safety, branded types |
| Styling | TailwindCSS | 3.x | Utility-first, responsive |
| UI Library | shadcn/ui | latest | Accessible, composable, copy-paste |
| Data Fetching | @tanstack/react-query | 5.x | Caching, prefetch, infinite queries |
| Virtualization | @tanstack/react-virtual | 3.x | Grid 1025 entries sin DOM bloat |
| Battle Renderer | Phaser | >=3.60 | Sprites, animations, reduced eval dependency |
| Battle Engine | @pkmn/sim | 0.8.x+ | Native TS, ~200KB vs ~1MB raw showdown |
| State Management | Zustand | 4.x | DX, middleware, devtools |
| Animations | framer-motion | 11.x | HP bars, damage effects, reduced motion |
| Testing Unit | Vitest | latest | Fast, ESM native |
| Testing E2E | Playwright | latest | Cross-browser, visual regression |

### 1.2 Decisiones de Arquitectura (R1/R2)

| ID | Decisión | Choice | Alternativas Rechazadas | Rationale |
|----|----------|--------|-------------------------|-----------|
| DEC-001 | Battle engine | @pkmn/sim (client) | pokemon-showdown, server API | Native TS, menor bundle, menor latencia |
| DEC-002 | Cache strategy | 24h stale / 7d GC | SWR, custom cache | Datos Pokemon son estáticos/inmutables |
| DEC-003 | Rate limiting | 60 req/min token bucket | 100 req/min sin buffer | Margen seguro vs limite PokeAPI |
| DEC-004 | Grid rendering | Virtual grid | Paginación tradicional | 98% reducción DOM nodes (1025 -> 20) |
| DEC-005 | State management | Zustand single source | Redux, Context | DX, performance, battle state machine |
| DEC-006 | Phaser integration | Dynamic import + ssr:false | Bundle completo | Code-splitting, LCP optimizado |
| DEC-007 | CSP headers | Strict + font-src | Loose CSP | XSS prevention via CDN |

### 1.3 CSP Configuration (Security R1/R2)

```
default-src 'self';
script-src 'self' 'unsafe-eval';  # Phaser 3.60+ minimiza eval
style-src 'self' 'unsafe-inline';
img-src 'self' https://play.pokemonshowdown.com https://raw.githubusercontent.com data:;
connect-src 'self' https://pokeapi.co;
font-src 'self' https://fonts.gstatic.com data:;
```

### 1.4 Fuentes de Datos

| Tipo | URL | Uso |
|------|-----|-----|
| API Principal | https://pokeapi.co/api/v2/ | Datos Pokemon (1025 entries) |
| Sprites Animated | https://play.pokemonshowdown.com/sprites/ani/{name}.gif | Front sprites |
| Sprites Back | https://play.pokemonshowdown.com/sprites/ani-back/{name}.gif | Battle back |
| Sprites Shiny | https://play.pokemonshowdown.com/sprites/ani-shiny/{name}.gif | Variantes shiny |
| Fallback Static | https://play.pokemonshowdown.com/sprites/gen5/{name}.gif | Si animated falla |
| Local Fallback | /sprites/fallback/missingno.png | Ultimo recurso |

---

## 2. Arquitectura

### 2.1 Diagrama de Arquitectura (ASCII)

```
+------------------------------------------------------------------+
|                         CLIENT BROWSER                            |
+------------------------------------------------------------------+
                                |
        +-----------------------+-----------------------+
        |                       |                       |
        v                       v                       v
+---------------+       +---------------+       +---------------+
|  POKEDEX RSC  |       | BATTLE CLIENT |       |  SHARED CACHE |
|  (ISR 24h)    |       |  (Zustand)    |       | (react-query) |
+---------------+       +---------------+       +---------------+
        |                       |                       |
        |                       |                       |
        v                       v                       |
+---------------+       +---------------+               |
|  PokeAPI      |       | BattleAdapter |               |
|  (REST)       |       | (@pkmn/sim)   |               |
+---------------+       +---------------+               |
        |                       |                       |
        |                       v                       |
        |               +---------------+               |
        |               | Phaser Canvas |               |
        |               | (Visual Only) |               |
        |               +---------------+               |
        |                       |                       |
        +-----------------------+-----------------------+
                                |
                                v
+------------------------------------------------------------------+
|                        DATA FLOW                                  |
|                                                                   |
|  PokeAPI --> react-query --> RSC (initial) --> Client Component  |
|     |            |              |                    |            |
|     |            |              |                    v            |
|     |            |              |            Virtual Grid         |
|     |            |              |            (1025 entries)       |
|     |            |              |                    |            |
|     |            +--------------+--------------------+            |
|     |                   Cache (24h stale)                         |
|     |                                                             |
|     +-------------------------------------------------------------+
|                                   |
|                                   v (team selection)
|                                                                   |
|  Zustand Store <-------------------------------------------------+
|       |
|       +--- BattleAdapter --> @pkmn/sim --> Battle Result
|       |                              |
|       +--- Phaser Game (events) <----+
|       |         |
|       v         v
|  React HUD   Canvas Render
|  (HP bars)   (sprites)
+------------------------------------------------------------------+
```

### 2.2 Estructura de Directorios (pokedex-javier/)

```
pokedex-javier/
|-- src/
|   |-- app/
|   |   |-- (pokedex)/
|   |   |   |-- page.tsx                 # Server Component - ISR 24h
|   |   |   |-- [name]/
|   |   |   |   |-- page.tsx             # Server Component - SSG
|   |   |   |   |-- loading.tsx
|   |   |   |   `-- error.tsx
|   |   |-- (battle)/
|   |   |   |-- page.tsx                 # Client Component boundary
|   |   |   `-- layout.tsx               # Battle providers
|   |   |-- api/
|   |   |   `-- revalidate/route.ts      # Cache invalidation
|   |   |-- layout.tsx
|   |   `-- globals.css
|   |-- components/
|   |   |-- ui/                          # shadcn/ui components
|   |   |   |-- button.tsx
|   |   |   |-- card.tsx
|   |   |   |-- input.tsx
|   |   |   |-- select.tsx
|   |   |   |-- badge.tsx
|   |   |   |-- skeleton.tsx
|   |   |   `-- progress.tsx
|   |   |-- pokedex/
|   |   |   |-- PokemonGrid.tsx          # Virtualized grid
|   |   |   |-- PokemonCard.tsx          # Sprite + nombre + tipos
|   |   |   |-- PokemonFilters.tsx       # Filtros tipo/gen/stats
|   |   |   |-- PokemonDetail.tsx        # Ficha con tabs
|   |   |   |-- PokemonSprite.tsx        # Fallback chain
|   |   |   `-- PokemonSkeleton.tsx      # Loading placeholder
|   |   |-- battle/
|   |   |   |-- BattleArena.tsx          # Phaser wrapper
|   |   |   |-- TeamSelector.tsx         # Seleccion 6 Pokemon
|   |   |   |-- BattleHUD.tsx            # HP bars, turn indicator
|   |   |   |-- MoveSelector.tsx         # Grid 4 movimientos
|   |   |   `-- HPBar.tsx                # Barra animada
|   |   |-- phaser/
|   |   |   |-- BattleGame.tsx           # Dynamic import wrapper
|   |   |   `-- scenes/
|   |   |       |-- BattleScene.ts       # Main battle rendering
|   |   |       |-- UIOverlayScene.ts    # HP bars overlay
|   |   |       `-- AnimationScene.ts    # Sprite animations
|   |   `-- layout/
|   |       |-- Header.tsx
|   |       `-- Navigation.tsx
|   |-- lib/
|   |   |-- pokeapi/
|   |   |   |-- client.ts                # Fetch functions
|   |   |   |-- normalizer.ts            # Raw -> Domain types
|   |   |   `-- endpoints.ts             # URL builders
|   |   |-- showdown/
|   |   |   |-- adapter.ts               # @pkmn/sim adapter
|   |   |   |-- converter.ts             # Domain -> Showdown format
|   |   |   `-- ai-opponent.ts           # Simple AI logic
|   |   |-- cache/
|   |   |   |-- query-client.ts          # react-query config
|   |   |   `-- rate-limiter.ts          # 60 req/min token bucket
|   |   `-- pokemon/
|   |       |-- sprite-url.ts            # URL sanitization
|   |       `-- type-colors.ts           # 18 type hex colors
|   |-- hooks/
|   |   |-- usePokemonList.ts
|   |   |-- usePokemonDetail.ts
|   |   |-- useBattleEngine.ts
|   |   `-- useReducedMotion.ts
|   |-- store/
|   |   `-- battle-store.ts              # Zustand store
|   |-- types/
|   |   |-- pokemon.ts                   # PokemonNormalized, branded types
|   |   |-- battle.ts                    # BattlePhase state machine
|   |   `-- api.ts                       # ApiResult pattern
|   |-- providers/
|   |   `-- QueryProvider.tsx
|   `-- styles/
|       `-- pokemon-types.css            # Type badge colors
|-- public/
|   `-- sprites/
|       `-- fallback/
|           `-- missingno.png            # Local fallback sprite
|-- __tests__/
|   |-- unit/
|   |   |-- components/
|   |   `-- utils/
|   |-- integration/
|   |   |-- api/
|   |   `-- battle/
|   |-- e2e/
|   |   |-- pokedex-flow.spec.ts
|   |   |-- battle-flow.spec.ts
|   |   `-- accessibility.spec.ts
|   `-- visual/
|       `-- snapshots/
|-- e2e/
|   `-- playwright.config.ts
|-- package.json
|-- tsconfig.json
|-- tailwind.config.ts
|-- next.config.ts
`-- vitest.config.ts
```

---

## 3. Riesgos

### 3.1 Tabla de Riesgos Identificados

| ID | Riesgo | Severidad | Probabilidad | Impacto | Owner | Mitigación | Estado |
|----|--------|-----------|--------------|---------|-------|------------|--------|
| ARCH-R1 | Phaser bundle 1.2MB | HIGH | Alta | LCP degrade | Frontend | Dynamic import + skeleton | MITIGATED |
| ARCH-R2 | Memory leaks Phaser | HIGH | Media | Crash client | Architect | Cleanup pattern + tests | MITIGATED |
| ARCH-R3 | Showdown no TS types | MEDIUM | Alta | Dev friction | Architect | @pkmn/sim (native TS) | RESOLVED |
| ARCH-R4 | State desync Zustand/Phaser | HIGH | Media | UI inconsistency | Architect | Event bridge + single source | MITIGATED |
| ARCH-R5 | PokeAPI rate limit | MEDIUM | Baja | Request failures | Backend | Cache + 60/min limiter | MITIGATED |
| ARCH-R6 | 1025 SSG build time | LOW | Alta | CI slow | Architect | ISR + incremental | ACCEPTED |
| SEC-R1 | XSS via CDN sprites | HIGH | Baja | Security breach | Security | CSP + sanitization | MITIGATED |
| SEC-R2 | Phaser eval dependency | HIGH | Alta | CSP violation | Security | Version >=3.60 + isolate | ACCEPTED (MVP) |
| QA-R1 | Flaky E2E tests | MEDIUM | Media | CI instability | QA | Retry + stable selectors | MONITORED |
| QA-R2 | Memory test variance | MEDIUM | Media | False positives | QA | Multiple runs + threshold | MONITORED |

### 3.2 Matriz de Decisión de Riesgos

```
                    IMPACTO
              LOW    MED    HIGH
         +-------+-------+-------+
    LOW  | MON   | MON   | PLAN  |
PROB     +-------+-------+-------+
    MED  | MON   | PLAN  | ACT   |
         +-------+-------+-------+
   HIGH  | PLAN  | ACT   | CRIT  |
         +-------+-------+-------+

LEYENDA:
- MON: Monitor (observar, sin acción inmediata)
- PLAN: Planificar (documentar, scheduled fix)
- ACT: Actuar (address in current sprint)
- CRIT: Crítico (block hasta resolver)

Riesgos Criticos Actuales: 0 (todos mitigados o aceptados)
```

---

## 4. Tareas por Agente

### 4.1 Frontend (mais_frontend_ui_platform)

#### Fase 1: Setup y Core Components (Sprint 1)

- [ ] **FRONT-001**: Inicializar proyecto Next.js 15 con TypeScript
  - Archivos: `package.json`, `tsconfig.json`, `next.config.ts`
  - Deps: None
  - DoD: `npm run dev` funciona, ESLint pass

- [ ] **FRONT-002**: Configurar TailwindCSS + shadcn/ui
  - Archivos: `tailwind.config.ts`, `src/app/globals.css`, `src/components/ui/*`
  - Deps: FRONT-001
  - DoD: Componentes base instalados (button, card, input, badge, skeleton, progress)

- [ ] **FRONT-003**: Configurar fuentes (Press Start 2P + Inter)
  - Archivos: `src/app/layout.tsx`
  - Deps: FRONT-001
  - DoD: CSS variables --font-pixel y --font-sans definidas

- [ ] **FRONT-004**: Implementar PokemonTypeColors constant
  - Archivos: `src/lib/pokemon/type-colors.ts`, `src/styles/pokemon-types.css`
  - Deps: FRONT-002
  - DoD: 18 tipos con bg/text hex, WCAG AA contrast validado

#### Fase 2: Pokedex Module (Sprint 1-2)

- [ ] **FRONT-005**: Crear PokemonNormalized types
  - Archivos: `src/types/pokemon.ts`
  - Deps: FRONT-001
  - DoD: Branded types PokemonId/PokemonName, interfaces completas

- [ ] **FRONT-006**: Implementar PokemonCard component
  - Archivos: `src/components/pokedex/PokemonCard.tsx`
  - Deps: FRONT-002, FRONT-004, FRONT-005
  - DoD: Sprite + nombre + # + badges tipo, responsive

- [ ] **FRONT-007**: Implementar PokemonSprite con fallback chain
  - Archivos: `src/components/pokedex/PokemonSprite.tsx`, `src/lib/pokemon/sprite-url.ts`
  - Deps: FRONT-006
  - DoD: 4-level fallback (ani -> ani-back -> gen5 -> missingno), CSP-safe

- [ ] **FRONT-008**: Implementar PokemonSkeleton component
  - Archivos: `src/components/pokedex/PokemonSkeleton.tsx`
  - Deps: FRONT-002
  - DoD: Aspecto 96x96, skeletons para nombre y badges

- [ ] **FRONT-009**: Implementar PokemonGrid virtualizado
  - Archivos: `src/components/pokedex/PokemonGrid.tsx`
  - Deps: FRONT-006, FRONT-008
  - DoD: @tanstack/react-virtual, 1025 entries, scroll infinito

- [ ] **FRONT-010**: Implementar PokemonFilters component
  - Archivos: `src/components/pokedex/PokemonFilters.tsx`
  - Deps: FRONT-002, FRONT-004
  - DoD: Filtros por tipo (18), generación (9), stats range

- [ ] **FRONT-011**: Implementar PokemonDetail page
  - Archivos: `src/app/(pokedex)/[name]/page.tsx`, `src/components/pokedex/PokemonDetail.tsx`
  - Deps: FRONT-006
  - DoD: Tabs (stats, moves, evolution), ISR, SEO metadata

#### Fase 3: Battle Module (Sprint 2-3)

- [ ] **FRONT-012**: Crear battle state machine types
  - Archivos: `src/types/battle.ts`
  - Deps: FRONT-005
  - DoD: BattlePhase discriminated union, BattleEvent types

- [ ] **FRONT-013**: Implementar Zustand battle store
  - Archivos: `src/store/battle-store.ts`
  - Deps: FRONT-012
  - DoD: Single source of truth, transition method, devtools

- [ ] **FRONT-014**: Implementar TeamSelector component
  - Archivos: `src/components/battle/TeamSelector.tsx`
  - Deps: FRONT-006, FRONT-013
  - DoD: Seleccion 6 Pokemon, preview equipo, confirmación

- [ ] **FRONT-015**: Implementar HPBar animada
  - Archivos: `src/components/battle/HPBar.tsx`
  - Deps: FRONT-002
  - DoD: Color transition (green->yellow->red), reduced motion support

- [ ] **FRONT-016**: Implementar MoveSelector component
  - Archivos: `src/components/battle/MoveSelector.tsx`
  - Deps: FRONT-002, FRONT-004
  - DoD: Grid 4 movimientos, PP display, disabled states

- [ ] **FRONT-017**: Implementar BattleHUD component
  - Archivos: `src/components/battle/BattleHUD.tsx`
  - Deps: FRONT-015, FRONT-016
  - DoD: HP bars ambos lados, turn indicator, action buttons

- [ ] **FRONT-018**: Implementar BattleGame wrapper (Phaser)
  - Archivos: `src/components/phaser/BattleGame.tsx`
  - Deps: FRONT-013
  - DoD: Dynamic import, ssr:false, cleanup pattern, event bridge

- [ ] **FRONT-019**: Implementar BattleScene (Phaser)
  - Archivos: `src/components/phaser/scenes/BattleScene.ts`
  - Deps: FRONT-018
  - DoD: Sprite rendering, animation triggers, damage effects

- [ ] **FRONT-020**: Implementar BattleArena composite
  - Archivos: `src/components/battle/BattleArena.tsx`, `src/app/(battle)/page.tsx`
  - Deps: FRONT-017, FRONT-018
  - DoD: BattleGame + BattleHUD composition, loading states

### 4.2 Backend (mais_back_api_platform)

#### Fase 1: API Layer (Sprint 1)

- [ ] **BACK-001**: Configurar react-query QueryClient
  - Archivos: `src/lib/cache/query-client.ts`, `src/providers/QueryProvider.tsx`
  - Deps: FRONT-001
  - DoD: 24h staleTime, 7d gcTime, timeout 10s, retry 3

- [ ] **BACK-002**: Implementar PokeAPI client base
  - Archivos: `src/lib/pokeapi/client.ts`, `src/lib/pokeapi/endpoints.ts`
  - Deps: BACK-001
  - DoD: Fetch functions con AbortController, error handling

- [ ] **BACK-003**: Implementar rate limiter (60 req/min)
  - Archivos: `src/lib/cache/rate-limiter.ts`
  - Deps: BACK-001
  - DoD: Token bucket algorithm, waitForTokens, singleton

- [ ] **BACK-004**: Implementar data normalizer
  - Archivos: `src/lib/pokeapi/normalizer.ts`
  - Deps: BACK-002, FRONT-005
  - DoD: Raw PokeAPI -> PokemonNormalized, sprite URL mapping

- [ ] **BACK-005**: Crear hooks usePokemonList/usePokemonDetail
  - Archivos: `src/hooks/usePokemonList.ts`, `src/hooks/usePokemonDetail.ts`
  - Deps: BACK-001, BACK-004
  - DoD: Infinite query para lista, prefetch, cache integration

#### Fase 2: Battle Engine Integration (Sprint 2)

- [ ] **BACK-006**: Instalar @pkmn/sim dependencies
  - Archivos: `package.json`
  - Deps: FRONT-001
  - DoD: @pkmn/sim, @pkmn/dex, @pkmn/data instalados

- [ ] **BACK-007**: Implementar ShowdownBattleAdapter
  - Archivos: `src/lib/showdown/adapter.ts`
  - Deps: BACK-006, FRONT-012
  - DoD: Initialize, executeAction, subscribe, state mapping

- [ ] **BACK-008**: Implementar Pokemon -> PokemonSet converter
  - Archivos: `src/lib/showdown/converter.ts`
  - Deps: BACK-006, BACK-007, FRONT-005
  - DoD: Domain types -> Showdown format, moveset generation

- [ ] **BACK-009**: Implementar AI opponent logic
  - Archivos: `src/lib/showdown/ai-opponent.ts`
  - Deps: BACK-007
  - DoD: Random move selection MVP, type effectiveness aware (P2)

- [ ] **BACK-010**: Crear useBattleEngine hook
  - Archivos: `src/hooks/useBattleEngine.ts`
  - Deps: BACK-007, BACK-008, BACK-009, FRONT-013
  - DoD: Adapter integration, state sync, cleanup

### 4.3 QA (mais_quality_assurance)

#### Fase 1: Test Infrastructure (Sprint 1)

- [ ] **QA-001**: Configurar Vitest + React Testing Library
  - Archivos: `vitest.config.ts`, `__tests__/setup.ts`
  - Deps: FRONT-001
  - DoD: Tests corren, coverage report generado

- [ ] **QA-002**: Configurar MSW para PokeAPI mocking
  - Archivos: `__tests__/mocks/handlers.ts`, `__tests__/mocks/server.ts`
  - Deps: QA-001
  - DoD: Todos los endpoints PokeAPI mockdados

- [ ] **QA-003**: Configurar Playwright E2E
  - Archivos: `e2e/playwright.config.ts`, `package.json scripts`
  - Deps: FRONT-001
  - DoD: 3 viewports configurados, screenshots directory

#### Fase 2: Unit Tests (Sprint 1-2)

- [ ] **QA-004**: Tests PokemonCard component
  - Archivos: `__tests__/unit/components/PokemonCard.test.tsx`
  - Deps: QA-001, FRONT-006
  - DoD: Render correcto, type badges, click handler

- [ ] **QA-005**: Tests PokemonFilters component
  - Archivos: `__tests__/unit/components/PokemonFilters.test.tsx`
  - Deps: QA-001, FRONT-010
  - DoD: Filtros independientes y combinados

- [ ] **QA-006**: Tests HPBar component
  - Archivos: `__tests__/unit/components/HPBar.test.tsx`
  - Deps: QA-001, FRONT-015
  - DoD: Color transitions, aria attributes, reduced motion

- [ ] **QA-007**: Tests sprite fallback chain
  - Archivos: `__tests__/unit/components/PokemonSprite.test.tsx`
  - Deps: QA-001, FRONT-007
  - DoD: 4 fallbacks probados, missingno final

- [ ] **QA-008**: Tests type effectiveness utils
  - Archivos: `__tests__/unit/utils/typeEffectiveness.test.ts`
  - Deps: QA-001
  - DoD: 324 combinaciones (18x18), casos críticos validados

- [ ] **QA-009**: Tests battle state machine
  - Archivos: `__tests__/unit/store/battle-store.test.ts`
  - Deps: QA-001, FRONT-013
  - DoD: Transiciones válidas, estado inválido rechazado

#### Fase 3: Integration Tests (Sprint 2)

- [ ] **QA-010**: Tests PokeAPI integration
  - Archivos: `__tests__/integration/api/pokeapi.test.ts`
  - Deps: QA-002, BACK-002
  - DoD: Fetch, normalize, cache, error handling

- [ ] **QA-011**: Tests rate limiter behavior
  - Archivos: `__tests__/integration/api/rate-limiter.test.ts`
  - Deps: QA-001, BACK-003
  - DoD: 60 req/min enforced, queue works

- [ ] **QA-012**: Tests battle flow integration
  - Archivos: `__tests__/integration/battle/battleFlow.test.ts`
  - Deps: QA-002, BACK-007, BACK-010
  - DoD: Initialize -> action -> result cycle

#### Fase 4: E2E Tests (Sprint 2-3)

- [ ] **QA-013**: E2E browse pokedex flow
  - Archivos: `__tests__/e2e/pokedex-flow.spec.ts`
  - Deps: QA-003, FRONT-011
  - DoD: Scroll 3 pages, filter by type, view detail

- [ ] **QA-014**: E2E team selection flow
  - Archivos: `__tests__/e2e/team-select.spec.ts`
  - Deps: QA-003, FRONT-014
  - DoD: Select 6 Pokemon, confirm, preview

- [ ] **QA-015**: E2E complete battle flow
  - Archivos: `__tests__/e2e/battle-flow.spec.ts`
  - Deps: QA-003, FRONT-020
  - DoD: Start -> moves -> victory/defeat, <120s

- [ ] **QA-016**: E2E accessibility tests
  - Archivos: `__tests__/e2e/accessibility.spec.ts`
  - Deps: QA-003
  - DoD: Keyboard nav, screen reader announcements, contrast

#### Fase 5: Visual Regression (Sprint 3)

- [ ] **QA-017**: Visual snapshots pokedex grid
  - Archivos: `__tests__/visual/snapshots/pokedex.spec.ts`
  - Deps: QA-003
  - DoD: 3 viewports, 3 states (empty/loading/populated)

- [ ] **QA-018**: Visual snapshots battle UI
  - Archivos: `__tests__/visual/snapshots/battle.spec.ts`
  - Deps: QA-003
  - DoD: HP bar 5 levels, 4 battle phases

- [ ] **QA-019**: Memory leak test (Phaser cleanup)
  - Archivos: `__tests__/e2e/phaser-lifecycle.spec.ts`
  - Deps: QA-003, FRONT-018
  - DoD: 5 nav cycles, <10% memory growth

#### Fase 6: CI Gates (Sprint 3)

- [ ] **QA-020**: Configurar CI pipeline gates
  - Archivos: `.github/workflows/ci.yml` or equivalent
  - Deps: QA-001, QA-003
  - DoD: Lint, type-check, unit (80%), integration, build gates

- [ ] **QA-021**: Configurar npm audit gate
  - Archivos: `.github/workflows/ci.yml`
  - Deps: QA-020
  - DoD: Audit level moderate, block on vulns

### 4.4 Security (mais_security_specialist)

#### Fase 1: CSP Implementation (Sprint 1)

- [ ] **SEC-001**: Implementar CSP middleware
  - Archivos: `src/middleware.ts` or `next.config.ts`
  - Deps: FRONT-001
  - DoD: Headers CSP completos, font-src incluye gstatic.com

- [ ] **SEC-002**: Validar CSP en tests
  - Archivos: `__tests__/integration/security/csp.test.ts`
  - Deps: SEC-001, QA-001
  - DoD: Header presente, no inline scripts, img-src whitelist

#### Fase 2: Input Sanitization (Sprint 1)

- [ ] **SEC-003**: Implementar sprite URL sanitization
  - Archivos: `src/lib/pokemon/sprite-url.ts`
  - Deps: FRONT-001
  - DoD: encodeURIComponent, path traversal regex, missingno fallback

- [ ] **SEC-004**: Implementar search input sanitization
  - Archivos: `src/lib/pokemon/search-sanitizer.ts`
  - Deps: FRONT-001
  - DoD: Max 50 chars, URL encoding, no special chars injection

- [ ] **SEC-005**: Tests input sanitization
  - Archivos: `__tests__/unit/security/sanitization.test.ts`
  - Deps: SEC-003, SEC-004, QA-001
  - DoD: Path traversal attempts blocked, XSS payloads neutralized

#### Fase 3: Dependency Security (Sprint 1-2)

- [ ] **SEC-006**: Dependency audit inicial
  - Archivos: `package.json` (audit results)
  - Deps: FRONT-001, BACK-006
  - DoD: npm audit --audit-level=moderate pass

- [ ] **SEC-007**: Pin dependency versions
  - Archivos: `package.json`
  - Deps: SEC-006
  - DoD: No ^ ranges para critical deps (phaser, @pkmn/*)

- [ ] **SEC-008**: Configurar Dependabot
  - Archivos: `.github/dependabot.yml`
  - Deps: FRONT-001
  - DoD: Auto PRs for security updates

#### Fase 4: Phaser Security Review (Sprint 2)

- [ ] **SEC-009**: Review Phaser 3.60+ eval usage
  - Archivos: Documentation
  - Deps: FRONT-018
  - DoD: Confirm reduced eval vs 3.x older, document risk

- [ ] **SEC-010**: Isolate Phaser context
  - Archivos: `src/components/phaser/BattleGame.tsx`
  - Deps: FRONT-018
  - DoD: No shared globals, sandboxed execution

---

## 5. CleanCode Compliance

### 5.1 Métricas TypeScript (from cleanCode/typescript.yaml)

| Métrica | Límite | Herramienta | Gate |
|---------|--------|-------------|------|
| CCN por función | <= 15 | ESLint | ERROR |
| Params por función | <= 5 | ESLint | ERROR |
| Statements por función | <= 50 | ESLint | ERROR |
| Nesting depth | <= 5 | ESLint | ERROR |
| Exports por módulo | <= 15 | Manual review | WARN |
| `any` usage ratio | <= 15% | tsc strict | ERROR |
| `@ts-ignore` count | <= 12 | ESLint | WARN |
| Decorators por clase | <= 5 | Manual review | WARN |
| Non-exhaustive switches | 0 | tsc | ERROR |

### 5.2 tsconfig.json Required Flags

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": true,
    "useUnknownInCatchVariables": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true,
    "moduleResolution": "bundler",
    "module": "ESNext",
    "target": "ES2022",
    "isolatedModules": true
  }
}
```

### 5.3 ESLint Rules (MAIS+ Strict)

```javascript
// .eslintrc.js - Key rules from typescript.yaml
{
  "rules": {
    "@typescript-eslint/no-explicit-any": ["error", { "ignoreRestArgs": false }],
    "@typescript-eslint/no-unsafe-assignment": "error",
    "@typescript-eslint/no-unsafe-member-access": "error",
    "@typescript-eslint/no-floating-promises": "error",
    "@typescript-eslint/ban-ts-comment": ["error", { "ts-ignore": true }],
    "max-params": ["error", 5],
    "complexity": ["error", 15],
    "max-depth": ["error", 5],
    "max-statements": ["error", 50]
  }
}
```

### 5.4 Anti-Patterns to Avoid

| ID | Patrón | Severidad | Detección | Remediación |
|----|--------|-----------|-----------|-------------|
| TS-ANY-001 | `any` excesivo | HIGH | any_usage_ratio > 0.15 | Usar `unknown` + type guards |
| TS-TSIGNORE-001 | Exceso @ts-ignore | HIGH | count > 12 | Usar `satisfies`, refactor |
| TS-UNSAFE-001 | Type assertions peligrosas | HIGH | `as any`, `as unknown as` | Modelar tipos correctamente |
| TS-EXHAUST-001 | Switch no exhaustivo | HIGH | Non-exhaustive union | Añadir `assertNever(x)` |
| TS-PROM-001 | Promesas huérfanas | HIGH | Floating promises | Usar `await`/`return` |
| TS-DOMXSS-001 | innerHTML inseguro | CRITICAL | `innerHTML =` | Usar textContent |

### 5.5 Bundle Size Targets

| Ruta | Target gzip | Herramienta | Gate |
|------|-------------|-------------|------|
| /pokedex | < 150KB | webpack-bundle-analyzer | WARN |
| /battle | < 300KB | webpack-bundle-analyzer | WARN |
| LCP | < 2.5s | Lighthouse | WARN |
| FID | < 100ms | Lighthouse | WARN |
| CLS | < 0.1 | Lighthouse | WARN |

---

## 6. Timeline y Dependencias

### 6.1 Sprint Overview

| Sprint | Duración | Focus | Agentes |
|--------|----------|-------|---------|
| Sprint 1 | Semana 1-2 | Setup + Pokedex Core | Frontend, Backend, QA, Security |
| Sprint 2 | Semana 3-4 | Battle Module + Integration | Frontend, Backend, QA |
| Sprint 3 | Semana 5-6 | Polish + E2E + Visual | QA, Security |
| Sprint 4 | Semana 7-8 | Deploy + Documentation | All |

### 6.2 Critical Path

```
FRONT-001 --> FRONT-002 --> BACK-001 --> BACK-002 --> BACK-004 --> FRONT-006
    |            |              |            |            |
    v            v              v            v            v
SEC-001      FRONT-004      BACK-003     QA-002       FRONT-009
    |            |              |            |            |
    v            v              v            v            v
SEC-002      FRONT-010      QA-011       QA-010       FRONT-011
                                              |
                                              v
                                         QA-013 (E2E)

FRONT-001 --> BACK-006 --> BACK-007 --> BACK-010 --> FRONT-018
    |            |            |            |            |
    v            v            v            v            v
SEC-006       QA-001       FRONT-013     FRONT-017    FRONT-019
    |            |            |            |            |
    v            v            v            v            v
SEC-007       QA-009       BACK-008     FRONT-016    FRONT-020
                                              |
                                              v
                                         QA-015 (E2E Battle)
```

---

## 7. Definition of Done (Global)

### 7.1 Código

- [ ] TypeScript compila sin errores (strict mode)
- [ ] ESLint sin errores (MAIS+ config)
- [ ] No `any` sin justificación documentada
- [ ] Tests unitarios >= 80% coverage
- [ ] Todos los exports < 15 por módulo
- [ ] CCN < 15 en todas las funciones

### 7.2 Features

- [ ] Funcionalidad implementada según spec
- [ ] Responsive (375px, 768px, 1920px)
- [ ] Keyboard navigable
- [ ] Screen reader friendly (WCAG 2.1 AA)
- [ ] Loading states implementados
- [ ] Error states implementados

### 7.3 QA

- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] E2E critical flows pass
- [ ] Visual regression reviewed
- [ ] Memory leak test pass (<10% growth)
- [ ] Accessibility audit pass (0 violations)

### 7.4 Security

- [ ] CSP headers implementados
- [ ] Input sanitization implementada
- [ ] npm audit pass (moderate level)
- [ ] Dependencies pinned
- [ ] No hardcoded secrets

### 7.5 Performance

- [ ] LCP < 2.5s
- [ ] FID < 100ms
- [ ] CLS < 0.1
- [ ] Bundle sizes within targets
- [ ] Virtual grid working (no 1025 DOM nodes)

---

## 8. Communication Protocol

### 8.1 Agent Sync Points

| Punto | Cuando | Participantes | Output |
|-------|--------|---------------|--------|
| Daily Sync | Diario | All agents via council | Progress update |
| Sprint Review | Fin Sprint | All agents | Demo + retrospective |
| Architecture Review | Antes de Battle | Architect, Backend, Frontend | ADRs approved |
| Security Gate | Pre-deploy | Security, QA | Security sign-off |

### 8.2 Conflict Resolution

1. **Identificar conflicto**: Agente reporta en council discussion
2. **Evidencia**: Comandos ejecutados, logs, métricas
3. **Propuesta**: Cada agente propone solución
4. **Decisión**: Technical Excellence (este agente) decide con rationale
5. **Documentar**: Actualizar plan.md con resolución

---

## 9. Notas Finales

### 9.1 Scope Assessment

- **Clasificación**: MVP+ (IA time <8.3h estimado)
- **QA Requirements**: LINT + BUILD + SMOKE + UNIT + E2E + VISUAL
- **Riesgo Global**: MEDIUM (todos los HIGH mitigados)

### 9.2 ADRs Generados

- ADR-001: Battle Engine Selection (@pkmn/sim)
- ADR-002: Dynamic Import Strategy (Phaser)
- ADR-003: Cache Strategy (24h/7d)

### 9.3 Próximos Pasos

1. **Inmediato**: FRONT-001 (Next.js setup)
2. **Paralelo**: SEC-001 (CSP), QA-001 (Vitest setup)
3. **Bloqueante**: Ninguno - consenso 100%

---

*Plan generado por mais_technical_excellence*
*Council: COUNCIL-20260221060311*
*Fecha: 2026-02-21*
*Consenso: 100% (5/5 agentes)*
