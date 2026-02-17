---
id: tpl-media-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: media
tags: [html, css, responsive, editorial, news, paywall, multimedia]
output_path: .claude/core/templates/html/media/m1
---

# TEMPLATE: Media Pages

**Output:** `.claude/core/templates/html/media/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de medios (m1..m10) con layouts densos pero legibles y jerarquia editorial.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (Editorial):** Contenido periodistico + jerarquia + trending.
   - **Legion B (HTML):** Componentes multimedia + article layout + paywall UI.
   - **Legion C (CSS):** Layout editorial denso + responsive + dark-mode.
   - **Legion D (QA):** Legibilidad, accesibilidad, consistencia, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (ticker, paywall, comments) |
| **Layouts** | Densos pero legibles; jerarquia editorial clara |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, focus visible, contraste en texto largo |
| **Copys** | Realistas (ES), titulares, entradas, articulos |

---

## PATTERNS (10)

1. Article detail
2. Multimedia embed
3. Trending/popular
4. Author page
5. Newsletter signup
6. Paywall
7. Comment section
8. Related content
9. Breaking news banner
10. Category hub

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
media/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Article detail con modulos: related, author box, inline media, tags
- [ ] Paywall UI claro con opciones (login/subscribe) sin bloquear render
- [ ] Breaking news banner con dismiss
- [ ] Comment section con threading UI
- [ ] Brandbook aplicado correctamente en m1..m5
