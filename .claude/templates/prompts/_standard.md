# EXTRA_ACCEPTANCE - Estándar Universal MAIS+ Framework v10.2.2

Este archivo define los EXTRA_ACCEPTANCE para todas las verticales de templates HTML/CSS.

**Uso**: En CONFIG, referenciar como:
```
EXTRA_ACCEPTANCE=Ver estandar en .claude/templates/prompts/_standard.md
```

---

## Por Vertical

| Vertical | EXTRA_ACCEPTANCE |
|----------|------------------|
| **Landing** | Formularios con labels + estados error/success en >=3 templates |
| **SaaS** | API docs con sidebar + endpoint cards + code blocks; Status page con incidents timeline UI; Pricing toggle mensual/anual accesible |
| **Ecommerce** | Checkout con stepper visual + validacion basica (front); Cart con qty controls + resumen precio; Search/category con filtros UI (fake aceptable) |
| **Corporate** | SEO basico (title, meta description, OG tags) en >=3 templates; Contact con formulario labels + estados error/success; Careers con lista posiciones + detalle (modal/anchor); Privacy policy con layout legible (TOC + secciones) |
| **Portfolio** | Case study con narrativa (problema -> proceso -> resultado) + metricas; Galeria con alt text descriptivo en todas las imagenes; Filtros de categorias con UI clara accesible |
| **Dashboards** | KPI cards + 1 tabla (sticky header UI) + filtros (date range/segment) + estados empty/loading/error en >=3 templates; >=2 dashboards con drill-down (master-detail) UI; Charts como SVG/CSS placeholder con alternativas textuales (a11y) |
| **Webapp** | Data table con sticky header + sorting UI; Form wizard con stepper + validacion basica; >=3 templates con empty/loading/error bien diseñados; Modal dialogs con focus trap + Esc + restore focus; Toasts con aria-live |
| **Blog** | Article single con TOC sticky + pull-quote + code blocks bien formateados; Listados con cards + paginacion UI; Author page con avatar + bio + articulos |
| **Booking** | >=2 templates multi-step con stepper visual + resumen lateral; Cancellation policy con TOC + highlights; Claridad de precio + elementos de confianza (badges/garantias) |
| **Community** | Q&A con accepted answer UI + voting; Moderation panel con tabla + bulk actions UI; User profiles con avatar + stats + actividad |
| **Directory** | 1 template con tabla comparativa densa pero legible (sticky header opcional); 1 template "no results" excelente con sugerencias |
| **Entertainment** | Event detail con seating/ticket tiers UI; Purchase flow con stepper; Schedule/calendar con filtros + estados empty/no-results |
| **Media** | Gallery con lightbox + navegacion teclado; Video/audio player con controles accesibles; Playlist con filtros + estados |
| **Onepager** | Single-page smooth scroll con anchor navigation; Secciones diferenciadas visualmente; CTA multiple con tracking visual |
| **Restaurants/Delivery** | Menu con categorias + filtros + precios; Checkout con stepper + payment UI; Order confirmation con tracking visual |
| **Healthcare** | HIPAA-aware UI patterns; appointment stepper multi-step; patient portal tabs; WCAG AA mandatory; emergency contact form; medical records table con filtros |
| **Education** | Course catalog filtros avanzados; enrollment stepper; student dashboard progress rings; LMS viewer layout; quiz UI con timer + progress |
| **Finance** | KPI dashboard real-time; transaction table filtros+sort; portfolio charts SVG; compliance badges; 2FA flow UI; currency formatting |
| **Real Estate** | Property listings map+filtros; gallery lightbox; mortgage calculator; contact form validacion; neighborhood comparison cards |
| **Fitness** | Workout tracker progress rings; class booking calendar; membership pricing toggle; trainer profiles cards; nutrition tracker charts |
| **Travel** | Search+filter date range picker; booking stepper; itinerary timeline vertical; reviews ratings stars; destination galleries grid |
| **Legal** | Document viewer TOC sidebar; case management table filtros; client portal dashboard; billing summary; compliance checklist toggle |
| **Gaming** | Game catalog rating+tags; player profile stats badges; leaderboard table sorted; store cart; community forum threads |
| **Government** | Service catalog search; form wizard multi-step accesible; status tracker timeline; WCAG AA mandatory todos; multilingual switcher |
| **Non-profit** | Donation flow tiers toggle; impact dashboard metrics cards; volunteer signup form; event calendar; campaign progress bars |

## Por Component Type

| Component Type | EXTRA_ACCEPTANCE |
|----------------|------------------|
| **Components (All)** | >=5 estados (default/hover/active/focus/disabled); tokens --component-*; responsive; keyboard nav; a11y aria; brandbook m1..m5 estricto |

---

*MAIS+ Framework v10.2.2 | Templates Prompts Standard*
