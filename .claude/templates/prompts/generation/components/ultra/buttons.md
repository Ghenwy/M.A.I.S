# COMPONENT: Buttons Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) layout interno o combinacion estados, (2) animation/transition signature, (3) visual style unico.
PROHIBIDO: mismo boton con solo colores/distintos.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/components/ultra
VERTICAL    = buttons
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Primary | Secondary | Ghost | Icon-only | Size-variants | Loading | Disabled | Destructive | Success | IconButton-group
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Components)

---

## TASK
Generar 10 variantes de button component m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/States): estados completos + microinteracciones + animations specs
   - **Bravo** (HTML): <button> native + aria completo + semantic attributes
   - **Charlie** (CSS): :root tokens + variant system + states + focus-visible + reduced-motion
   - **Delta** (QA): valida + corrige + revalida + log patches

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 8KB | JS <= 3KB por variante |
| **A11y** | :focus-visible | aria-label(icon-only) | aria-pressed(toggle) | aria-busy(loading) | keyboard(Enter/Space) |
| **Design System** | :root tokens --btn-{bg,text,border,radius,padding,shadow,transition} | .btn base + modificadores |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | estados | brandbook | JS | budgets_css | budgets_js | signature_animation

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] <button> native element (NO div/a fake)
- [ ] >=5 estados por variante (default/hover/active/focus/disabled/loading/error)
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia layout interno + animation signature + visual unico

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Components Series*
