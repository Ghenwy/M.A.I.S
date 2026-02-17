---
id: tpl-landing-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: landing
tags: [html, css, responsive, mobile-first, lead-capture, conversion]
output_path: .claude/core/templates/html/landing/m2
---

# TEMPLATE: Landing Pages

**Output:** `.claude/core/templates/html/landing/m2`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de landing pages (m1..m10) listos para usar en producción.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Analizar agentes disponibles y elegir el de mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Content):** Define IA de informacion + secciones + microcopy realista por template.
   - **Legion B (HTML):** Construye HTML semantico + componentes reutilizables.
   - **Legion C (CSS):** Construye CSS responsive + layout system + dark-mode opcional.
   - **Legion D (QA):** Accesibilidad, performance, consistencia, y checklist de aceptacion.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, labels, focus visible, contraste razonable, teclado |
| **Performance** | Evitar librerias; assets externos solo si imprescindible y comentado |
| **Copys** | Realistas (ES), sin "Lorem ipsum" salvo micro-bloques inevitables |

---

## PATTERNS (10)

1. Lead capture
2. Product launch
3. Event registration
4. Webinar
5. Download lead magnet
6. Pricing
7. Coming soon
8. Thank you
9. Sales page
10. Squeeze page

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
landing/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Cada `index.html` abre standalone y se ve correcto sin build
- [ ] Cada template tiene header/hero, 2-6 secciones relevantes, y CTA claro
- [ ] Formularios con labels, states (error/success) al menos en 3 templates
- [ ] Consistencia de spacing, grid, y componentes (botones/cards)
- [ ] Brandbook aplicado correctamente en m1..m5 (colores, tipografia, tono)
