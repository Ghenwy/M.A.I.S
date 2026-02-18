---
id: tpl-booking-001
version: 2.0
output: .claude/core/templates/html/booking/m2
---

# Booking Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Calendar selector|Availability grid|Room/service|Guest info|Payment|Confirmation|Cancellation|Management|Reviews|Loyalty
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates de reservas con claridad precio+politicas+confianza cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): flujos reserva + microcopy + confianza
- B (HTML): multi-step forms + booking components + validacion
- C (CSS): forms + stepper + responsive + estados
- D (QA): UX forms + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Precio visible | Politicas claras | Labels en forms

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] >=2 multi-step stepper+resumen lateral
- [ ] Cancellation TOC+highlights
- [ ] Forms labels+validacion+states
- [ ] Precio visible durante flujo
- [ ] Brandbook m1..m5
