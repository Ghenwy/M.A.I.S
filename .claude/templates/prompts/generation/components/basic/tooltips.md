---
id: comp-tooltips-001
version: 2.0
output: .claude/templates/components/tooltips/m1
---

# Tooltips Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Simple-text|Rich-content|Interactive|Guided-tour|Error-hint|Keyboard-shortcut|Delay|Arrow|Theme|Truncation
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/tooltips.html + mX/tooltips.css + mX/tooltips.js + _index.md
```

## TASK
Generar 10 variantes de Tooltips component standalone HTML/CSS/JS cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): hover/focus reveal + positioning + delay
- B (HTML): role=tooltip + aria-describedby + id
- C (CSS): positioning + arrow + animation + z-index
- D (QA): a11y + keyboard + screen reader

## CONSTRAINTS
m1..m5: brandbook estricto | role=tooltip | aria-describedby | ESC dismiss | no hover-only
NO frameworks

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] role=tooltip
- [ ] ESC dismiss
- [ ] Focus trigger
- [ ] Brandbook m1..m5
