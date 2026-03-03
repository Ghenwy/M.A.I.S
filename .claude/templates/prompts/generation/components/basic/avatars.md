---
id: comp-avatars-001
version: 2.0
output: .claude/templates/components/avatars/m1
---

# Avatars Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Image|Initials|Icon|Status-dot|Group-stack|Editable|Placeholder|Badge|Ring|Tooltip
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/avatars.html + mX/avatars.css + mX/avatars.js + _index.md
```

## TASK
Generar 10 variantes de Avatars component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): user image + fallback + status
- B (HTML): img + alt + aria-label
- C (CSS): circle crop + sizes + status dot + group
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | img con alt text | fallback initials | status aria-label
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] alt text descriptivo
- [ ] Fallback initials
- [ ] Status indicator
- [ ] Brandbook m1..m5
