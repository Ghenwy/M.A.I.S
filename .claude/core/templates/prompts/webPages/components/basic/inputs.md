---
id: comp-inputs-001
version: 2.0
output: .claude/core/templates/components/inputs/m1
---

# Input Components (10 variantes | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Text|Email|Password|Search|Select|Checkbox|Radio|Textarea|Switch|File
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/input.html + mX/input.css + _index.md
```

## TASK
Generar 10 variantes de input component standalone HTML/CSS/JS(min) cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX): estados + labels + placeholders + validacion visual
- B (HTML): input types + labels + fieldsets + aria
- C (CSS): estados + focus + error/success + responsive
- D (QA): a11y + keyboard + label pairing

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Native inputs | <label> for="" + id="" pairing | States: default/focus/error/success/disabled

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] <label> for="" + input id="" pairing
- [ ] States E/Foc/Err/Succ/D >=4
- [ ] Native inputs (no divs fake)
- [ ] Brandbook m1..m5 aplicado
