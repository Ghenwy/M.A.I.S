---
id: tpl-directory-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: directory
tags: [html, css, responsive, search, filters, comparison, listings]
output_path: .claude/core/templates/html/directory/m1
---

# TEMPLATE: Directory Pages

**Output:** `.claude/core/templates/html/directory/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de directorios y comparadores (m1..m10) con UX centrada en busqueda y filtrado.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX/Content):** Arquitectura de busqueda + filtros + estados vacio.
   - **Legion B (HTML):** Componentes de listing + filtros + tablas comparativas.
   - **Legion C (CSS):** Layout de grid + filtros responsive + estados visuales.
   - **Legion D (QA):** UX de busqueda, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (filters UI, range slider) |
| **Responsive** | Mobile-first hasta desktop ancho |
| **UX** | Centrada en busqueda/filtrado; estados empty/no-results |
| **Accesibilidad** | Landmarks, focus visible, navegacion por teclado en filtros |
| **Copys** | Realistas (ES), nombres de negocios, precios, reviews |

---

## PATTERNS (10)

1. Business listing
2. Comparison table
3. Filter-heavy search
4. Map integration (placeholder UI)
5. Review aggregator
6. Price comparison
7. Feature matrix
8. Location finder
9. Category browser
10. Sponsored listings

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
directory/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Un template con tabla comparativa densa pero legible (sticky col opcional)
- [ ] Un template "no results" bien disenado con acciones sugeridas
- [ ] Filtros con UI clara (checkboxes, range sliders, dropdowns)
- [ ] Listas con cards coherentes + paginacion UI
- [ ] Brandbook aplicado correctamente en m1..m5
