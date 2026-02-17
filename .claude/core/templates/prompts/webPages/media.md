.claude\\core\\templates\\html\\media
TASK:
Poblar .claude\\core\\templates\\html\\media con 10 templates de medios (m1..m10).

ORQUESTACIÓN:
Selecciona orquestador + usa todas skills + 4 Legion paralelos.

CONSTRAINTS:
- m1..m5: usar .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (ticker, paywall UI, comments expand).
- Layouts densos pero legibles; jerarquía editorial.

PATTERNS (10):
Article detail, Multimedia embed, Trending/popular, Author page, Newsletter signup, Paywall, Comment section, Related content, Breaking news banner, Category hub.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\media\\mX\\index.html
...\\media\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Article detail con módulos: related, author box, inline media, tags.
- Paywall UI claro con opciones (login/subscribe) sin bloquear el render.
