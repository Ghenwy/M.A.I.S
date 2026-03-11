---
description: Frontend rules for DOM security (no innerHTML, sanitize with DOMPurify), React components (max 300 LOC, 18 props, 12 hooks), state management, a11y (semantic HTML, keyboard nav), and performance (code split, bundle <=700KB JS)
---
# Frontend Rules -- MAIS+ v10.3.2

## DOM Security
- NEVER use innerHTML= directly. Use textContent or sanitize with DOMPurify (JS-DOMXSS-001).
- NEVER use dangerouslySetInnerHTML without an explicit sanitizer import.
- Escape all user-provided content before any DOM insertion.

## Component Structure (source: react.yaml)
- Single responsibility: 1 component = 1 concern. Max 300 LOC per component.
- Max 18 props per component. Group related props into typed objects.
- Max prop drilling depth: 4. Use Context/Provider or composition beyond that.
- Max hooks per component: 12.

## State Management
- State immutable: never mutate state objects or arrays directly.
- Colocate state at the lowest component level that needs it.
- Derive computed values; do not store derived state separately.
- No global mutable state. Isolate all side effects outside render.

## Event Listeners and Effects
- Cleanup all event listeners and subscriptions on unmount.
- useEffect: list all dependencies (react-hooks/exhaustive-deps enforced).
- Effects must be idempotent with correct cleanup function.

## Async in UI
- Every async operation: loading state + error state mandatory.
- No floating promises in event handlers. Await or handle explicitly.
- Cancel/abort async requests on component unmount.

## Accessibility (A11y)
- Semantic HTML: use correct elements (button, nav, main, article, form).
- All interactive elements keyboard-accessible and focusable.
- Images: alt text required. Controls: aria-* where semantic HTML is insufficient.
- A11y tests required for MVP+ scope and above.

## Performance
- Code split by route: lazy() + Suspense with lightweight fallback.
- Memoize large list renders and stable handlers passed as props.
- Bundle per route target: <= 700 KB JS, <= 200 KB CSS-in-JS (RCT-BUNDLE-001).

---
*MAIS+ Framework v10.3.2 | Frontend Rules | Verified: 2026-03-05*