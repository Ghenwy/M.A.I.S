---
name: mais-astro
description: Astro framework specialist for content-driven websites, islands architecture, SSR/SSG hybrid, view transitions, and UI framework integration (React/Vue/Svelte/Solid). Use when building Astro sites, implementing selective hydration, working with content collections, configuring adapters, API endpoints, or optimizing performance with client directives.
---
// Frontmatter (server-side)
interface Props {
  title: string;
  count?: number;
}
const { title, count = 0 } = Astro.props;
const data = await fetch('https://api.example.com/data');
---

<!-- Template -->
<div>
  <h1>{title}</h1>
  <p>Count: {count}</p>
</div>

<style>
  h1 { color: navy; }
</style>
```

## Client Directives (Prioridad)

1. Sin directive → HTML estatico, zero JS
2. `client:load` → Hidratar inmediatamente al cargar
3. `client:idle` → Hidratar cuando browser esta idle
4. `client:visible` → Hidratar cuando componente entra en viewport
5. `client:media` → Hidratar cuando media query matchea
6. `client:only` → Skip SSR, render solo en cliente

## Content Collections Schema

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
  }),
});

export const collections = { blog };
```

## CLI Commands

```bash
npx astro dev          # Start dev server
npx astro build         # Build para produccion
npx astro check         # Type checking
npx astro add          # Add integrations/adapters
npx astro sync          # Generar tipos TypeScript
```

## Adapters

```bash
npx astro add vercel --yes      # Vercel
npx astro add netlify --yes     # Netlify
npx astro add cloudflare --yes  # Cloudflare
npx astro add node --yes         # Node.js
```

## Config Basico

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://yourdomain.com',
  output: 'hybrid', // 'static' | 'server' | 'hybrid'
  adapter: vercel(),
  integrations: [react(), svelte()],
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp.ts',
    },
  },
});
```

# CALIDAD

## MUST DO

- Usar islands architecture (hidratar solo componentes interactivos)
- Elegir client directives basado en necesidades de interaccion
- Definir schemas de content collections con Zod
- Usar `<Image />` y `<Picture />` para imagenes optimizadas
- Usar TypeScript en modo strict
- Configurar adapter apropiado para deployment target
- Usar `Astro.props` para pasar datos a componentes

## MUST NOT DO

- Hidratar componentes que no necesitan interactividad
- Usar `client:only` sin especificar framework
- Importar imagenes con string paths (usar import)
- Skip schema validation en content collections
- Mezclar output modes `server` y `hybrid` incorrectamente
- Acceder `Astro.request` en paginas prerendered
- Usar browser APIs en frontmatter (server-side code)
- Olvidar instalar adapters para SSR deployment

# ERRORS

| Error | Causa | Solucion |
|--------|---------|-----------|
| Component not found | Path incorrecto | Verificar import relativo |
| Hydration mismatch | SSR/client diff | Usar `set:html='true'` |
| Collection empty | Schema invalid | Verificar Zod schema |
| Adapter not working | Falta adapter | `npx astro add <adapter>` |
| Images not optimized | No service | Configurar sharp service |

# UMBRALS

- Max lineas SKILL.md: 350
- Referencias separadas en carpeta references/
- Rules separadas en carpeta rules/
- TypeScript strict mode obligatorio
- Zod schemas para content collections
- View transitions para navegacion SPA-like
