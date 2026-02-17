---
id: tpl-corporate-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: corporate
tags: [html, css, responsive, seo, business, professional, forms]
output_path: .claude/core/templates/html/corporate/m1
---

# TEMPLATE: Corporate Pages

**Output:** `.claude/core/templates/html/corporate/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS corporativos (m1..m10) con foco en SEO basico, profesionalidad y confianza.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX/Content):** Contenido corporativo + microcopy + SEO meta tags.
   - **Legion B (HTML):** HTML semantico + componentes corporativos + formularios.
   - **Legion C (CSS):** Layout profesional + responsive + dark-mode opcional.
   - **Legion D (QA):** SEO, accesibilidad, consistencia de marca, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo |
| **Responsive** | Mobile-first hasta desktop ancho |
| **SEO** | title/description, headings correctos, OG tags en 3 templates |
| **Accesibilidad** | Landmarks, labels, focus visible, contraste, teclado |
| **Copys** | Realistas (ES), tono profesional corporativo |

---

## PATTERNS (10)

1. Homepage
2. About us
3. Services
4. Team
5. Contact
6. Careers
7. Case studies
8. Testimonials
9. FAQ
10. Privacy policy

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
corporate/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Contact incluye formulario con labels + estados error/success
- [ ] Careers incluye lista de posiciones + detalle modal/anchor
- [ ] Privacy policy con layout legible (TOC + secciones)
- [ ] SEO: title, meta description, OG tags en al menos 3 templates
- [ ] Brandbook aplicado correctamente en m1..m5
