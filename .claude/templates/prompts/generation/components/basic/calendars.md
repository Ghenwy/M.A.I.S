---
id: comp-calendars-001
version: 2.0
output: .claude/templates/components/calendars/m1
---

# Calendars Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Date-picker|Range-picker|Week-view|Month-view|Event-calendar|Booking|Availability|Mini-calendar|Year-view|Agenda
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/calendars.html + mX/calendars.css + mX/calendars.js + _index.md
```

## TASK
Generar 10 variantes de Calendars component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): date selection + navigation + locale
- B (HTML): table + aria-label + role=grid
- C (CSS): grid layout + selected state + today
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | role=grid | aria-selected | keyboard nav flechas | locale ES
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Keyboard navigation
- [ ] aria-selected date
- [ ] Today highlight
- [ ] Brandbook m1..m5
