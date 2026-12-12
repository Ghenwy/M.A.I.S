# COMPONENT: Navigation Ultra
**Output**: `.claude/templates/components/ultra/navigation/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) layout interno o combinacion estados, (2) animation/transition signature, (3) visual style unico.
PROHIBIDO: mismo componente con solo colores distintos.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/components/ultra
VERTICAL    = navigation
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Navbar-horizontal | Sidebar-vertical | Breadcrumb-trail | Tab-navigation | Mega-menu | Drawer-mobile | Bottom-bar | Pagination-nav | Step-navigation | Command-bar
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Components)

---

## TASK
Generar 10 variantes de Navigation component m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles segun necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/States): estados completos + microinteracciones + animations specs
   - **Bravo** (HTML): semantic elements + aria completo + semantic attributes
   - **Charlie** (CSS): :root tokens + variant system + states + focus-visible + reduced-motion
   - **Delta** (QA): valida + corrige + revalida + log patches

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 8KB | JS <= 3KB por variante |
| **A11y** | :focus-visible | aria-current | skip-link | role=navigation | keyboard nav | aria-expanded(submenus) |
| **Design System** | :root tokens --nav-* | base class + modificadores |

---

## OUTPUT
1. Arbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | estados | brandbook | JS | budgets_css | budgets_js | signature_animation

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] nav element with role=navigation + aria-label
- [ ] >=5 estados por variante (default/hover/active/focus/disabled + component-specific)
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia layout interno + animation signature + visual unico

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-navigation-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste arbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Components Series*
