# Content Collections

## Configuración con Schemas Zod

```typescript
// src/content/config.ts
import { defineCollection, z } from 'astro:content';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    date: z.date(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
    image: z.object({
      src: z.string(),
      alt: z.string(),
    }),
  }),
});

const docs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    order: z.number(),
  }),
});

export const collections = { blog, docs };
```

## Query en Componentes

```astro
---
const { data } = await Astro.props;
const allPosts = await getCollection('blog');
const publishedPosts = allPosts.filter(post => !post.data.draft);
const postsByTag = (tag) =>
  allPosts.filter(post => post.data.tags?.includes(tag));
---
```

## getEntry vs getCollection

```typescript
// getCollection - múltiples entradas
const posts = await getCollection('blog');

// getEntry - entrada individual por slug
const post = await getEntry('blog', 'my-post-slug');

// getStaticPaths - build-time generation
export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map(post => ({
    params: { slug: post.slug },
    props: { post },
  }));
}
```

## Referencias de Imagen

```markdown
---
title: "Mi Post"
image: {
  src: "./hero.jpg",
  alt: "Descripción accesible"
}
---
```

```astro
// Uso en componente
<Image {post.data.image} width={800} />
```

## Render

```markdown
# Frontmatter en src/content/blog/post.md
---
title: "Mi Post"
date: 2025-01-15
draft: false
tags: ["astro", "ssg"]
---

Contenido del post...
```
