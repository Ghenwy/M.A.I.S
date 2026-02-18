# COMPONENT: Toasts Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) posicionamiento, (2) animación entrada/salida, (3) signature element.
PROHIBIDO: mismo toast con solo color/distinto.

---

## CONFIG
```
ROOT_PATH   = .claude/core/templates/components/ultra
VERTICAL    = toasts
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Success | Error | Warning | Info | Loading | Dismissible-click | Dismissible-time | Stack-top-right | Stack-bottom-center | Stack-top-left
```

**EXTRA_ACCEPTANCE**: Ver `.claude/core/templates/prompts/_STANDARD.md` (vertical: Components)

---

## TASK
Generar 10 variantes de toast component m1..m10 standalone HTML/CSS/JS cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: `mais_master_orchestrator`
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/Notification): iconography + timing + stacking + actions + positions
   - **Bravo** (HTML): role="alert" + aria-live + aria-describedby + button
   - **Charlie** (CSS): positions + stacking + animations + enter/exit + mobile
   - **Delta** (QA): aria + screen reader + timing + contrast + reduced-motion

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 8KB | JS <= 4KB por variante |
| **A11y** | role="alert" | aria-live (polite/assertive) | aria-describedby | dismissible | auto-dismiss optional |
| **Design System** | :root tokens --toast-{bg,border,radius,shadow,text,icon} | .toast (mismas clases TODOS) |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | position | dismiss | brandbook | JS | budgets_css | budgets_js | signature-element

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] role="alert" + aria-live + aria-describedby completo
- [ ] Auto-dismiss (5s default) + close button
- [ ] EXTRA_ACCEPTANCE cumplido (ver _STANDARD.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia posicionamiento + animacion + signature element

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework v10.0.0 | Ultra Components Series*
