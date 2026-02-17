.claude\\core\\templates\\html\\onepager
TASK:
Poblar .claude\\core\\templates\\html\\onepager con 10 one-pagers/microsites (m1..m10).

ORQUESTACIÓN:
Orquestador + todas las skills + 4 Legion paralelos.

CONSTRAINTS:
- m1..m5: seguir .claude\\core\\brandBook\\MAIS-brandbook.md.
- m6..m10: libres premium.
- Sin frameworks; JS mínimo opcional (scrollspy, smooth anchors, video placeholder).
- Storytelling claro, CTA, y navegación ancla.

PATTERNS (10):
Personal brand, Event promo, Product spotlight, Campaign specific, Seasonal offer, Mobile-first, Parallax storytelling (suave + reduced-motion), Video-centric (placeholder), Minimal data capture, Brand manifesto.

OUTPUT:
Árbol + --- FILE --- + _index.md.

FILES mínimo:
...\\onepager\\mX\\index.html
...\\onepager\\mX\\styles.css
Opcional: app.js

ACCEPTANCE:
- Al menos 3 con navegación por anchors + sección activa (CSS/JS).
- Parallax respetando prefers-reduced-motion.
