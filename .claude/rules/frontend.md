---
description: Frontend rules for DOM security, small view/component boundaries, local state, async UI, accessibility, and framework-agnostic performance constraints
paths:
  - "**/*.{svelte,vue,jsx,tsx,html,css,scss}"
  - "webos/src/{apps,components,lib,shell,wm}/**/*.ts"
  - "agent-lab/src/**"
---
# Frontend Rules -- MAIS+

## DOM Security
- NEVER use innerHTML= directly. Use textContent or sanitize with DOMPurify (JS-DOMXSS-001).
- NEVER use dangerouslySetInnerHTML without an explicit sanitizer import.
- Escape all user-provided content before any DOM insertion.

## View and Component Structure
- Single responsibility: 1 component/view = 1 concern. Max 300 LOC per component/view.
- Keep interfaces small. Group related inputs into typed objects. Avoid prop/input drilling deeper than 4 levels.
- Prefer composition over shared mutable UI state. Split by route/view when the framework supports it.

## State Management
- State immutable: never mutate state objects or arrays directly.
- Colocate state at the lowest level that needs it.
- Derive computed values; do not store derived state separately.
- No global mutable state. Isolate side effects from render/update paths.

## Events and Effects
- Cleanup all event listeners, timers, and subscriptions on teardown.
- Effects must be idempotent, cancellable when async, and paired with explicit cleanup.
- Keep DOM access, storage, and network calls outside pure render logic.

## Async in UI
- Every async operation: loading state + error state mandatory. Empty state when applicable.
- No floating promises in event handlers. Await or handle explicitly.
- Cancel or abort async requests when the owning view/component is replaced.

## Accessibility (A11y)
- Semantic HTML: use correct elements (button, nav, main, article, form).
- All interactive elements keyboard-accessible and focusable.
- Images: alt text required. Controls: aria-* where semantic HTML is insufficient.
- A11y tests required for MVP+ scope and above.

## Performance
- Split code by route/view when the framework supports it. Use lightweight loading fallbacks.
- Avoid re-render churn on large lists and stable inputs; cache or memoize only where measurement justifies it.
- Bundle per route target: <= 700 KB JS, <= 200 KB CSS-in-JS (RCT-BUNDLE-001).
- Framework-specific profiles may tighten these rules, but must not contradict them.

---
*MAIS+ Framework | Frontend Rules | Verified: 2026-12-14*
