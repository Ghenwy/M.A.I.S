# COMPONENT: Cards Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) layout de secciones, (2) combinacion de elementos, (3) signature element.
PROHIBIDO: misma carta con solo imagen/distinta.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/components/ultra
VERTICAL    = cards
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Basic | Image-hero | Horizontal-media | Compact-stat | Expandable | Clickable-link | Selectable-radio | Profile-card | Media-card | Action-card
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Components)

---

## TASK
Generar 10 variantes de card component m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/Content): contenido + jerarquia visual + CTAs + hierarchy
   - **Bravo** (HTML): <article> + <header>/<section>/<footer> + headings + semantic lists
   - **Charlie** (CSS): layout system + responsive + elevation + dark-mode + transitions
   - **Delta** (QA): valida + corrige + revalida + log patches

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 10KB | JS <= 3KB por variante |
| **A11y** | <article> semantic | headings(h2/h3) | tabindex=0(clickable) | keydown Enter | alt(text images) |
| **Design System** | :root tokens --card-{bg,border,radius,shadow,padding,space} | .card base + modificadores |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | elementos | brandbook | JS | budgets_css | budgets_js | signature_element

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] <article> semantic (NO div soup)
- [ ] heading + content + actions structure
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia layout de secciones + combinacion elementos + signature element

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Components Series*
