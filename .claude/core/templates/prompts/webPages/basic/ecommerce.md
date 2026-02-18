---
id: tpl-ecommerce-001
version: 2.0
output: .claude/core/templates/html/ecommerce/m1
---

# E-commerce Pages (10 templates | m1..m5 brandbook estricto)

## CONFIG
```
PATTERNS = Product page|Category|Cart|Checkout|Account|Wishlist|Comparison|Search|Confirmation|Reviews
BRANDBOOK = .claude/core/brandBook/MAIS-brandbook.md
FILES = mX/index.html + mX/styles.css + _index.md
```

## TASK
Generar 10 templates tienda online con componentes completos cubriendo PATTERNS.

## EXECUTE
4 Legion EN PARALELO:
- A (UX/Content): flujos compra + microcopy + precios+stock
- B (HTML): cards+cart+checkout + forms
- C (CSS): producto + grid responsive + estados
- D (QA): UX compra + a11y

## CONSTRAINTS
m1..m5: brandbook estricto | m6..m10: premium libre
NO frameworks | Cards/badges/price/ratings | Estados E/L/Err >=2

## OUTPUT
Arbol + --- FILE: path --- contenido + _index.md tabla

## DONE
- [ ] Checkout stepper+validacion front
- [ ] Cart qty controls+resumen
- [ ] Search/category filtros UI (fake OK)
- [ ] Product galeria+descripciones+CTA
- [ ] Brandbook m1..m5
