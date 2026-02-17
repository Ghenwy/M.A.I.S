---
id: tpl-community-001
version: 2.0
created: 2026-02-16
updated: 2026-02-17
category: webPages
subcategory: community
tags: [html, css, responsive, social, forums, profiles, gamification]
output_path: .claude/core/templates/html/community/m1
---

# TEMPLATE: Community Pages

**Output:** `.claude/core/templates/html/community/m1`
**Patterns:** 10 templates (m1..m10)
**Brandbook:** m1..m5 obligatorio | m6..m10 libre premium

---

## TASK

Poblar el directorio de salida con 10 templates HTML/CSS de comunidad (m1..m10) con componentes de interaccion social, moderacion y engagement.

---

## ORQUESTACION (Obligatorio)

1. **Seleccionar orquestador:** Elegir agente con mejor capacidad de orquestacion.
2. **Usar TODAS las skills** del orquestador seleccionado.
3. **Lanzar 4 agentes Legion EN PARALELO:**
   - **Legion A (UX/Content):** Arquitectura de comunidad + microcopy + flujos de interaccion.
   - **Legion B (HTML):** Componentes sociales (posts, comentarios, perfiles) + moderacion UI.
   - **Legion C (CSS):** Layout de feeds + badges + gamification visual + responsive.
   - **Legion D (QA):** UX social, accesibilidad, consistencia de componentes, checklist.

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Templates** | 10 distintos (no variaciones triviales). Nombres: m1..m10 |
| **Brandbook** | m1..m5 DEBEN seguir `.claude/core/brandBook/MAIS-brandbook.md` |
| **Frameworks** | Prohibidos (no React/Vue). Permitido: HTML + CSS + JS minimo (tabs, drawer, notifications) |
| **Componentes** | Post list, composer, badges/roles, moderation actions, pagination |
| **Responsive** | Mobile-first hasta desktop ancho |
| **Accesibilidad** | Landmarks, focus visible, navegacion por teclado en feeds |
| **Copys** | Realistas (ES), nombres de usuarios, posts, comentarios |

---

## PATTERNS (10)

1. Discussion forum
2. Q&A platform
3. Member directory
4. Activity feed
5. Topic categories
6. User profiles
7. Moderation panel
8. Notification center
9. Reputation system
10. Private messaging (UI)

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
community/
├── m1/index.html
├── m1/styles.css
├── m2/index.html
├── m2/styles.css
├── ... (m3..m10)
└── _index.md
```

---

## ACCEPTANCE CRITERIA (QA)

- [ ] Q&A con accepted answer UI + voting system visual
- [ ] Moderation panel con tabla + bulk actions UI
- [ ] User profile con badges + actividad reciente
- [ ] Activity feed con lazy-load UI (ver mas)
- [ ] Brandbook aplicado correctamente en m1..m5
