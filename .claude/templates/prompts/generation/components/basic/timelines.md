---
id: comp-timelines-001
version: 2.0
output: .claude/templates/components/timelines/m1
---

# Timelines Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Vertical|Horizontal|Alternating|Grouped|Expandable|Interactive|Activity-feed|Changelog|Roadmap|Status-tracker
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/timelines.html + mX/timelines.css + mX/timelines.js + _index.md
```

## TASK
Generar 10 variantes de Timelines component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): chronological events + dates + status
- B (HTML): ol/ul + time element + aria-label
- C (CSS): vertical line + nodes + cards + responsive
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | time element | semantica lista ordenada | responsive collapse
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] time element
- [ ] Ordered list semantica
- [ ] Status icons
- [ ] Brandbook m1..m5
