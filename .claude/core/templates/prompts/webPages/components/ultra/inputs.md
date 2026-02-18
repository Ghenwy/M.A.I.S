# COMPONENT: Inputs Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) combinación de estados, (2) validación pattern, (3) signature interaction.
PROHIBIDO: mismo input con solo type/distinto.

---

## CONFIG
```
ROOT_PATH   = .claude/core/templates/components/ultra
VERTICAL    = inputs
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Text-input | Email-validation | Password-toggle | Search-autocomplete | Select-custom | Checkbox-group | Radio-group | Textarea-counter | Toggle-switch | File-preview
```

**EXTRA_ACCEPTANCE**: Ver `.claude/core/templates/prompts/_STANDARD.md` (vertical: Components)

---

## TASK
Generar 10 variantes de input component m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: `mais_master_orchestrator`
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/Forms): labels + microcopy ES + validacion + estados + placeholders
   - **Bravo** (HTML): <input>/<select>/<textarea> + <label> + aria completo
   - **Charlie** (CSS): estados + focus + error/success + responsive + sizing
   - **Delta** (QA): label-input pairing + aria + validation + keyboard + contrast

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 10KB | JS <= 4KB por variante |
| **A11y CRITICO** | <label> for="" SIEMPRE | id="" inputs | aria-describedby(errors) | aria-invalid(error) | required | placeholder APOYO NUNCA label | :focus-visible |
| **Design System** | :root tokens --input-{bg,border,radius,label,error,success,focus,shadow} | .input .label .error .success (mismas clases TODOS) |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | input-type | validacion | brandbook | JS | budgets_css | budgets_js | signature-interaction

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] <label> for="" + <input id=""> pairing SIEMPRE
- [ ] >=3 campos con validacion visual + aria
- [ ] EXTRA_ACCEPTANCE cumplido (ver _STANDARD.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia combinacion estados + validacion pattern + signature interaction

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework v10.0.0 | Ultra Components Series*
