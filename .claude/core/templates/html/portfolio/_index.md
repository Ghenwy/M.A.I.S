# MAIS+ Portfolio Templates Index

10 templates HTML/CSS de portfolio con enfoque visual-first y accesible.

---

## Objective

Poblar el directorio de templates con 10 patrones de portfolio distintos, siguiendo el brandbook MAIS+ para m1-m5 y estilo libre premium para m6-m10.

---

## Templates Overview

| Template | Pattern | Brandbook | Description |
|----------|---------|-----------|-------------|
| **m1** | Grid Gallery | Yes (general) | Grid uniforme con thumbnails, hover effects, categorias |
| **m2** | Masonry | Yes (general) | Layout Pinterest-style con alturas variables |
| **m3** | Slideshow | Yes (general) | Carrusel full-width con navegacion y dots |
| **m4** | Case Study | Yes (developers) | Detalle de proyecto: hero, challenge, solution, results |
| **m5** | Project List | Yes (systems) | Lista vertical con thumbnails y descripciones |
| **m6** | Filterable | No (premium) | Grid con filtros por categoria (All, Web, Mobile, etc.) |
| **m7** | Fullscreen | No (premium) | Vista inmersiva a pantalla completa con navegacion |
| **m8** | Split Screen | No (premium) | Imagen izquierda, contenido derecho (sticky scroll) |
| **m9** | Video Showcase | No (premium) | Grid de videos con placeholder y play button |
| **m10** | Interactive | No (premium) | Micro-interacciones, cursor personalizado, tilt effects |

---

## Sections

### m1: Grid Gallery
- **Pattern**: Uniform grid
- **Brandbook**: marketing/general/light
- **Features**:
  - Skip link para accesibilidad
  - Cards con hover overlay
  - Categorias y metricas
  - Responsive mobile-first
  - Reduced motion support

### m2: Masonry Layout
- **Pattern**: Pinterest-style irregular grid
- **Brandbook**: marketing/general/light
- **Features**:
  - CSS Grid con `grid-auto-flow: dense`
  - Variaciones: card-tall, card-wide
  - Overlay con gradiente
  - Navegacion por teclado

### m3: Slideshow
- **Pattern**: Full-width slider
- **Brandbook**: marketing/general/light
- **Features**:
  - Navegacion con flechas y dots
  - Keyboard navigation (ArrowLeft, ArrowRight)
  - ARIA roles para accesibilidad
  - Transiciones suaves
  - Contenido sincronizado

### m4: Case Study Detail
- **Pattern**: Hero + Challenge + Solution + Results + Gallery
- **Brandbook**: marketing/developers/light (orange accent)
- **Features**:
  - Hero con imagen destacada
  - Secciones: Overview, Challenge, Solution, Results
  - Tech stack tags
  - Grid de metricas
  - Navegacion prev/next
  - Orange accent (#F28C28)

### m5: Project List
- **Pattern**: Vertical list with thumbnails
- **Brandbook**: marketing/systems/light (blue-dominant)
- **Features**:
  - Layout horizontal con thumbnail
  - Tags de tecnologias
  - Metricas inline
  - Blue accent (#0E76BC)
  - Hover con slide effect

### m6: Filterable Grid
- **Pattern**: Grid with category filters
- **Brandbook**: No (creative freedom)
- **Features**:
  - Botones de filtro: All, Web, Mobile, Branding, UI/UX
  - Filtrado con JavaScript minimo
  - Dark theme
  - Purple accent (#8B5CF6)
  - `aria-pressed` states

### m7: Fullscreen
- **Pattern**: Immersive project view
- **Brandbook**: No (creative freedom)
- **Features**:
  - 100vh slides
  - Ken Burns effect en backgrounds
  - Navegacion minimalista
  - Contador de slides
  - Boton de cierre

### m8: Split Screen
- **Pattern**: Image left, content right (sticky)
- **Brandbook**: No (creative freedom)
- **Features**:
  - 50/50 split layout
  - Imagen sticky durante scroll
  - Numeracion de proyectos
  - Alternancia reverse/normal
  - Light theme

### m9: Video Showcase
- **Pattern**: Video placeholder with play button
- **Brandbook**: No (creative freedom)
- **Features**:
  - Placeholders con gradiente
  - Play button centrado
  - Meta info: duracion, ano
  - Hover effects
  - Dark theme

### m10: Interactive
- **Pattern**: Micro-interactions and cursor effects
- **Brandbook**: No (creative freedom)
- **Features**:
  - Custom cursor (dot + ring)
  - Tilt effect on hover
  - Animated glow border
  - Grayscale to color transition
  - Rainbow gradient animation

---

## Brandbook Compliance

### m1-m5: Strict Brandbook

| Template | Domain | Variant | Primary Color |
|----------|--------|---------|---------------|
| m1 | marketing | general | #6DBE45 (green) |
| m2 | marketing | general | #6DBE45 (green) |
| m3 | marketing | general | #6DBE45 (green) |
| m4 | marketing | developers | #F28C28 (orange) |
| m5 | marketing | systems | #0E76BC (blue) |

### m6-m10: Free Premium

Estilo libre con dark theme y acentos creativos.

---

## Accessibility Features

All templates include:
- [x] Skip link to main content
- [x] Focus visible on all interactive elements
- [x] Keyboard navigation (tab, enter, arrows)
- [x] ARIA labels and roles
- [x] `prefers-reduced-motion` media query
- [x] Alt text for all images
- [x] Semantic HTML structure

### Reduced Motion CSS

```css
@media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
    }
}
```

---

## File Structure

```
portfolio/
├── m1/
│   ├── index.html
│   └── styles.css
├── m2/
│   ├── index.html
│   └── styles.css
├── m3/
│   ├── index.html
│   └── styles.css
├── m4/
│   ├── index.html
│   └── styles.css
├── m5/
│   ├── index.html
│   └── styles.css
├── m6/
│   ├── index.html
│   └── styles.css
├── m7/
│   ├── index.html
│   └── styles.css
├── m8/
│   ├── index.html
│   └── styles.css
├── m9/
│   ├── index.html
│   └── styles.css
├── m10/
│   ├── index.html
│   └── styles.css
└── _index.md
```

---

## Sample Projects (Spanish Content)

- "Rediseño del sitio web corporativo" - +45% conversion
- "Aplicación móvil de finanzas" - 2.3M usuarios, 4.9 rating
- "Identidad visual para startup tech" - Series A
- "Plataforma e-commerce de moda" - -60% tiempo de carga
- "Dashboard de analíticas B2B" - Real-time, 45ms latency
- "Experiencia interactiva premiada" - Awwwards SOTD

---

## Categories

- Diseño Web
- Mobile App
- Branding
- UI/UX
- E-commerce
- Desarrollo
- Motion

---

*MAIS+ Portfolio Templates v2.0 | tpl-portfolio-001*
