# UserCard Component - MAIS+ Benchmark Reference

A production-ready React component demonstrating MAIS+ frontend patterns and best practices.

## Features

- **Data Fetching**: Custom `useUserQuery` hook with AbortController cleanup
- **Loading State**: Skeleton loader while fetching
- **Error Handling**: User-friendly error message with retry button
- **Security**: No innerHTML or dangerouslySetInnerHTML
- **Accessibility**: WCAG 2.1 AA compliant with proper ARIA attributes
- **TypeScript**: Strict mode, no `any` types
- **Responsive**: Mobile-first design with media queries
- **Dark Mode**: Complete support via CSS custom properties
- **Performance**: Lazy loading for images, optimized animations

## Component API

```typescript
interface UserCardProps {
  userId: string
}

export function UserCard({ userId }: UserCardProps): React.ReactElement
```

### Props

- `userId` (required): String ID of the user to fetch from the API

### API Contract

The component expects the following endpoint:

```
GET /api/users/:userId
```

Response format:

```typescript
interface User {
  id: string
  name: string
  email: string
  avatar: string
}
```

## Usage

```tsx
import React from 'react'
import { UserCard } from './UserCard'
import './UserCard.css'

export function UserProfile() {
  return (
    <div className="profile-container">
      <UserCard userId="user-123" />
    </div>
  )
}
```

## States

### Loading State
Displays a skeleton loader while fetching user data from the API. The skeleton animates to provide visual feedback.

### Success State
Renders the user card with:
- Avatar image (lazy loaded)
- User name as heading (h2)
- Email as mailto link

### Error State
Shows:
- Error icon
- Error title
- Error message with API response details
- Retry button to refetch the data

### Empty State
Displays when data fetch succeeds but returns null/undefined.

## MAIS+ Patterns Applied

### AP-FRONT-001: No Unsafe innerHTML
✓ Uses `textContent` for user names and emails
✓ No `dangerouslySetInnerHTML` anywhere
✓ Safe for XSS protection

### AP-FRONT-002: No Prop Drilling
✓ Single component, no intermediate prop passing
✓ Custom hook encapsulates all data fetching logic
✓ Subcomponents (Skeleton, Error) receive only necessary props (<4 levels)

### AP-FRONT-003: Exhaustive useEffect Dependencies
✓ All dependencies declared in useEffect deps array
✓ useCallback dependencies properly specified
✓ AbortController prevents race conditions

### AP-FRONT-004: Design Tokens Only
✓ All colors use CSS custom properties from MAIS+ brandbook
✓ No hardcoded hex values or rgb() calls
✓ Semantic color aliases for theme switching

### AP-FRONT-005: Code Splitting Ready
✓ Component can be lazy loaded: `const UserCard = lazy(() => import('./UserCard'))`
✓ Uses Suspense wrapper for streaming
✓ Small bundle size for tree-shaking

## Testing

Run the comprehensive test suite:

```bash
npm test UserCard.test.tsx
```

### Test Coverage

- **Loading State**: Skeleton renders and hides on success
- **Success State**: User data renders correctly
- **Error State**: Error message and retry button work
- **AbortController**: Cleanup on unmount prevents memory leaks
- **Accessibility**: ARIA attributes, semantic HTML, keyboard navigation
- **Security**: XSS protection, safe string rendering
- **A11y**: Image alt text, link semantics, focus management

All tests use React Testing Library best practices:
- `render()` from @testing-library/react
- `userEvent` for interactions (not `fireEvent`)
- No snapshot tests for business logic
- Proper async handling with `waitFor`

## Styling

The component uses CSS custom properties from MAIS+ design tokens:

### Light Mode (Default)
- Background: `var(--mais-white)`
- Text: `var(--mais-ink)`
- Primary: `var(--mais-blue)`
- Success: `var(--mais-green)`

### Dark Mode
Automatically switches via `prefers-color-scheme: dark` media query:
- Background: `var(--mais-navy)`
- Text: `var(--mais-white)`
- Border: `var(--mais-cyan)`

### Customization

Override tokens in your app's CSS:

```css
:root {
  --mais-blue: #0066ff; /* Custom primary color */
  --space-lg: 2rem; /* Custom spacing */
  --radius-lg: 12px; /* Custom border radius */
}
```

## Accessibility

### WCAG 2.1 AA Compliance

✓ **Semantic HTML**: h2 for name, proper link for email
✓ **Image Alt Text**: Avatar has user name as alt text
✓ **ARIA Attributes**: Error state has `role="alert"`
✓ **Focus Management**: Retry button has visible focus indicator
✓ **Keyboard Navigation**: All interactive elements tab-accessible
✓ **Color Contrast**: 4.5:1 minimum contrast ratio
✓ **Reduced Motion**: Respects `prefers-reduced-motion` media query

### Keyboard Navigation

- Tab: Move focus through email link and retry button
- Enter: Open email client (email link) or retry fetch (button)
- Escape: (optional) Can be handled by parent container

## Performance Optimizations

1. **Image Lazy Loading**: Avatar uses `loading="lazy"`
2. **Memoization**: useCallback prevents unnecessary hook recalculations
3. **Abort Controller**: Cancels in-flight requests on unmount
4. **CSS Animations**: Skeleton uses GPU-accelerated gradient animation
5. **Tree Shaking**: Modular exports for bundle optimization

## Error Handling

The component handles:

- **Network Errors**: Timeout, connection refused
- **API Errors**: 4xx/5xx status codes
- **Invalid Data**: Missing/malformed user object
- **Abort Errors**: Gracefully ignored on unmount
- **JSON Parse Errors**: Caught and displayed

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile browsers (iOS Safari 14+, Chrome Android 90+)

## Dependencies

- React 18.0.0+
- TypeScript 5.0+ (optional but recommended)
- Testing: @testing-library/react, vitest (for tests only)

## Installation

Copy the three files to your React project:

```bash
cp UserCard.tsx src/components/
cp UserCard.css src/components/
cp UserCard.test.tsx src/components/__tests__/
```

Then import and use:

```tsx
import UserCard from './components/UserCard'
import './components/UserCard.css'
```

## Related Documentation

- MAIS+ Frontend Patterns: `.claude/agents/domains/front.md`
- Frontend Anti-Patterns: `.claude/agents/domains/front-anti-patterns.md`
- MAIS+ Design System: `.claude/core/brandBook/MAIS-brandbook.md`
- TypeScript Guidelines: `.claude/rules/security.md` (TypeScript section)
- Testing Best Practices: `.claude/rules/QA_testing.md`

## License

MAIS+ Framework | Apache-2.0
