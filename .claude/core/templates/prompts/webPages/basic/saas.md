---
id: tpl-saas-001
version: 2.0
output: .claude/core/templates/html/saas/m1
---

# SaaS Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Pricing tiers|Feature comparison|Signup funnel|Trial|Onboarding|Billing|Usage dashboard|Integrations|API docs|Status
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates SaaS con componentes especificos cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (Funnel UX): conversion + pricing + onboarding
- B (HTML): pricing tables + forms + docs layout
- C (CSS): dashboard + toggles + responsive + dark-mode
- D (QA): UX funnel + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Componentes SaaS | Tablas accesibles

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] API docs sidebar+code blocks+endpoint cards
- [ ] Status incidents timeline
- [ ] Pricing toggle mensual/anual+feature matrix
- [ ] Signup stepper visual
- [ ] Brandbook m1..m5
