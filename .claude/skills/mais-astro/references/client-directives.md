# Client Directives - Hidratación Selectiva

## Orden de Prioridad

| Directive | JS Enviado | Cuándo Usar |
|-----------|---------------|---------------|
| Ninguna | 0 | Contenido 100% estático |
| `client:load` | Inmediato | Interactividad crítica inicial |
| `client:idle` | Cuando browser idle | Interactividad no urgente |
| `client:visible` | Cuando entra en viewport | Below-fold content |
| `client:media` | Cuando media query match | Responsive features |
| `client:only` | Skip SSR | Componentes 100% client-side |

## Ejemplos

```astro
<!-- Static, zero JS -->
<div>Static content</div>

<!-- Hidratación inmediata -->
<Counter client:load />

<!-- Hidratación cuando browser idle -->
<Comments client:idle />

<!-- Hidratación cuando visible -->
<Gallery client:visible />

<!-- Hidratación por media query -->
<PromoBanner client:media="(min-width: 768px)" />

<!-- Solo cliente, sin SSR -->
<AdminPanel client:only />

<!-- Framework específico -->
<ReactChart client:visible="react" />
```

## Reglas

- Preferir `client:idle` sobre `client:load` para no crítica
- Usar `client:visible` para below-fold
- `client:only` solo cuando SSR es innecesario
- Especificar framework en `client:only`
