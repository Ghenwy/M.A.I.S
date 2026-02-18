---
id: tpl-media-001
version: 2.0
output: .claude/core/templates/html/media/m1
---

# Media Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Article detail|Multimedia embed|Trending|Author|Newsletter|Paywall|Comments|Related|Breaking news|Category hub
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates medios con layouts densos+legibles+jerarquia editorial cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Editorial): periodistico + jerarquia + trending
- B (HTML): multimedia + article layout + paywall UI
- C (CSS): layout denso + responsive + dark-mode
- D (QA): legibilidad + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Layouts densos legibles | Jerarquia editorial

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Article detail related+author+media+tags
- [ ] Paywall claro (login/subscribe) sin bloquear render
- [ ] Breaking banner dismiss
- [ ] Comments threading UI
- [ ] Brandbook m1..m5
