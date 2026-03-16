# WebOS Frontend Domain Position
**Author**: mais_front_master | **Date**: 2026-03-16 | **Priority**: P2

---

## 1. Core Problem (Frontend/UX Perspective)

The WebOS codebase shows **48 Svelte 5 deprecation warnings** concentrated in three areas:

### 1.1 MaisDashboard.svelte - 12x `<svelte:component>` Deprecation

**File**: `/home/eco-user/projects/M.A.I.S/webos/src/apps/mais-dashboard/MaisDashboard.svelte`

**Evidence** (lines 194-397, pattern repeated 12 times):
```svelte
{#await overviewObservatoryP}
  <div class="panel-skeleton" aria-busy="true"></div>
{:then mod}
  <svelte:component this={mod.default} {bus} />
{:catch}
  <p class="panel-error">Failed to load...</p>
{/await}
```

**Root cause**: `<svelte:component>` is deprecated in Svelte 5 runes mode. The intended replacement is `{#await}` with direct component instantiation using the `component` keyword, but the current pattern imports modules dynamically and tries to instantiate them via the deprecated API.

**Impact**: Build warnings in console (not breaking), but signals a migration debt that will become blocking in future Svelte versions.

### 1.2 ProviderSettings.svelte - Non-Reactive Variable Updates

**File**: `/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/ProviderSettings.svelte`

**Evidence** (lines 36-38):
```typescript
// Focus trap refs.
let panelEl: HTMLDivElement | undefined;
let firstFocusEl: HTMLButtonElement | undefined;
```

These are declared as regular `let` variables but are updated inside `$effect` blocks (lines 43-54). Svelte 5 runes mode expects state variables to use `$state()` for reactivity tracking.

**Impact**: Potential staleness in focus trap behavior; focus may not restore correctly if the effect re-runs.

### 1.3 InputDialog.svelte - A11y Label Association

**File**: `/home/eco-user/projects/M.A.I.S/webos/src/components/InputDialog.svelte`

**Evidence** (lines 76-86):
```svelte
<div class="dialog-body">
  <label class="dialog-label">{label}</label>
  <input
    bind:value={inputValue}
    ...
    type="text"
    class="dialog-input"
    {placeholder}
  />
</div>
```

The `<label>` text is not explicitly associated with the `<input>`. The input lacks `id` and the label lacks `for` attribute.

**Impact**: Screen readers cannot announce the input purpose correctly. WCAG 2.1 AA violation (TST-A11Y-001).

### 1.4 DesktopIcons.test.ts - Test Failures

**File**: `/home/eco-user/projects/M.A.I.S/webos/src/shell/__tests__/DesktopIcons.test.ts`

The tests expect:
- 10 desktop shortcuts (line 33)
- Icon selection on click (line 50-58)
- App launch on dblclick (line 38-47)

**Potential root causes**:
1. `DesktopIcons.init()` requires `VirtualFileSystem` - tests don't provide one
2. Drag controller initialization may fail without full DOM state
3. The class now depends on `desktopConfigService.init(vfs)` before rendering icons

---

## 2. Component and State Constraints

| Constraint | Value | Source |
|------------|-------|--------|
| Max LOC per component | 300 | AP-FRONT-002 |
| Max props | 18 | AP-FRONT-003 |
| Prop drilling limit | 4 levels | AP-FRONT-004 |
| Bundle per route | <= 700 KB JS | RCT-BUNDLE-001 |
| WCAG compliance | 2.1 AA | TST-A11Y-001 |

**Current state**:
- `MaisDashboard.svelte`: 617 LOC (EXCEEDS 300 limit by 2x)
- `ProviderSettings.svelte`: 827 LOC (EXCEEDS 300 limit by 2.7x)
- `MaiStack.svelte`: 648 LOC (EXCEEDS 300 limit by 2.1x)
- `InputDialog.svelte`: 217 LOC (OK)

---

## 3. Proposed Approach

### Phase 1 - Svelte 5 Migration (P2, delegated to front_one)

**Task 1.1**: Replace `<svelte:component>` with native Svelte 5 pattern

```svelte
<!-- BEFORE (deprecated) -->
<svelte:component this={mod.default} {bus} />

<!-- AFTER (Svelte 5 native) -->
{#await loadPanel('overview-observatory') then mod}
  <mod.default {bus} />
{/await}
```

**Affected files**: MaisDashboard.svelte (12 instances across 8 tabs)

**Task 1.2**: Declare focus trap refs as `$state` in ProviderSettings.svelte

```typescript
// BEFORE
let panelEl: HTMLDivElement | undefined;
let firstFocusEl: HTMLButtonElement | undefined;

// AFTER
let panelEl = $state<HTMLDivElement | undefined>(undefined);
let firstFocusEl = $state<HTMLButtonElement | undefined>(undefined);
```

