.claude\\core\\templates\\html\\ecommerce
TASK:
Poblar .claude\\core\\templates\\html\\ecommerce con 10 templates HTML/CSS (m1..m10) de e-commerce.

ORQUESTACIÓN:
- Elige el mejor agente orquestador disponible (analiza agentes).
- Usa todas sus skills.
- 4 Legion en paralelo (IA/UX, HTML, CSS, QA).

CONSTRAINTS:
- m1..m5: deben seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: más libres, pero coherentes y de alta calidad.
- Sin frameworks; JS mínimo solo si aporta (p.ej. tabs, stepper, filters fake).
- Componentes: cards, badges, price, stock, ratings, breadcrumb, pagination (según template).
- Estados: vacío/loading/error al menos en 2 templates.
- Accesibilidad y responsive obligatorio.

PATTERNS (10):
Product page, Category listing, Shopping cart, Checkout, Account dashboard, Wishlist, Product comparison, Search results, Order confirmation, Reviews.

OUTPUT (estricto):
- Árbol de archivos.
- Luego bloques --- FILE: path --- con contenido.
- Incluye _index.md (tabla m1..m10: objetivo, componentes, brandbook sí/no).

FILES mínimo por template:
...\\ecommerce\\mX\\index.html
...\\ecommerce\\mX\\styles.css
Opcional: app.js, README.md (≤20 líneas).

ACCEPTANCE:
- Checkout (m4 o similar) con stepper visual y validación básica (front).
- Cart con qty controls + summary.
- Search/category con filtros UI (aunque no sean funcionales al 100%).
