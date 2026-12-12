# TEMPLATE: Dashboards Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) layout principal, (2) secciones/orden, (3) signature component.
PROHIBIDO: mismo template con solo colores distintos.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/html/ultra
VERTICAL    = dashboards
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Executive overview | Product analytics | Sales CRM | Marketing performance | Finance P&L | Operations/Logistics | Customer support | Security/Monitoring | HR/People | Project/Delivery
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Dashboards)

---

## TASK
Generar 10 templates m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (IA/UX): secciones + microcopy ES + fixtures + estados E/L/Err
   - **Bravo** (HTML): semántica + landmarks + forms accesibles + componentes
   - **Charlie** (CSS): :root tokens + layout + responsive + focus visible + dark-mode
   - **Delta** (QA): valida + corrige + revalida + log patches

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 25KB | JS <= 8KB por template |
| **A11y** | skip-link | :focus-visible | aria-current | prefers-reduced-motion | labels | aria-describedby | focus-trap(modals) | aria-live(toasts) |
| **Design System** | :root tokens --color/--text/--space/--radius/--shadow | .btn .card .input .badge .table .toast .modal (mismas clases TODOS) |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | pattern | objetivo | secciones | signature_component | brandbook | JS | budgets_css | budgets_js | estados_ELE

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] header + hero + 2–6 secciones + CTA + footer
- [ ] >=3 templates con estados E/L/Err bien diseñados
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia layout + secciones + signature component

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Template Series*
