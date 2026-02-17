.claude\\core\\templates\\html\\corporate
TASK:
Poblar .claude\\core\\templates\\html\\corporate con 10 templates corporativos (m1..m10).

ORQUESTACIÓN:
Selecciona agente orquestador óptimo + usa todas sus skills + 4 Legion paralelos (UX/copy, HTML, CSS, QA).

CONSTRAINTS:
- m1..m5: usar .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: más libres, pero premium.
- Sin frameworks; JS mínimo opcional.
- SEO básico: title/description, headings correctos, OG tags en 3 templates.
- Accesibilidad y responsive.

PATTERNS (10):
Homepage, About us, Services, Team, Contact, Careers, Case studies, Testimonials, FAQ, Privacy policy.

OUTPUT:
Árbol + archivos con --- FILE: --- + _index.md.

FILES mínimo:
...\\corporate\\mX\\index.html
...\\corporate\\mX\\styles.css

ACCEPTANCE:
- Contact incluye formulario con labels + estados.
- Careers incluye lista de posiciones + detalle modal/anchor.
- Privacy policy con layout legible (toc + secciones).
