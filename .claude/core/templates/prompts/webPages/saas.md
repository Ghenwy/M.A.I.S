.claude\\core\\templates\\html\\saas
TASK:
Poblar .claude\\core\\templates\\html\\saas con 10 templates SaaS (m1..m10).

ORQUESTACIÓN:
Elige orquestador + 4 Legion paralelos (funnel UX, HTML, CSS, QA).

CONSTRAINTS:
- m1..m5: usar .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional.
- Incluye componentes SaaS: pricing toggles, feature tables, banners, status UI.

PATTERNS (10):
Pricing tiers, Feature comparison, Signup funnel, Trial activation, Onboarding wizard, Billing portal, Usage dashboard, Integration marketplace, API docs, Status page.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\saas\\mX\\index.html
...\\saas\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- API docs con sidebar + code blocks + endpoint cards.
- Status page con incidents timeline UI.
