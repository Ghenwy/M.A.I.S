---
id: tpl-ecommerce-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: ecommerce
tags: [html, css, responsive, cart, checkout, products, shopping]
output_path: .claude/core/templates/html/ecommerce/m1
---

# TEMPLATE: E-commerce Pages

**Output:** `.claude/core/templates/html/ecommerce/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de e-commerce (m1..m10) con componentes de tienda online completos.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX/Content):** Flujos de compra + microcopy + precios + stock.
   - **Legion B (HTML):** Componentes e-commerce (cards, cart, checkout) + formularios.
   - **Legion C (CSS):** Layout de producto + grid responsive + estados visuales.
   - **Legion D (QA):** UX de compra, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (tabs, stepper, filters) |
| **Componentes** | Cards, badges, price, stock, ratings, breadcrumb, pagination |
| **Estados** | Vacio/loading/error en al menos 2 templates |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, labels, focus visible, teclado |
| **Copys** | Realistas (ES), productos, precios, descripciones |

---

## PATTERNS (10)

1. Product page
2. Category listing
3. Shopping cart
4. Checkout
5. Account dashboard
6. Wishlist
7. Product comparison
8. Search results
9. Order confirmation
10. Reviews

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
ecommerce/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Checkout con stepper visual y validacion basica (front)
- [ ] Cart con qty controls + resumen de precio
- [ ] Search/category con filtros UI (aunque no sean 100% funcionales)
- [ ] Product page con galeria + descripciones + CTA
- [ ] Brandbook aplicado correctamente en m1..m5