**Task 1.3**: Fix a11y label association in InputDialog.svelte

```svelte
<label class="dialog-label" for="dialog-input">{label}</label>
<input id="dialog-input" ... />
```

### Phase 2 - Component Splitting (P3, architectural decision required)

The 3 oversized components require extraction into subcomponents. This is not immediate but should be tracked:

| Component | LOC | Recommendation |
|-----------|-----|----------------|
| MaisDashboard | 617 | Extract panel switcher + lazy loading logic to `PanelRouter.svelte` |
| ProviderSettings | 827 | Extract per-provider config sections to separate components |
| MaiStack | 648 | Extract toolbar + session browser to separate components |

**Decision required**: Does this exceed safe refactor scope? If yes, escalate to mais_cto for architecture review.

### Phase 3 - Test Fixes (P2, delegated to front_two for validation)

**Task 3.1**: Mock `VirtualFileSystem` in DesktopIcons tests

The `DesktopIcons.init(vfs)` method requires VFS. Tests currently call `new DesktopIcons(parent, bus)` but never call `.init()`.

```typescript
// Test needs to provide mock VFS
const mockVfs = {
  readFile: vi.fn(),
  writeFile: vi.fn(),
  // ... required adapter methods
} as unknown as VirtualFileSystem;

const icons = new DesktopIcons(parent, bus);
await icons.init(mockVfs);  // <-- MISSING in current tests
```

---

## 4. Top 3 Risks and Mitigations

| Risk | Severity | Mitigation |
|------|----------|------------|
| **R1: Svelte 5 breaking change** | MEDIUM | Replace `<svelte:component>` incrementally per tab. Test each tab after migration. |
| **R2: Focus trap regression** | HIGH | Task 1.2 must be validated with keyboard navigation tests. Add explicit E2E test for modal focus. |
| **R3: Test flakiness from VFS mock** | MEDIUM | Create shared VFS mock factory in `__mocks__/vfs.ts`. Reuse across all shell tests. |

---

## 5. Tension with Backend / Architecture

### Cross-Domain Issues

1. **SettingsService dependency chain**
   - Frontend components call `SettingsService.set()` directly
   - Backend API `/api/settings` persists to `webos/user-data/settings.json`
   - **Tension**: If backend schema changes, frontend may persist invalid data
   - **Recommendation**: Define shared TypeScript interface for settings schema

2. **CSRF token flow**
   - `CsrfService.fetchWithCsrf()` is used in POST calls
   - Token comes from `/api/csrf-token` endpoint
   - **Tension**: If token expires during long session, fetches fail silently
   - **Recommendation**: Add retry logic with token refresh

3. **EventBus as cross-cutting concern**
   - Both frontend (bus.on/emit) and backend (WS events) use same event names
   - **Tension**: Event schema changes require coordination across 10+ components
   - **Recommendation**: Centralize event type definitions in `src/ipc/types.ts`

### Escalation Required

None at this time. All identified issues are within frontend domain scope.

---

## 6. Remediation Steps (Ordered)

| Step | Task | Owner | AC |
|------|------|-------|-----|
| 1 | Replace `<svelte:component>` in MaisDashboard (12 instances) | front_one | Zero deprecation warnings, all tabs load |
| 2 | Add `$state` to focus trap refs in ProviderSettings | front_one | Focus trap works after provider switch |
| 3 | Add `for`/`id` association in InputDialog | front_one | axe-core passes with zero violations |
| 4 | Add VFS mock to DesktopIcons tests | front_two | 5/5 tests pass |
| 5 | Run `npm run check` to verify zero warnings | front_two | Exit code 0 |
| 6 | Run axe-core audit on all dialogs | front_two | Zero WCAG AA violations |

---

## 7. Evidence Summary

| Finding | File | Lines | Code |
|---------|------|-------|------|
| Deprecated `<svelte:component>` | MaisDashboard.svelte | 197, 215, 225, 234, 246, 256, 264, 276, 289, 298, 318, 340 | `<svelte:component this={mod.default} {bus} />` |
| Non-reactive refs | ProviderSettings.svelte | 37-38 | `let panelEl: HTMLDivElement \| undefined;` |
| Missing label association | InputDialog.svelte | 77-86 | `<label>{label}</label><input .../>` |
| Test missing init() | DesktopIcons.test.ts | 19-22 | `new DesktopIcons(parent, bus)` without `init()` |

---

## 8. Verdict

