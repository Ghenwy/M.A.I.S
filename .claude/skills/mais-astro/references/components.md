# Astro Components

## Estructura Base

```astro
---
// Frontmatter: server-side
interface Props {
  title: string;
  count?: number;
}
const { title, count = 0 } = Astro.props;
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

## Props

- Props definidas en frontmatter (TypeScript)
- Acceso via `Astro.props`
- Default values en desestructuración

## Slots

```astro
<div>
  <slot /> <!-- Default slot -->
  <slot name="header" /> <!-- Named slot -->
  <slot name="footer" />
</div>
```

## Fragment

```astro
<>
  <div>Element 1</div>
  <div>Element 2</div>
</>
```

## Expressions

```astro
<h1>{title.toUpperCase()}</h1>
<p>{items.map(i => i)}</p>
<div class={active ? 'enabled' : 'disabled'}>Status</div>
```

## Spread Attributes

```astro
<MyComponent {...props} />
```

## Dynamic Components

```astro
// Import dinámico
const MyComponent = (await import('../components/MyComponent.astro'));
<MyComponent />
```
