.claude\\core\\templates\\html\\directory
TASK:
Poblar .claude\\core\\templates\\html\\directory con 10 templates de directorios/comparadores (m1..m10).

ORQUESTACIÓN:
Orquestador óptimo + todas skills + 4 Legion paralelos.

CONSTRAINTS:
- m1..m5: seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (filters UI, range slider fake).
- UX centrada en búsqueda/filtrado; estados empty/no-results.

PATTERNS (10):
Business listing, Comparison table, Filter-heavy search, Map integration (placeholder UI), Review aggregator, Price comparison, Feature matrix, Location finder, Category browser, Sponsored listings.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\directory\\mX\\index.html
...\\directory\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Un template con tabla comparativa densa pero legible (sticky col opcional).
- Un template “no results” bien diseñado.
