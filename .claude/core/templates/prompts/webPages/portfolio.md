.claude\\core\\templates\\html\\portfolio
TASK:
Poblar .claude\\core\\templates\\html\\portfolio con 10 templates de portfolio (m1..m10).

ORQUESTACIÓN:
Orquestador óptimo + todas sus skills + 4 Legion paralelos.

CONSTRAINTS:
- m1..m5: seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (filters, lightbox simple).
- Visual-first, pero accesible (alt, focus, reduced-motion).

PATTERNS (10):
Grid gallery, Masonry, Slideshow, Case study detail, Project list, Filterable, Fullscreen, Split-screen, Video showcase (placeholder), Interactive (micro-interacción).

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\portfolio\\mX\\index.html
...\\portfolio\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Case study con narrativa (problema→proceso→resultado) y métricas.
- Al menos 2 layouts con navegación por teclado impecable.
