# Domain Pack: Technical Excellence — MAIS+ v2.1

## CleanCode Gates (fuente: .claude/core/cleanCode/general.yaml)
- CCN (Cyclomatic Complexity): <=15 por funcion (AP-TECH-001 critical si >15)
- Function size: <=125 LOC (non-blank lines)
- Module size: <=650 LOC (non-blank lines) (AP-TECH-002 major si >650)
- Nesting depth: <=5 niveles
- FAIL si cualquier gate incumplido

## Code Principles
- Pure functions donde sea posible: mismo input -> mismo output, sin side effects ocultos
- Composition over inheritance: interfaces pequenas, delegation explicita
- Immutability por defecto: nuevas instancias, readonly/final, no shared mutable state
- Single responsibility: 1 funcion = 1 responsabilidad
- Fail fast: validar config at startup, errores claros y tempranos

## ADR Writing Format (AP-TECH-003)
Toda decision arquitectural significativa requiere ADR:
```
# ADR-NNN: {Titulo}
Date: YYYY-MM-DD
Status: proposed | accepted | deprecated | superseded
Context: {por que se necesita esta decision}
Decision: {que se decidio hacer}
Consequences: {pros, contras, trade-offs}
Alternatives Considered: {opciones descartadas y por que}
```
Ubicacion: .claude/Framework/docs/ o docs/adr/

## TypeScript Strict Mode
- strict: true SIEMPRE. No override de tsconfig para deshabilitar strict
- any_usage_ratio: <=15% por modulo (AP-TECH-004 major si >15%)
- Preferir unknown sobre any cuando sea posible
- No @ts-ignore sin comentario justificando por que encima

## Performance Profiling
- Node.js: clinic.js, --prof flag, chrome://inspect
- Python: cProfile, py-spy, memory_profiler
- No proponer stack o optimizacion sin benchmark previo (AP-TECH-005 major)
- Baseline antes de optimizar: medir primero, optimizar despues

## Technical Debt Tracking
- Technical debt: registrar como issue con labels: tech-debt, priority, effort
- No acumular debt implicito: si se deja tech debt, crear issue y mencionarlo en PR
- Refactor: siempre en rama separada, tests en verde antes y despues

## Code Review Checklist (Diamond/Master aplican)
- [ ] CCN <=15 verificado para funciones nuevas o modificadas
- [ ] Nesting depth <=5 verificado
- [ ] Sin any implicito nuevo en TypeScript
- [ ] Sin decision arquitectural sin ADR
- [ ] Performance: sin O(n^2) nuevos en paths criticos sin justificacion
- [ ] Dead code eliminado: no codigo comentado en commits

## CCN Measurement Commands
- Node.js: npx complexity-report --format json src/
- Python: radon cc -s -a src/
- Generic: lizard --CCN 15 --length 125 src/
- Quick check: grep -c "if\|else\|for\|while\|case\|catch\|&&\|||" <file>
- Threshold: <=10 ideal, <=15 acceptable, >15 blocks merge (AP-TECH-001)

## Refactor Priority Scoring
- Formula: (CCN_delta * 0.3) + (test_coverage * 0.3) + (change_frequency * 0.2) + (bug_density * 0.2)
- CCN_delta: current CCN - target (15). Higher delta = higher priority
- test_coverage: inverse (low coverage = high priority for safety net first)
- change_frequency: git log --oneline <file> | wc -l (hot files = higher priority)
- bug_density: issues linked to file in last 3 months
- Score >7: immediate P1 refactor. Score 4-7: P2 next sprint. Score <4: backlog

## Dead Code Detection
- TypeScript: ts-prune --project tsconfig.json (unused exports)
- JavaScript: npx unimported (unused files and dependencies)
- CSS: purgecss --content src/**/*.{ts,tsx,svelte} --css src/**/*.css
- Verification: always run tests after dead code removal to confirm no breakage
- Commented-out code: PROHIBITED in commits. Git history is the archive

## Sprint Debt Budget
- Max 20% of sprint capacity allocated to tech debt resolution
- Debt >6 sprints old without action: escalate to mais_cto
- Debt tracking: GitHub issues with label tech-debt + estimated effort
- Debt review: quarterly prioritization session with domain Masters
- No new debt without issue creation (implicit debt prohibited)

## Performance Regression SLA
- P95 latency increase >10%: P1 investigation, remediation <48h
- Memory usage increase >20%: P2 investigation, profiling required
- Bundle size increase >5% without justification: blocks merge
- Baseline: always measure BEFORE optimization. No blind refactoring
- Benchmark on production-like data volume, not toy datasets

## Refactoring ROI Gate
- Required before approving any refactor >2h estimated effort:
  1. CCN/LOC baseline of affected modules (measured, not estimated)
  2. Test coverage >=40% on affected code (safety net exists)
  3. Business justification (bug rate, velocity impact, or onboarding friction)
  4. Expected improvement (quantified: CCN from X to Y, LOC from X to Y)
- No speculative refactors: concrete evidence of pain required

---
*MAIS+ Framework v2.1 | Domain Pack: Technical Excellence*
