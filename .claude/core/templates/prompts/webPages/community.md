---
id: tpl-community-001
version: 2.0
output: .claude/core/templates/html/community/m1
---

# Community Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Discussion forum|Q&A|Member directory|Activity feed|Topics|User profiles|Moderation|Notifications|Reputation|Messaging
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de comunidad con interaccion social+moderacion cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): arquitectura comunidad + microcopy + interacciones
- B (HTML): componentes sociales + moderacion UI
- C (CSS): feeds + badges + gamification + responsive
- D (QA): UX social + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Componentes sociales | Teclado feeds

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Q&A accepted answer+voting
- [ ] Moderation tabla+bulk actions
- [ ] User profile badges+actividad
- [ ] Feed lazy-load UI
- [ ] Brandbook m1..m5
