# WebOS State Investigation - Implementation Plan

**Council ID**: webos-state-analysis-20260316-1815
**Date**: 2026-03-16
**Status**: APPROVED

---

## Decisiones Tecnicas

### DT-001: Priorizar jsdom dependency como prerequisito
**Rationale**: Sin jsdom, no se puede validar ningún cambio de código. 15 minutos de esfuerzo con impacto CRITICAL path.

### DT-002: Svelte 5 migration antes de LOC reduction
**Rationale**: Migrar primero reduce riesgo de merge conflicts. Extracción de componentes desde código migrado es más estable.

### DT-003: Document singleton pattern (ADR-005) en lugar de DI refactor
**Rationale**: 5-7 días de esfuerzo para riesgo LOW. EventBus ya mitiga testability concerns.

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                         WebOS Architecture                       │
├─────────────────────────────────────────────────────────────────┤
│  SHELL (vanilla TS)                                             │
│  ├── Boot.ts (orchestrator)                                     │
│  ├── Dock.ts (app manifest)                                     │
│  ├── TopPanel.ts (tray)                                         │
│  ├── DesktopIcons.ts (desktop grid)                             │
│  └── Wallpaper.ts                                               │
├─────────────────────────────────────────────────────────────────┤
│  SERVICES (singletons)                                          │
│  ├── SettingsService ───────────────────────────────────────┐   │
│  ├── MetricsService                                         │   │
│  ├── EventBus (typed pub/sub)                               │   │
│  ├── CsrfService                                            │   │
│  └── SanitizerService                                       │   │
├─────────────────────────────────────────────────────────────────┤
│  APPS (10 built-in)                                             │
│  ├── maistack/                                                   │
│  │   ├── domain/ (ChatEngine, SessionManager, RunLauncher)      │
│  │   ├── providers/ (5 AI adapters)                              │
│  │   └── components/ (Svelte 5 runes)                            │
│  ├── mais-dashboard/ (8 tabs, needs Svelte 5 migration)         │
│  ├── terminal/ (PTY bridge)                                      │
│  └── [7 other apps]                                              │
├─────────────────────────────────────────────────────────────────┤
│  INFRASTRUCTURE                                                  │
│  ├── wm/ (WindowManager + Controllers)                          │
│  ├── vfs/ (VirtualFileSystem + 4 adapters)                      │
│  └── ipc/ (EventBus types)                                      │
├─────────────────────────────────────────────────────────────────┤
│  BACKEND (Vite plugins)                                         │
│  ├── vite-health-plugin.ts                                      │
│  ├── vite-fs-plugin.ts                                          │
│  ├── vite-pty-plugin.ts                                         │
│  ├── vite-github-plugin.ts                                      │
│  ├── vite-cleancode-plugin.ts                                   │
│  └── vite-token-routes.ts                                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## Asignacion de Agentes

### Fase 1: Prerequisitos (15 min + 30 min)

| Agent | Task | Files | DoD | Duration |
|-------|------|-------|-----|----------|
| **front_two** | TEST-001: Install jsdom | `webos/package.json` | `npm run test` passes without dependency errors | 15 min |
| **tech_excell** | ADR-005: Document singleton pattern | `webos/docs/adr/ADR-005-service-singletons.md` | ADR committed, rationale documented | 30 min |

### Fase 2: Svelte 5 Migration (2-3 dias)

| Agent | Task | Files | DoD | Duration |
|-------|------|-------|-----|----------|
| **front_one** | Replace `<svelte:component>` in MaisDashboard | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` (12 instances) | Zero deprecation warnings, all 8 tabs load correctly | 1.5 d |
| **front_one** | Add `$state` to ProviderSettings focus traps | `webos/src/apps/maistack/components/ProviderSettings.svelte` | Focus trap works after provider switch, `$state` declarations | 0.5 d |
| **front_one** | Fix InputDialog a11y | `webos/src/components/InputDialog.svelte` | `for`/`id` association, axe-core passes | 0.5 d |

### Fase 3: Test Fixes (1 dia)

| Agent | Task | Files | DoD | Duration |
|-------|------|-------|-----|----------|
| **front_two** | Create VFS mock factory | `webos/src/__mocks__/vfs.ts` | Reusable mock exported | 0.25 d |
| **front_two** | Fix DesktopIcons tests | `webos/src/shell/__tests__/DesktopIcons.test.ts` | 5/5 tests pass | 0.25 d |
| **qa_one** | Add E2E keyboard navigation test | `webos/src/apps/maistack/e2e/keyboard-nav.spec.ts` | Focus trap validated via Playwright | 0.5 d |

### Fase 4: LOC Reduction (5 dias)

| Agent | Task | Files | DoD | Duration |
|-------|------|-------|-----|----------|
| **front_one** | Extract GithubPanel sub-tabs | `webos/src/apps/mais-dashboard/components/GithubPanel.svelte` + 8 new components | Main file <300 LOC, each sub-tab <200 LOC | 3 d |
| **front_one** | Extract MaiStackGit tabs | `webos/src/apps/maistack/MaiStackGit.svelte` + 4 new views | Main file <300 LOC | 1 d |
| **front_one** | Extract PlanList components | `webos/src/apps/mais-dashboard/components/PlanList.svelte` + 3 new components | Main file <300 LOC | 1 d |

---

## Riesgos

| Risk | Severity | Trigger | Mitigation |
|------|----------|---------|------------|
| Svelte 5 breaking change | MEDIUM | `<svelte:component>` removal in future Svelte | Migrate incrementally, test each tab |
| Focus trap regression | HIGH | ProviderSettings $state change | Add E2E keyboard test |
| Component extraction regression | MEDIUM | Large refactors touch multiple files | Run full test suite before/after |
| Test flakiness from VFS mock | MEDIUM | Mock doesn't match real VFS behavior | Create shared mock factory, validate against real VFS |
| GLMAdapter test failures | LOW | External API dependency | Mock in tests, don't call real API |

---

## Verification Commands

```bash
# Fase 1 - Test infrastructure
cd webos && npm install --save-dev jsdom && npm run test:run

# Fase 2 - Svelte 5 migration
cd webos && npm run check  # Zero deprecation warnings expected

# Fase 3 - Test fixes
cd webos && npm run test:run  # 77/77 tests pass

# Fase 4 - LOC verification
find webos/src/apps -name "*.svelte" -exec wc -l {} \; | sort -rn | head -10
# Expected: All files < 650 LOC
```

---

## Success Criteria

- [ ] TEST-001: `npm run test:run` passes (77/77 tests)
- [ ] Svelte 5: Zero deprecation warnings (`npm run check`)
- [ ] A11y: Zero WCAG AA violations (axe-core audit)
- [ ] MODULE-001: All components < 650 LOC
- [ ] ADR-005: Singleton pattern documented

---

*Plan generated by MAIS+ Council | 2026-03-16*
