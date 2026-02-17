.claude\\core\\templates\\html\\community
TASK:
Poblar .claude\\core\\templates\\html\\community con 10 templates de comunidad (m1..m10).

ORQUESTACIÓN:
Selecciona orquestador + 4 Legion paralelos (info architecture, HTML, CSS, QA).

CONSTRAINTS:
- m1..m5: usar .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (tabs, drawer, notifications).
- Componentes: post list, composer, badges/roles, moderation actions, pagination.

PATTERNS (10):
Discussion forum, Q&A platform, Member directory, Activity feed, Topic categories, User profiles, Moderation panel, Notification center, Reputation system, Private messaging.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\community\\mX\\index.html
...\\community\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Q&A con accepted answer UI + voting.
- Moderation panel con tabla + bulk actions UI.
