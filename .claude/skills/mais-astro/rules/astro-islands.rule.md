# Astro Islands Architecture

## Principio Core

> **Shipp less JavaScript** by default. Hidratar solo componentes interactivos.

## Componente Island

```astro
---
// Server-side: data fetching, API calls
const { data } = await Astro.props;
---

<!-- Client-side: interactividad -->
<InteractiveComponent client:load />
```

## Islands vs Server Components

| Tipo | Características | Ejemplo |
|-------|----------------|-----------|
| Server | Data fetching, SSR HTML | Blog post, doc page |
| Island | Interactividad cliente | Counter, carousel, form |

## Client Directive por Caso de Uso

```astro
<!-- Navegación - hidratar inmediato -->
<Navigation client:load />

<!-- Comments - hidratar cuando visible -->
<CommentThread client:idle />

<!-- Modal - hidratar cuando visible -->
<LoginModal client:visible />

<!-- Analytics - hidratar cuando idle -->
<Analytics client:idle />

<!-- Admin - solo client, sin SSR -->
<AdminDashboard client:only="react" />
```

## Props Passing

```astro
---
// Server: API calls, DB queries
const posts = await getPosts();
---

<!-- Client: recibe datos ya procesados -->
<PostList posts={posts} client:load />
```

## State Islands (Server-only en v4+)

```astro
---
// Server island: mantiene estado en servidor
let count = 0;
---

<div>
  <button onClick={() => count++}>
    Count: {count}
  </button>
</div>

<style>button { { server: true } }</style>
```

## Anti-patrones

❌ HIDRATAR TODO el componente
❌ `client:load` para contenido below-fold
❌ `client:only` sin framework específico
❌ Hidratar componente que solo muestra datos estáticos
