# Performance Rules para Astro

## 1. Imágenes Optimizadas

```astro
// ❌ Incorrecto
<img src="/image.jpg" alt="..." />

// ✅ Correcto
import { Image } from 'astro:assets';
<Image src="/image.jpg" alt="..." width={800} height={600} loading="lazy" />
```

## 2. View Transitions SPA-like

```astro
---
// Layout base
const { title = 'Astro' } = Astro.props;
---

<html lang="es">
  <head>
    <title>{title}</title>
    <ViewTransitions />
  </head>
  <body>
    <slot />
  </body>
</html>
```

```astro
<Link href="/about" transition:animate>
  <h1>About Page</h1>
</Link>
```

## 3. Scoped CSS por Defecto

```astro
// CSS en <style> es scoped por defecto
<style>
  h1 { color: var(--primary); }
</style>

<!-- No usar :global() innecesariamente -->
```

## 4. Pre-fetch Links

```astro
<Link
  href="/next-page"
  rel="prefetch"
  prefetch="intent"
/>
```

## 5. Inline CSS Crítico

```astro
<style define:vars={{ '--primary-color': '#0066cc' }}>
  h1 { color: var(--primary-color); }
</style>
```

## 6. Fuentes con display: swap

```html
<link rel="preload" href="/fonts.woff2" as="font" type="font/woff2" crossorigin />
```

## 7. Minificar JS Hidratado

```javascript
// astro.config.mjs
export default defineConfig({
  vite: {
    build: {
      minify: 'terser',
      cssCodeSplit: true,
    },
  },
});
```

## 8. Content Collections Type-safe

```typescript
// Zod schema evita errores en runtime
const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    // Type-safe props
  }),
});
```

## 9. Server Actions para Forms

```typescript
// Evitar client handlers para validación
export const contactAction = defineAction({
  accept: 'application/json',
  input: z.object({
    email: z.string().email(),
    message: z.string().min(10),
  }),
  handler: async (input) => {
    // Server-side validation
  },
});
```

## 10. Edge Functions para API Dinámica

```javascript
// Usar adapter con edge functions
export default defineConfig({
  adapter: cloudflare(),
  output: 'server',
});
```
