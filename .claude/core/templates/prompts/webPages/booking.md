---
id: tpl-booking-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: booking
tags: [html, css, responsive, forms, multi-step, calendar, payments]
output_path: .claude/core/templates/html/booking/m1
---

# TEMPLATE: Booking Pages

**Output:** `.claude/core/templates/html/booking/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de reservas (m1..m10) con foco en claridad de precio, politicas y confianza.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX/Content):** Flujos de reserva + microcopy + elementos de confianza.
   - **Legion B (HTML):** Formularios multi-step + componentes de booking + validacion UI.
   - **Legion C (CSS):** Layout de forms + stepper visual + responsive + estados.
   - **Legion D (QA):** UX de formularios, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (stepper, date picker UI) |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Claridad** | Precio visible, politicas claras, elementos de confianza |
| **Accesibilidad** | Labels en forms, focus visible, estados de error, teclado |
| **Copys** | Realistas (ES), precios, terminos, confirmaciones |

---

## PATTERNS (10)

1. Calendar selector
2. Availability grid
3. Room/service picker
4. Guest information form
5. Payment step
6. Confirmation page
7. Cancellation policy
8. Booking management
9. Reviews post-stay
10. Loyalty program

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
booking/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Flujo multi-step (al menos 2 templates) con stepper visual + resumen lateral
- [ ] Cancellation policy legible con TOC + highlights
- [ ] Formularios con labels + validacion UI + estados error/success
- [ ] Precio siempre visible durante el flujo de reserva
- [ ] Brandbook aplicado correctamente en m1..m5
