# Routing & Endpoints

## File-based Routing

```
src/pages/
├── index.astro          → /
├── about.astro          → /about
├── blog/
│   ├── index.astro       → /blog
│   ├── [slug].astro      → /blog/:slug
│   └── [...page].astro   → /blog/:page (paginación)
└── api/
    ├── posts.json.ts     → /api/posts.json
    └── search/
        └── [term].json.ts → /api/search/:term.json
```

## Rutas Dinámicas

```astro
---
// src/pages/blog/[slug].astro
const { slug } = Astro.params;
const post = await getEntry('blog', slug);
---
<h1>{post.data.title}</h1>
```

## API Endpoints

```typescript
// src/pages/api/posts.json.ts
export async function GET(context) {
  const posts = await getCollection('blog');
  return new Response(JSON.stringify(posts), {
    headers: { 'Content-Type': 'application/json' },
  });
}
```

## Server Actions (Astro 4+)

```typescript
// src/actions.ts
import { defineAction } from 'astro:actions';
import { z } from 'astro:schema';

export const serverAction = defineAction({
  accept: 'application/json',
  input: z.object({
    email: z.string().email(),
    message: z.string(),
  }),
  handler: async (input) => {
    // Procesar formulario
    return { success: true };
  },
});
```

## Redirects

```javascript
// astro.config.mjs
export default defineConfig({
  site: 'https://example.com',
  redirects: {
    '/old-path': '/new-path',
    '/blog/old/:slug': '/blog/:slug',
  },
});
```
