.claude\\core\\templates\\html\\landing
TASK:
Poblar .claude\\core\\templates\\html\\landing con 10 templates HTML/CSS de landing pages (m1..m10) listos para usar.

ORQUESTACIÓN (obligatorio):
1) Analiza los agentes disponibles y elige el agente con mejor capacidad de orquestación para este task.
2) Usa TODAS las skills disponibles del orquestador.
3) Lanza mínimo 4 agentes Legion EN PARALELO y simultáneos:
- Legion A: define IA de información + secciones + microcopy realista por template.
- Legion B: construye HTML semántico + componentes reutilizables.
- Legion C: construye CSS responsive + layout system + dark-mode opcional.
- Legion D (QA): accesibilidad, performance, consistencia, y checklist de aceptación.

CONSTRAINTS:
- 10 templates distintos (no variaciones triviales). Nombres: m1..m10.
- m1..m5: DEBEN seguir .claude\\core\\brandBook\\MAIS-brandbook.md (tipografía, colores, tono, botones, etc).
- m6..m10: visualmente más libres, pero igual “premium”.
- Sin frameworks (no React/Vue). Permitido: HTML + CSS + JS mínimo (si aporta).
- Mobile-first, responsive hasta desktop ancho.
- Accesibilidad: landmarks, labels, focus visible, contraste razonable, navegación teclado.
- Performance: evita librerías; assets externos solo si es imprescindible y comentado.
- Copys: realistas (ES), sin “Lorem ipsum” salvo micro-bloques inevitables.

PATTERNS (debe cubrir 10):
Lead capture, Product launch, Event registration, Webinar, Download lead magnet, Pricing, Coming soon, Thank you, Sales page, Squeeze page.

OUTPUT FORMAT (estricto, sin explicación extra):
1) Imprime un árbol de archivos.
2) Luego, para cada archivo, emite:
--- FILE: <path> ---
<contenido>
3) Crea además un _index.md con tabla (m1..m10) + objetivo + secciones + si usa brandbook.

FILES por template (mínimo):
.claude\\core\\templates\\html\\landing\\mX\\index.html
.claude\\core\\templates\\html\\landing\\mX\\styles.css
Opcional si aplica: app.js (solo si hay interacción), y README.md (máx 20 líneas).

ACCEPTANCE CRITERIA (QA debe validar):
- Cada index.html abre standalone y se ve correcto sin build.
- Cada template tiene header/hero, 2–6 secciones relevantes, y CTA claro.
- Formularios con labels, states (error/success) al menos en 3 templates.
- Consistencia de spacing, grid, y componentes (botones/cards).
