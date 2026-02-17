.claude\\core\\templates\\html\\webapp
TASK:
Poblar .claude\\core\\templates\\html\\webapp con 10 templates UI de aplicación web (m1..m10).

ORQUESTACIÓN:
Elige orquestador + 4 Legion paralelos (UX flows, HTML, CSS system, QA).

CONSTRAINTS:
- m1..m5: usar .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (tabs, modal, toast).
- Component library ligera: buttons, inputs, dropdown, table, toast, modal.
- Estados: empty/loading/error en 3 templates.

PATTERNS (10):
Dashboard, Login, Signup, User profile, Settings, Notifications, Data table, Form wizard, Modal dialogs, Empty states.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\webapp\\mX\\index.html
...\\webapp\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Data table con sorting UI y sticky header (UI aunque fake).
- Wizard con stepper + validación básica front.
