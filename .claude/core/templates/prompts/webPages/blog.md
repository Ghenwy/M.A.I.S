---
id: tpl-blog-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: blog
tags: [html, css, responsive, typography, content, editorial]
output_path: .claude/core/templates/html/blog/m2
---

# TEMPLATE: Blog Pages

**Output:** `.claude/core/templates/html/blog/m2`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de blog (m1..m10) con foco en tipografia cuidada, legibilidad y ritmo vertical.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Content):** IA de contenido editorial + estructura de articulos + microcopy.
   - **Legion B (HTML):** HTML semantico + componentes de contenido (cards, sidebar, nav).
   - **Legion C (CSS):** Tipografia cuidada + ritmo vertical + responsive + dark-mode.
   - **Legion D (QA):** Legibilidad, accesibilidad, consistencia editorial, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Tipografia** | Cuidada, legibilidad, ritmo vertical consistente |
| **Accesibilidad** | Landmarks, labels, focus visible, contraste, teclado |
| **Copys** | Articulos realistas (ES), con estructura editorial completa |

---

## PATTERNS (10)

1. Article single (post detalle)
2. Article list (archivo)
3. Category archive
4. Author page
5. Search results
6. Featured posts
7. Sidebar layout
8. Full-width
9. Magazine style
10. Minimal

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
blog/
├── m1/index.html
├── m1/styles.css
├── m1/article.html (para single post)
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Article single con TOC, pull-quote, code block styling
- [ ] Listados con cards coherentes + paginacion UI
- [ ] Tipografia con jerarquia clara (h1..h6, body, quotes)
- [ ] Sidebar responsive (stack en mobile, lateral en desktop)
- [ ] Brandbook aplicado correctamente en m1..m5
