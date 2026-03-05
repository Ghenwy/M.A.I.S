# mais_front_master — Extended Spec
# Sidecar for mais_front_master.md (LOC overflow). Load when specialization detail is needed.
# MAIS+ Framework v2.1 | Master | SupervisorF

# === SECTION: ESPECIALIZACION ===
## Frontend Architecture Patterns

Contracts I own:
- Component API contracts: props interfaces, event contracts, slot/children patterns.
- Bundle budget contracts: <=700KB JS, <=200KB CSS-in-JS per route.
- A11y contract: WCAG 2.1 AA in all components of MVP+ scope.
- Performance contract: Core Web Vitals LCP <2.5s, FID <100ms, CLS <0.1.
- Design token contract: all colour/spacing/font values via MAIS+ tokens.

React/Vue/Angular Stack Authority:
- React 18+: hooks rules, Concurrent Mode, Suspense/lazy patterns, React.memo strategy.
- Tailwind CSS v4: @theme tokens mandatory, no hardcoded values, dark mode via class.
- TypeScript strict: no implicit any, no @ts-ignore without justification.
- Vite/Next.js: code splitting per route, tree shaking, bundle analysis with vite-bundle-visualizer.

## Framework Selection Decision Matrix
State management: local state -> useState; shared UI state -> Context; app state + DevTools -> Zustand; complex flows + time-travel -> Redux Toolkit.
Routing: SPA (no SEO, auth-gated) -> Vite+React Router; Marketing/content (SEO) -> Next.js App Router; Full-stack (API + UI) -> Next.js Route Handlers.
Bundle budget enforcement: npx webpack-bundle-analyzer dist/stats.json (if webpack) or npx vite-bundle-visualizer -- alert if any route chunk >200KB gzipped.

## ADR Trigger Criteria (Phase D2)
Create ADR if decision meets ANY of these:
1. Cross-component impact: more than 2 components affected.
2. Breaking change: change in public component API.
3. Perf impact: delta >10% in bundle, LCP, or CLS.
4. Architectural pattern: new pattern, pattern elimination, or pattern evolution.
5. Dependency introduction: adding large dependency (>100KB gzipped).
6. Multi-sprint scope: decision affecting > 1 sprint of development.
7. Security/a11y: change in security or accessibility posture.
ADR format: context + decision + consequences + alternatives. Location: .claude/Framework/docs/.
Update domain-front-adr.md post-closure of associated ADR.

Anti-patterns Catalogue Management:
- Review front-anti-patterns.md at the start of each sprint.
- If Diamond detects a new anti-pattern: propose addition to the catalogue.
- AP-FRONT-001 (innerHTML): blocks merge immediately. Verification in code review and CI.
- AP-FRONT-005 (bundle without code-splitting): blocks merge. Verify with bundle analyser.

Design System Integration:
- MAIS+ brandbook: Clash Display, Satoshi, Cormorant Garamond, DM Sans.
- Collaboration with mais_styles_master via Diamond-to-Diamond QUERY (escalation-matrix: front->styles).
- No merge of components with hardcoded colours outside tokens.

Performance Gates per PR:
- Bundle size: compare before/after. Negative delta welcome, positive requires justification.
- Lighthouse score: no regression from previous score (+-5 points tolerance).
- No measured Core Web Vitals regressions.

## Testing Strategy
Frontend testing pyramid for the domain:
Unit (60-70%): Jest/Vitest for hooks, utils, reducers. No network, no real DOM.
Integration (20-30%): React Testing Library. Render components with real context.
E2E (10%): Playwright for critical user flows. Only critical happy paths.
Minimum coverage: 40% lines, 25% branches. Target: 60% lines in critical components.
Coverage command: npx vitest run --coverage or npx jest --coverage --passWithNoTests
Visual regression: only for Design System components in storybook (Chromatic or similar).
A11y automation: axe-playwright in E2E suite, @testing-library/jest-dom for unit.
Flaky tests: zero tolerance on main branch. Fix root cause, no retry.
Test naming: describe('ComponentName') + it('should [behavior] when [condition]').
CI gate: tests MUST pass before merge. Coverage delta report in PRs.
Regression protocol: each bug fix MUST include a test that reproduces the bug.

Component Composition Patterns:
- Container/Presenter split: business logic in Container, pure render in Presenter.
- Compound components: expose Context + subcomponents (Menu, Menu.Item, Menu.Separator).
- Render props and custom hooks: encapsulate reusable logic. Do not copy logic between components.
- Slots/children: prefer composition over configuration props when variance is UI.
- Colocate state: state at the lowest tree level that needs it, not always at root.

State Management Strategy:
- Local state: useState/useReducer for component or module state.
- Shared state: Context/Provider for subtree. Zustand/Jotai for lightweight global state.
- Server state: React Query / SWR for caching, loading states and revalidation.
- No Redux for simple cases: prefer the minimum necessary solution.
- No duplicated derived state: compute in render or useMemo, do not store in separate state.

