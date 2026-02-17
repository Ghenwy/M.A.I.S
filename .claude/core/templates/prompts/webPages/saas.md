---
id: tpl-saas-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: saas
tags: [html, css, responsive, pricing, funnel, billing, api-docs, dashboard]
output_path: .claude/core/templates/html/saas/m1
---

# TEMPLATE: SaaS Pages

**Output:** `.claude/core/templates/html/saas/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de SaaS (m1..m10) con componentes especificos de software as a service.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Funnel UX):** Flujos de conversion + pricing + onboarding.
   - **Legion B (HTML):** Componentes SaaS + pricing tables + forms + docs layout.
   - **Legion C (CSS):** Layout de dashboard + toggles + responsive + dark-mode.
   - **Legion D (QA):** UX de funnel, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo |
| **Componentes** | Pricing toggles, feature tables, banners, status UI |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, focus visible, tablas accesibles |
| **Copys** | Realistas (ES), precios, features, terminos |

---

## PATTERNS (10)

1. Pricing tiers
2. Feature comparison
3. Signup funnel
4. Trial activation
5. Onboarding wizard
6. Billing portal
7. Usage dashboard
8. Integration marketplace
9. API docs
10. Status page

---

## OUTPUT FORMAT (Estricto)

```
1. Imprimir arbol de archivos.
2. Para cada archivo, emitir:
   --- FILE: <path> ---
   <contenido>
3. Crear _index.md con tabla (m1..m10) + objetivo + secciones + brandbook (si/no).
```

---

## FILES (Minimo)

```
saas/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] API docs con sidebar + code blocks + endpoint cards
- [ ] Status page con incidents timeline UI
- [ ] Pricing con toggle mensual/anual + feature matrix
- [ ] Signup funnel con stepper visual
- [ ] Brandbook aplicado correctamente en m1..m5
