---
name: mais-astro
description: "Astro framework specialist for content-driven websites, islands architecture, SSR/SSG hybrid, view transitions, and UI framework integration. Use when building Astro sites, implementing selective hydration, working with content collections, configuring adapters, API endpoints, or optimizing performance. Typical cases: content sites, blogs, documentation, marketing pages. Use by invoking skill with project context. Capabilities include islands architecture, client directives, content collections, adapters, and MAIS+ brand integration."
---

# MAIS+ Astro v2.0

> Astro framework specialist with islands architecture and MAIS+ brand integration.
> **IA-first, content-first, zero-JS-by-default, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `marketing` for Astro (content-driven), `product_ui` for web apps.
2. If `marketing`, select variant: `general`, `developers`, `systems`, or `administration`.
3. Select `mode`: `light` or `dark` before styling.
4. Use MAIS+ color tokens for theming:
   - `--mais-navy` (#0B0B45): Dark backgrounds
   - `--mais-blue` (#1E90FF): Primary actions, links
   - `--mais-cyan` (#00BFFF): Highlights
   - `--mais-green` (#32CD32): Success states
5. Apply View Transitions for SPA-like navigation.

---

## IA-First Contract

**Inputs**:
- `project_type`: content-site | blog | docs | marketing | hybrid
- `rendering_mode`: static | server | hybrid
- `integrations`: react | vue | svelte | solid | none
- `adapter_target`: vercel | netlify | cloudflare | node | none

**Constraints**:
- Prefer zero-JS by default (islands architecture)
- Use content collections for structured content
- TypeScript strict mode enabled
- View Transitions for navigation
- Image optimization mandatory

**Outputs**:
- `astro.config.mjs`: Configured for project type
- `src/content/config.ts`: Content collections schema
- Component architecture with client directives
- Performance-optimized output

**Quality Gates**:
- Lighthouse score >= 90
- Zero hydration mismatches
- All images optimized
- Content collections validated
- TypeScript compiles without errors

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `AST-COMPONENT-NOT-FOUND` | Import path incorrect | Verify relative path |
| `AST-HYDRATION-MISMATCH` | SSR/client diff | Use `set:html` or check conditions |
| `AST-COLLECTION-EMPTY` | Schema validation failed | Check Zod schema |
| `AST-ADAPTER-MISSING` | SSR without adapter | Run `npx astro add <adapter>` |
| `AST-IMAGE-NOT-OPTIMIZED` | Missing image service | Configure sharp service |
| `AST-CLIENT-ONLY-FRAMEWORK` | client:only without framework | Specify framework name |

---

## Workflow (F0-F4)

### F0: Project Detection

**Objective**: Detect existing Astro setup or plan new project.

**Checks**:
1. `astro.config.mjs` exists?
2. `package.json` has Astro dependency?
3. Content collections present?
4. Integrations installed?
5. Adapter configured?

**Output**: Project state assessment with recommendations.

---

### F1: Architecture Setup

**Objective**: Configure Astro for optimal performance.

**Rendering Decision Matrix**:
| Use Case | Mode | When |
|----------|------|------|
| Static site | `static` | Content doesn't change per request |
| Dynamic app | `server` | Personalized content per user |
| Mostly static | `hybrid` | Most pages static, some dynamic |

**Integration Selection**:
| Need | Integration | Reason |
|------|-------------|--------|
| Complex interactivity | React/Vue/Svelte | Component ecosystem |
| Simple interactivity | Vanilla JS | Zero overhead |
| Forms | Astro + API | No framework needed |
| Animations | View Transitions | Built-in, performant |

---

### F2: Islands Architecture

**Objective**: Implement selective hydration for optimal performance.

**Client Directives Priority**:
| Directive | Use When | Hydration |
|-----------|----------|-----------|
| (none) | No interactivity | Zero JS |
| `client:load` | Immediately interactive | On page load |
| `client:idle` | Low priority | When browser idle |
| `client:visible` | Below fold | On viewport entry |
| `client:media` | Responsive | On media query match |
| `client:only` | No SSR needed | Client-only render |

**Best Practice**:
```astro
---
// Server-side code (runs at build/request time)
import InteractiveCard from '../components/InteractiveCard.astro';
import StaticContent from '../components/StaticContent.astro';
const data = await fetch('https://api.example.com/data');
---

<!-- Static: Zero JS shipped -->
<StaticContent data={data} />

<!-- Interactive: Hydrated only when visible -->
<InteractiveCard client:visible />
```

---

### F3: Content Collections

**Objective**: Type-safe content management.

**Schema Definition**:
```typescript
// src/content/config.ts
import { defineCollection, z } from 'astro:content';

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
    image: z.string().optional(),
    author: z.string().default('MAIS+ Team'),
  }),
});

const docs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    section: z.string(),
    order: z.number(),
  }),
});

export const collections = { blog, docs };
```

**Usage**:
```astro
---
import { getCollection } from 'astro:content';

const posts = await getCollection('blog', ({ data }) => {
  return !data.draft;
});
---
```

---

### F4: Performance Optimization

**Objective**: Maximize Core Web Vitals.

**Checklist**:
- [ ] Images use `<Image />` or `<Picture />`
- [ ] Fonts use `@fontsource` or self-hosted
- [ ] CSS is scoped (no global bloat)
- [ ] View Transitions enabled
- [ ] Prefetching configured
- [ ] Build output analyzed

**Image Optimization**:
```astro
---
import { Image } from 'astro:assets';
import heroImage from '../assets/hero.png';
---

<Image 
  src={heroImage} 
  alt="Hero image"
  widths={[400, 800, 1200]}
  sizes="(max-width: 800px) 100vw, 800px"
/>
```

---

## CAPACIDADES v2.0

### 1. Component Patterns

**Astro Component Structure**:
```astro
---
// 1. Frontmatter (server-side, build time)
interface Props {
  title: string;
  items?: string[];
}

const { title, items = [] } = Astro.props;
const processedData = items.map(item => item.toUpperCase());
---

<!-- 2. Template (HTML-like) -->
<section class="component">
  <h2>{title}</h2>
  <ul>
    {processedData.map(item => <li>{item}</li>)}
  </ul>
</section>

<!-- 3. Scoped Styles -->
<style>
  .component {
    background: var(--mais-white);
    color: var(--mais-ink);
    border: 1px solid var(--mais-sky);
  }
  
  h2 {
    color: var(--mais-blue);
  }
</style>

<!-- 4. Client Scripts (optional) -->
<script>
  // Runs only when component is hydrated
  console.log('Component mounted');
</script>
```

---

### 2. Routing Patterns

**File-Based Routing**:
```
src/pages/
├── index.astro          → /
├── about.astro          → /about
├── blog/
│   ├── index.astro      → /blog
│   └── [slug].astro     → /blog/:slug
├── docs/
│   └── [...slug].astro  → /docs/:slug*
└── 404.astro            → /404
```

**Dynamic Routes**:
```astro
---
// src/pages/blog/[slug].astro
export function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map(post => ({
    params: { slug: post.slug },
    props: { post },
  }));
}

const { post } = Astro.props;
---

<article>
  <h1>{post.data.title}</h1>
  <Content />
</article>
```

---

### 3. API Endpoints

**API Routes**:
```typescript
// src/pages/api/users.ts
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ request }) => {
  const users = await fetchUsers();
  
  return new Response(JSON.stringify(users), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();
  // Process body...
  
  return new Response(JSON.stringify({ success: true }), {
    status: 201,
  });
};
```

---

### 4. View Transitions

**Enable Transitions**:
```astro
---
// src/layouts/Layout.astro
import { ViewTransitions } from 'astro:transitions';
---

<html>
  <head>
    <ViewTransitions />
  </head>
  <body>
    <slot />
  </body>
</html>
```

**Custom Transitions**:
```css
/* Transition names for elements */
::view-transition-old(page-title),
::view-transition-new(page-title) {
  animation-duration: 0.3s;
}

/* Cross-fade images */
::view-transition-old(hero-image) {
  animation: fade-out 0.3s ease-out;
}

::view-transition-new(hero-image) {
  animation: fade-in 0.3s ease-in;
}
```

---

### 5. Integration Patterns

**React Integration**:
```bash
npx astro add react
```

```astro
---
import ReactCounter from '../components/Counter';
---

<!-- Hydrate on visible -->
<ReactCounter client:visible />

<!-- Hydrate immediately -->
<ReactCounter client:load />

<!-- Client-only (no SSR) -->
<ReactCounter client:only="react" />
```

---

## CLI Commands

```bash
# Development
npx astro dev              # Start dev server
npx astro dev --host       # Expose to network

# Build
npx astro build            # Build for production
npx astro build --drafts   # Include draft content

# Utilities
npx astro check            # Type checking
npx astro sync             # Generate TypeScript types
npx astro add <integration> # Add integrations
npx astro preferences       # Manage preferences

# Adapters
npx astro add vercel       # Vercel deployment
npx astro add netlify      # Netlify deployment
npx astro add cloudflare   # Cloudflare deployment
npx astro add node         # Node.js server
```

---

## Configuration

**astro.config.mjs**:
```javascript
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://maisplus.com',
  output: 'hybrid',
  adapter: vercel(),
  integrations: [react()],
  
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp.ts',
    },
  },
  
  vite: {
    ssr: {
      noExternal: ['@maisplus/ui'],
    },
  },
  
  prefetch: {
    prefetchAll: true,
  },
});
```

---

## MUST DO

- Use islands architecture (hydrate only interactive components)
- Define content collections with Zod schemas
- Use TypeScript strict mode
- Optimize images with `<Image />`
- Enable View Transitions for navigation
- Use `Astro.props` for component props
- Configure appropriate adapter for deployment

## MUST NOT DO

- Hydrate components that don't need interactivity
- Use `client:only` without specifying framework
- Import images with string paths (use import)
- Skip content collection validation
- Mix `server` and `hybrid` incorrectly
- Access browser APIs in frontmatter
- Forget adapters for SSR deployment

---

## MAIS+ Integration

```python
# MAIS+planificador - Content site planning
if content_site:
    result = run_skill("mais-astro",
        project_type="content-site",
        rendering_mode="static",
        integrations=["react"]
    )

# MAIS+Executor - Build optimization
if astro_project:
    result = run_skill("mais-astro", mode="optimize")
    if result.lighthouse_score < 90:
        flags.append("AST-PERF-LOW")
```

---

*mais-astro v2.0 - MAIS+ Framework*
*Islands Architecture + Content Collections + MAIS+ Brand*
