# SSR & Adapters

## Output Modes

| Mode | Descripción | Hosting |
|-------|-------------|-----------|
| `static` | Pre-render todo en build | Vercel, Netlify, GitHub Pages |
| `server` | Render on-demand | Node, Cloudflare Workers, Deno |
| `hybrid` | Mix de ambos | Cualquiera con adapter |

## Configuración por Adapter

### Vercel

```bash
npx astro add vercel
```

```javascript
// astro.config.mjs
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'server',
  adapter: vercel(),
});
```

### Netlify

```bash
npx astro add netlify
```

```javascript
import netlify from '@astrojs/netlify';

export default defineConfig({
  adapter: netlify(),
  edge: false, // true para edge functions
});
```

### Cloudflare

```bash
npx astro add cloudflare
```

```javascript
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  adapter: cloudflare()),
});
```

### Node

```javascript
import node from '@astrojs/node';

export default defineConfig({
  adapter: node({
    mode: 'standalone', // o 'middleware'
  }),
});
```

## Hybrid Mode

```javascript
export default defineConfig({
  output: 'hybrid',
  adapter: vercel(),
});
```

```astro
---
// Prerender páginas específicas
export const prerender = true;
---

<!-- Pre-render esta página -->
```
