.claude\\core\\templates\\html\\booking
TASK:
Poblar .claude\\core\\templates\\html\\booking con 10 templates de reservas (m1..m10).

ORQUESTACIÓN:
Orquestador + todas skills + 4 Legion paralelos.

CONSTRAINTS:
- m1..m5: seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (date picker UI simple, stepper).
- Claridad de precio, política, y confianza.

PATTERNS (10):
Calendar selector, Availability grid, Room/service picker, Guest information, Payment step, Confirmation, Cancellation policy, Booking management, Reviews post-stay, Loyalty program.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\booking\\mX\\index.html
...\\booking\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Flujo multi-step (al menos 2 templates) con stepper + resumen lateral.
- Cancellation policy legible (toc + highlights).
