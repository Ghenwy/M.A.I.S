---
id: tpl-gaming-001
version: 2.0
output: .claude/templates/html/gaming/m1
---

# Gaming Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Game Catalog|Player Profile|Leaderboard|In-Game Store|Community Forum|Tournament Bracket|Achievement Showcase|News Feed|Streaming Hub|Clan Manager
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de Gaming con engagement + gamificacion visual cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): Gaming UX + microcopy ES + fixtures + estados E/L/Err
- B (HTML): semantica + landmarks + forms accesibles + componentes
- C (CSS): layout responsive + dark-mode + tokens + focus visible
- D (QA): a11y + consistencia + validacion

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Engagement-driven UI patterns

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Game catalog rating+tags
- [ ] Leaderboard sorted
- [ ] Player profile stats
- [ ] Store cart UI
- [ ] Brandbook m1..m5