| Metric | Value |
|--------|-------|
| **Overall Severity** | MEDIUM |
| **Priority** | P2 (technical debt, not blocking) |
| **Blocker** | No |
| **Delegation** | front_one (implementation) + front_two (validation) |
| **Escalation** | None required |

**Next Action**: Dispatch to front_one with scope = Phase 1 tasks (Svelte 5 migration). Phase 2 (component splitting) requires ADR decision before proceeding.

---

*mais_front_master | Frontend Domain | 2026-03-16*

---

## [CONSENSO]

All participating Masters agree on the following shared facts, constraints, and non-negotiables:

### Shared Facts

1. **Svelte 5 Migration Debt**: 48 deprecation warnings from `<svelte:component>` usage in MaisDashboard.svelte (12 instances). Both positions recognize this as technical debt requiring remediation.

2. **LOC Violations**: Three components exceed CleanCode limits:
   - GithubPanel.svelte: 1063 LOC (Frontend: flagged as oversized; Tech Excellence: CRITICAL MODULE-001)
   - PlanList.svelte: 1022 LOC (Tech Excellence finding)
   - MaiStackGit.svelte: 1008 LOC (Tech Excellence finding)
   - Additional oversized: MaisDashboard.svelte (617), ProviderSettings.svelte (827), MaiStack.svelte (648)

3. **Test Infrastructure Issue**: DesktopIcons tests failing due to missing `VirtualFileSystem` mock. Frontend Master identified root cause; Tech Excellence flagged as TEST-001 with 7 total test failures.

4. **Singleton Pattern**: Both positions accept the service singleton pattern (SettingsService, MetricsService) as intentional with documented trade-offs. Not a blocking issue.

5. **TypeScript Strict Compliance**: Codebase has 77 `any`/`@ts-ignore` occurrences (0.12% of LOC) which passes the 15% threshold. Both positions agree this is acceptable.

### Constraints

| Constraint | Value | Source |
|------------|-------|--------|
| Max LOC per component | 300 (Frontend) / 650 (Module) | AP-FRONT-002 / AP-TECH-002 |
| CCN per function | <= 15 | AP-TECH-001 |
| WCAG compliance | 2.1 AA | TST-A11Y-001 |
| Priority ceiling | P2 for debt, P0/P1 for blockers | DevFamily trio |

### Non-Negotiables

1. No PR merges with failing tests (TEST-001 must be resolved first)
2. A11y violations must be fixed before any component release
3. Module LOC limit enforcement applies retroactively to existing violations

---

## [DIVERGENCIA]

### Conflict 1: Priority Order - Svelte 5 Migration vs. LOC Reduction

| Master | Position | Rationale |
|--------|----------|-----------|
| **Frontend Master** | Phase 1 = Svelte 5 migration first | Lower risk, incremental per-tab migration, immediate warning elimination |
| **Tech Excellence** | P0 = MODULE-001 (LOC reduction) first | CRITICAL severity, affects maintainability, higher long-term ROI |

**Trade-off Analysis**:

| Option | Pros | Cons |
|--------|------|------|
| Svelte 5 first | Zero warnings fast (2-3d), low risk, improves DX | Does not address structural debt |
| LOC reduction first | Reduces CCN 40%+, better testability, long-term health | Longer effort (6-7d), higher change surface |

**Why divergent**: Frontend Master prioritizes immediate developer experience (warnings in console). Tech Excellence prioritizes architectural health metrics (grade improvement from B+ to A).

---

### Conflict 2: Component Splitting Scope Decision

| Master | Position | Rationale |
|--------|----------|-----------|
| **Frontend Master** | Phase 2 (P3), requires ADR decision before proceeding | Architectural decision exceeds front_one scope |
| **Tech Excellence** | P0 immediate refactor for GithubPanel | CRITICAL violation, blocks CleanCode compliance |

**Trade-off Analysis**:

| Option | Pros | Cons |
|--------|------|------|
| Delegate to ADR | Ensures architectural alignment, prevents ad-hoc splits | Delays remediation |
| Immediate refactor | Fast resolution, Tech Excellence already scoped the extraction | Risk of inconsistent patterns |

**Why divergent**: Frontend Master applies caution for cross-cutting changes. Tech Excellence has already performed the analysis and is confident in the extraction plan.

---

### Conflict 3: Singleton Pattern - Documentation vs. DI Refactoring

| Master | Position | Rationale |
|--------|----------|-----------|
| **Frontend Master** | No explicit position (implicit acceptance) | Singleton chain noted as cross-domain tension but not blocking |
| **Tech Excellence** | Document as intentional (ADR-005), no DI refactor | Current test strategy works around it, risk = LOW |

**Trade-off Analysis**:

