---
id: tpl-portfolio-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: portfolio
tags: [html, css, responsive, gallery, showcase, visual, case-study]
output_path: .claude/core/templates/html/portfolio/m1
---

# TEMPLATE: Portfolio Pages

**Output:** `.claude/core/templates/html/portfolio/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de portfolio (m1..m10) con enfoque visual-first pero accesible.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Visual/Content):** Curacion de proyectos + narrativa + metricas.
   - **Legion B (HTML):** Galerias + case studies + componentes visuales.
   - **Legion C (CSS):** Layout de grid/masonry + efectos + responsive + reduced-motion.
   - **Legion D (QA):** Accesibilidad visual, navegacion, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (filters, lightbox) |
| **Visual-first** | Pero accesible (alt, focus, reduced-motion) |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Alt text, focus visible, navegacion por teclado impecable |
| **Copys** | Realistas (ES), descripciones de proyectos, metricas |

---

## PATTERNS (10)

1. Grid gallery
2. Masonry
3. Slideshow
4. Case study detail
5. Project list
6. Filterable
7. Fullscreen
8. Split-screen
9. Video showcase (placeholder)
10. Interactive (micro-interaccion)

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
portfolio/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Case study con narrativa (problema -> proceso -> resultado) y metricas
- [ ] Al menos 2 layouts con navegacion por teclado impecable
- [ ] Galeria con alt text descriptivo en todas las imagenes
- [ ] Filtros de categorias con UI clara y accesible
- [ ] Brandbook aplicado correctamente en m1..m5
