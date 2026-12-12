# COMPONENT: Forms Ultra
**Output**: `{ROOT_PATH}/{VERTICAL}/m1..m10` | **Standalone**: Yes | **Build**: No

---

## ANTI-TRIVIALITY RULE (HARD)
Cada mX DEBE cambiar: (1) layout de campos, (2) tipos de inputs, (3) signature interaction.
PROHIBIDO: mismo form con solo campos/distintos.

---

## CONFIG
```
ROOT_PATH   = .claude/templates/components/ultra
VERTICAL    = forms
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Login | Signup | Search-bar | Contact | Newsletter-subscribe | Checkout-shipping | Profile-edit | Multi-step-wizard | Inline-comment | File-upload-dropzone
```

**EXTRA_ACCEPTANCE**: Ver `.claude/templates/prompts/_standard.md` (vertical: Components)

---

## TASK
Generar 10 variantes de form component m1..m10 standalone HTML/CSS/JS(min) cubriendo PATTERNS.

---

## ORCHESTRATION
1. Orquestador: la conversacion principal (despacha a `mais_frontend`, `mais_styles` y `mais_qa`)
2. Skills: aplicar disponibles según necesidad
3. Execute 4 Legion EN PARALELO:
   - **Alpha** (UX/Forms): campos + labels + microcopy ES + validacion + estados error/success
   - **Bravo** (HTML): <form> + <fieldset> + <label>+<input> + aria completo
   - **Charlie** (CSS): estados + error/success visuals + focus + responsive + spacing
   - **Delta** (QA): label-input pairing + aria + keyboard + contrast + validation

---

## CONSTRAINTS

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1..m5 estricto | m6..m10 premium libre coherente |
| **Tech** | HTML+CSS+JS(min) | NO frameworks | 0 deps externas |
| **Budgets** | CSS <= 12KB | JS <= 5KB por variante |
| **A11y CRITICO** | <label> for="" SIEMPRE | id="" inputs | aria-describedby(errors) | aria-invalid(error) | required | placeholder apoyo NUNCA label | :focus-visible |
| **Design System** | :root tokens --form-{input-bg,border,radius,label,error,success,focus} | .form .input .label .error .success (mismas clases TODOS) |

---

## OUTPUT
1. Árbol de archivos
2. `--- FILE: path ---` + contenido completo
3. `_index.md` tabla: m# | variante | campos | validacion | brandbook | JS | budgets_css | budgets_js | signature_interaction

---

## DEFINITION OF DONE (CRITICAL)

- [ ] Standalone (sin build)
- [ ] <form> + <fieldset> + <label for=""> + <input id=""> pairing
- [ ] >=3 campos con validacion visual + aria
- [ ] EXTRA_ACCEPTANCE cumplido (ver _standard.md)
- [ ] **ANTI-TRIVIALITY**: cada mX cambia layout de campos + tipos inputs + signature interaction

---

## QA PATCH MODE
- Si falla: repara + revalida + LOG a `.claude/Framework/temp/logs/qa-patches-{VERTICAL}-{YYYY-MM-DD}.jsonl`
- Si ya imprimiste árbol: reimprimir SOLO archivos afectados + _index.md

---

*MAIS+ Framework | Ultra Components Series*