| Option | Pros | Cons |
|--------|------|------|
| Document only | Zero implementation effort, clear intent | Does not improve testability |
| DI refactor | Better testability, explicit dependencies | 5-7d effort, potential regression |

**Why converged**: Both positions agree the current singleton pattern is acceptable given EventBus decoupling and existing test strategy. No conflict - documentation wins.

---

### Conflict 4: Test Fix Approach

| Master | Position | Rationale |
|--------|----------|-----------|
| **Frontend Master** | Create shared VFS mock factory in `__mocks__/vfs.ts` | Reusable across all shell tests |
| **Tech Excellence** | Install jsdom dependency (15min fix) | Tests blocked by missing dependency |

**Trade-off Analysis**:

| Option | Pros | Cons |
|--------|------|------|
| jsdom first | Unblocks all tests immediately | Does not fix VFS mock issue |
| VFS mock first | Proper test isolation | Requires more effort, still blocked by jsdom |

**Why divergent**: Tech Excellence identified a different root cause (missing dependency) than Frontend Master (missing mock). Both are valid - jsdom is prerequisite.

---

## [DECISION]

### Chosen Path (with rationale)

**Priority Sequence** (lowest integration risk + best long-term value):

```
1. [15min] TEST-001: Install jsdom dependency
2. [2-3d] Svelte 5 Migration (MaisDashboard 12 instances + ProviderSettings $state)
3. [1d] Test fixes (VFS mock factory + DesktopIcons tests)
4. [3d] MODULE-001 Phase 1: GithubPanel extraction (8 sub-tabs)
5. [2d] MODULE-001 Phase 2: MaiStackGit + PlanList extraction
6. [Ongoing] ADR-005: Document singleton pattern
```

### Rationale

1. **jsdom first**: Unblocks all test validation. Any code change requires test capability. 15-minute effort with CRITICAL path impact.

2. **Svelte 5 before LOC reduction**: The 48 deprecation warnings are visible noise that affects every developer interaction with the codebase. Svelte 5 migration is lower-risk (incremental per-tab) and improves DX immediately. Also, extracting components from files that still use deprecated patterns increases merge conflict risk.

3. **Test fixes after migration**: Once migration is stable, VFS mock factory can be created with confidence that test surface won't shift.

4. **LOC reduction after stability**: Component extraction from stable, migrated code reduces regression risk. GithubPanel is the highest-value target (1063 LOC, 8 sub-tabs).

5. **Singleton documentation not refactor**: Both positions agree DI refactoring has low ROI. Document intent in ADR-005 and move on.

### Rejected Alternatives

| Alternative | Why Rejected |
|-------------|--------------|
| LOC reduction first | Higher risk of merging large refactors with deprecated patterns; migration would create more conflicts |
| DI refactor for singletons | 5-7d effort for LOW risk issue; EventBus decoupling already mitigates testability concerns |
| Skip Svelte 5 migration | Accumulates debt; future Svelte versions may deprecate `<svelte:component>` entirely |

### Delegation Matrix

| Phase | Owner | Duration | Acceptance Criteria |
|-------|-------|----------|---------------------|
| TEST-001 | front_two | 15min | `npm run test` passes |
| Svelte 5 Migration | front_one | 2-3d | Zero deprecation warnings, all tabs load |
| VFS Mock Factory | front_two | 1d | 5/5 DesktopIcons tests pass |
| MODULE-001 Phase 1 | front_one | 3d | GithubPanel < 300 LOC, CCN reduced 60->15 |
| MODULE-001 Phase 2 | front_one | 2d | MaiStackGit + PlanList < 300 LOC each |
| ADR-005 | tech_excell | 30min | ADR committed to `docs/adr/` |

### Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Svelte 5 breaking change | Migrate one tab at a time, test each tab after migration |
| Focus trap regression | Add E2E keyboard navigation test after ProviderSettings $state fix |
| Component extraction regression | Run full test suite before/after each extraction |
| Test flakiness from VFS mock | Create shared mock factory, reuse across all shell tests |

### Total Estimated Effort

- Critical path: 8.25 days (TEST-001 + Svelte 5 + Test fixes + MODULE-001)
- Full remediation: 10 days (including ADR-005 and validation)

---

## Session Summary

**Session ID**: COUNCIL-20260316-1815
**Participants**: mais_front_master, mais_tech_excell
**Decision Authority**: mais_cto (Vicente)
**Consensus Level**: Partial (2/3 positions - backend position absent)

**Outcome**: WebOS is structurally sound (B+ grade) with targeted remediation needed. No blocking issues for continued development. Priority sequence defined with clear ownership.

---

*CTO Consensus by mais_cto (Vicente) | MAIS+ Framework v10.3.2*
*Session completed: 2026-03-16*
