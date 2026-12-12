# COMPONENT: Modals Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) tamaño/posicionamiento, (2) animación entrada/salida, (3) signature pattern.
PROHIBIDO: mismo modal con solo contenido/distinto.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/components/ultra
VERTICAL    = modals
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Alert-dialog | Confirm-action | Form-modal | Image-lightbox | Video-player | Info-tooltip | Warning-banner | Success-feedback | Fullscreen-overlay | Drawer-sidebar
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Components)

---

## TASK
Generar 10 variantes de modal component m1..m10 standalone HTML/CSS/JS cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/Overlay): backdrop + positioning + close patterns + animations specs
   - **Bravo** (HTML): <dialog> + aria + focus management + role complete
   - **Charlie** (CSS): overlay + centering + transitions + z-index + mobile variants
   - **Delta** (QA): focus trap + Esc + aria + keyboard + mobile + outside click

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 12KB | JS <= 5KB por variante |
| **A11y** | <dialog> o role="dialog" | aria-modal | aria-labelledby | focus trap (Tab) | Esc close | initial focus | outside click closes |
| **Design System** | :root tokens --modal-{bg,border,radius,shadow,overlay,z-index} | .modal .overlay (mismas clases TODOS) |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | size | animation | brandbook | JS | budgets_css | budgets_js | signature-pattern

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] <dialog> o role="dialog" + aria-modal completo
- [ ] Focus trap funcional (Tab cycle)
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia tamaño/posicionamiento + animacion + signature pattern

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Components Series*
