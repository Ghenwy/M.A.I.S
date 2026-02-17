---
id: tpl-webapp-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: webapp
tags: [html, css, responsive, dashboard, forms, tables, ui-components]
output_path: .claude/core/templates/html/webapp/m1
---

# TEMPLATE: Web App Pages

**Output:** `.claude/core/templates/html/webapp/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de UI de aplicacion web (m1..m10) con componente library ligera.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX Flows):** Flujos de app + estados + interacciones.
   - **Legion B (HTML):** Componentes UI + forms + tables + modales.
   - **Legion C (CSS System):** Design tokens + componentes + responsive + estados.
   - **Legion D (QA):** UX de forms, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (tabs, modal, toast) |
| **Componentes** | Buttons, inputs, dropdown, table, toast, modal |
| **Estados** | Empty/loading/error en al menos 3 templates |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Focus visible, estados de form, navegacion por teclado |
| **Copys** | Realistas (ES), labels, mensajes, placeholders |

---

## PATTERNS (10)

1. Dashboard
2. Login
3. Signup
4. User profile
5. Settings
6. Notifications
7. Data table
8. Form wizard
9. Modal dialogs
10. Empty states

---

## OUTPUT FORMAT (Estricto)

```
1. Imprimir arbol de archivos.
2. Para cada archivo, emitir:
   --- FILE: <path> ---
   <contenido>
3. Crear _index.md con tabla (m1..m10) + objetivo + componentes + brandbook (si/no).
```

---

## FILES (Minimo)

```
webapp/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Data table con sorting UI y sticky header (UI aunque fake)
- [ ] Wizard con stepper + validacion basica front
- [ ] Formularios con labels + estados error/success + validacion
- [ ] Modales con backdrop + close button + navegacion teclado (Escape)
- [ ] Brandbook aplicado correctamente en m1..m5
