.claude\\core\\templates\\html\\blog
TASK:
Poblar .claude\\core\\templates\\html\\blog con 10 templates de blog (m1..m10).

ORQUESTACIÓN:
Elige orquestador + todas sus skills + 4 Legion paralelos (IA/copy, HTML, CSS, QA).

CONSTRAINTS:
- m1..m5: seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (p.ej. search UI, toc sticky).
- Tipografía cuidada, legibilidad, ritmo vertical.
- Accesibilidad y responsive.

PATTERNS (10):
Article single, Article list, Category archive, Author page, Search results, Featured posts, Sidebar layout, Full-width, Magazine style, Minimal.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\blog\\mX\\index.html
...\\blog\\mX\\styles.css

ACCEPTANCE:
- Article single con TOC, pull-quote, code block styling.
- Listados con cards coherentes + paginación UI.
