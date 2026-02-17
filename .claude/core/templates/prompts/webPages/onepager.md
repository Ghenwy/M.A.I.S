---
id: tpl-onepager-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: onepager
tags: [html, css, responsive, storytelling, parallax, anchors, microsite]
output_path: .claude/core/templates/html/onepager/m1
---

# TEMPLATE: One-pager Pages

**Output:** `.claude/core/templates/html/onepager/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de one-pagers y microsites (m1..m10) con storytelling claro, CTA y navegacion ancla.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Storytelling):** Narrativa + secciones + CTAs + microcopy.
   - **Legion B (HTML):** Layout de secciones + navegacion anchor + formularios.
   - **Legion C (CSS):** Efectos visuales + parallax + responsive + reduced-motion.
   - **Legion D (QA):** UX de navegacion, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (scrollspy, smooth anchors) |
| **Storytelling** | Claro, con CTA y navegacion ancla |
| **Parallax** | Suave + respeta prefers-reduced-motion |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, focus visible, navegacion por teclado |
| **Copys** | Realistas (ES), narrativa de marca, CTAs |

---

## PATTERNS (10)

1. Personal brand
2. Event promo
3. Product spotlight
4. Campaign specific
5. Seasonal offer
6. Mobile-first
7. Parallax storytelling
8. Video-centric (placeholder)
9. Minimal data capture
10. Brand manifesto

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
onepager/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Al menos 3 templates con navegacion por anchors + seccion activa (CSS/JS)
- [ ] Parallax respeta prefers-reduced-motion
- [ ] CTA claro y visible en cada seccion principal
- [ ] Storytelling con flujo logico (problema/solucion/beneficio)
- [ ] Brandbook aplicado correctamente en m1..m5
