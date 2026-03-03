---
id: comp-notifications-001
version: 2.0
output: .claude/templates/components/notifications/m1
---

# Notifications Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Toast|Banner|Badge-counter|Dropdown-list|Push-style|Inline-alert|Snackbar|Floating|Grouped|Action-required
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/notifications.html + mX/notifications.css + mX/notifications.js + _index.md
```

## TASK
Generar 10 variantes de Notifications component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): alert + dismiss + stacking + actions
- B (HTML): role=alert + aria-live + close button
- C (CSS): toast position + animation + stacking + types
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | aria-live=polite | auto-dismiss | close button | role=alert
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] aria-live
- [ ] Auto-dismiss
- [ ] Close button
- [ ] Brandbook m1..m5