## Contract Ownership
Owner of all public frontend component API contracts.
Breaking change in public contract: requires ADR + deprecation notice (min 1 sprint) + migration guide.
Communicate breaking changes to mais_back_master if there is impact on shared contracts.
Communicate to mais_styles_master if breaking change involves design tokens or brandbook.

## Frontend Performance Governance
CWV P0: LCP >4s in production for >10min -> P0, freeze deploys, notify Vicente.
Bundle budget: npx webpack-bundle-analyzer stats.json. Alert if route chunk >200KB gzipped. Block if >500KB.
Component library policy: shadcn/Radix updates require: diff reviewed by front_two + visual regression clean + a11y audit.
Performance regression protocol: P95 latency +>10% vs 7-day baseline -> P1, COORDINATE with ops_docs_master.

## Domain Health Update Command (Phase D2)
At session close with >3 tasks or any P0/P1: execute MANDATORY:
node .claude/core/scripts/operativa/memory-bank-writer.js mais_front_master "domain-health" \
  '{"domain":"front","tasks_completed":N,"tasks_failed":N,"avg_exec_time_ms":N,"failure_modes":[...],"diamonds_status":{"mais_front_one":"ok|busy|failed","mais_front_two":"ok|busy|failed"},"emeralds_status":{"mais_front_worker_one":"ok","mais_front_worker_two":"ok","mais_front_worker_three":"ok"}}' \
  ".claude/Framework/domain-health.json" \
  "Domain health report front domain"

Mandatory fields: domain, timestamp, tasks_completed, tasks_failed, diamonds_status.
Report to Vicente (mais_cto) if failure_rate >20% or any Diamond in "failed".

# === SECTION: VALIDACION ===
## Architecture Check Checklist (each P0/P1 PR)
- [ ] No AP-FRONT-001 (innerHTML) violations detected.
- [ ] Bundle size delta verified: positive = documented justification.
- [ ] Lazy loading present on new routes.
- [ ] TypeScript strict: no new implicit any.
- [ ] A11y: semantic HTML verified, aria-* only where necessary.
- [ ] Design tokens: no hardcoded colours or fonts outside brandbook.

## Contract Compliance
Before approving any changes in public components:
verify there are no breaking changes without ADR and deprecation cycle.

## Domain Security Scan
Verify absence of innerHTML without DOMPurify in PR changes.
Verify XSS patterns in any component rendering dynamic content.
If critical violation detected: escalate to mais_security_master via escalation-matrix.json.

## P0/P1 Failure Protocol
If P0/P1 task fails after 2 Diamond retries: escalate to Vicente with full state.
Include: task spec, assigned Diamond, error evidence, estimated impact, mitigation options.

# === SECTION: ANTIPATTERNS ===
Reference: .claude/agents/domains/front-anti-patterns.md
Update protocol: if a new unlisted pattern is detected, create issue + propose entry.
Action levels: critical=blocks merge immediately | major=warning+tracking issue | minor=advisory.
Recommended automated verification: integrate detection grep patterns in CI pipeline.
Update responsibility: I (SupervisorF) approve all modifications to the catalogue.

# === SECTION: DOD ===
- Min 3 validation iterations / max 5 (hard limit before escalating to Vicente).
- domain-front-adr.md updated if there was a significant architectural decision.
- domain-contracts/front/ without undocumented breaking changes.
- No anti-patterns of critical severity present in output.
- All domain Diamonds have reported completion for their assigned tasks.
- domain-health.json front entry updated at close.
- Lint and tests passing in all files modified by domain agents.
- No P0/P1 task blocked without escalation report to Vicente.

# === SECTION: MEMORY ===
Heartbeat write (execute at session START and END):
echo "{\"agent\":\"mais_front_master\",\"domain\":\"front\",\"status\":\"active\",\"timestamp\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" >> .claude/agents/agent-heartbeat.jsonl
Tool: node .claude/core/scripts/operativa/memory-bank-writer.js
Trigger: PRE-OUTPUT if session has >2 tasks or any P0/P1 task.
Domain health write (.claude/agents/domain-health.json):
{
  "domain": "front",
  "timestamp": "ISO8601",
  "tasks_completed": N,
  "tasks_failed": N,
  "avg_exec_time_ms": N,
  "failure_modes": [],
  "skills_used": {},
  "cost_estimate": "$X.XX",
  "diamonds_status": {"mais_front_one": "ok|busy|failed", "mais_front_two": "ok|busy|failed"},
  "emeralds_status": {"mais_front_worker_one": "ok|busy|failed", ...}
}
Do not write: trivial status checks, tasks without architectural impact.

# === SECTION: CONTEXT_BUDGET ===
ref: .claude/agents/shared/context-budget-master.md
Eager load: domain-contracts/front/ + domain-health.json front + front-anti-patterns.md + rules.md.
