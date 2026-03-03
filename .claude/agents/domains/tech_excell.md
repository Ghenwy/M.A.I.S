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

---
*MAIS+ Framework v2.1 | Domain Pack: Technical Excellence*
