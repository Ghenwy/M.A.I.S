---
id: comp-search-001
version: 2.0
output: .claude/templates/components/search/m1
---

# Search Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Basic-input|Autocomplete|Voice|Filtered|Faceted|Recent-history|Global|Inline|Advanced-form|Command-palette
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/search.html + mX/search.css + mX/search.js + _index.md
```

## TASK
Generar 10 variantes de Search component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): input + autocomplete + recent + results
- B (HTML): role=search + combobox + listbox
- C (CSS): input + dropdown + highlight match + loading
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | role=search | combobox pattern | aria-autocomplete | debounce
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] role=search
- [ ] Autocomplete list
- [ ] Clear button
- [ ] Brandbook m1..m5
