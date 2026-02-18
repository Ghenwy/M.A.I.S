---
id: tpl-blog-001
version: 2.0
output: .claude/core/templates/html/blog/m2
---

# Blog Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Article single|Article list|Category archive|Author|Search|Featured|Sidebar|Full-width|Magazine|Minimal
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates con tipografia cuidada y ritmo vertical cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Content): editorial + estructura articulos + microcopy
- B (HTML): semantica + cards + sidebar + nav
- C (CSS): tipografia + ritmo vertical + responsive + dark-mode
- D (QA): legibilidad + consistencia editorial

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Tipografia cuidada | A11y basico

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Article single TOC+pull-quote+code blocks
- [ ] Listados cards+paginacion UI
- [ ] Tipografia jerarquia clara (h1..h6)
- [ ] Sidebar responsive
- [ ] Brandbook m1..m5
