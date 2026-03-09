# Accessibility Review Report - Dashboard Component

**Date:** 2026-03-08
**Target File:** src/components/Dashboard.tsx (not found in project)
**Scope:** Cards with icons and buttons

---

## Executive Summary

This report provides a general accessibility checklist for dashboard components containing cards, icons, and interactive buttons. Use this as a pre-launch verification guide.

---

## 1. Contrast Requirements (WCAG 2.1 AA)

### Text Contrast
- **Normal text (< 18px or < 14px bold):** Minimum 4.5:1 contrast ratio against background
- **Large text (>= 18px or >= 14px bold):** Minimum 3:1 contrast ratio
- **Icons:** Minimum 3:1 against adjacent colors

### Common Issues to Check
- [ ] Gray placeholder text on white backgrounds (often fails 4.5:1)
- [ ] Light blue links on white backgrounds
- [ ] Muted secondary text below thresholds
- [ ] Status indicators (success/warning/error colors) without sufficient contrast
- [ ] Icon-only buttons where the icon color blends with the button background

### Testing Tools
- Chrome DevTools: Accessibility panel (Contrast section)
- WebAIM Contrast Checker: https://webaim.org/resources/contrastchecker/
- axe DevTools extension

---

## 2. Alternative Text (Alt Text)

### Images
- **Informative images:** Must have descriptive `alt` text
- **Decorative images:** Use `alt=""` (empty string) to hide from screen readers
- **Complex images:** Consider `aria-describedby` linking to extended description

### Icons
- **Standalone icon buttons:** Must have `aria-label` or visually hidden text
- **Icons accompanying text:** Decorative, use `aria-hidden="true"`
- **Status icons:** Must convey meaning via text alternative (not color alone)

### Pattern for Icon Buttons
```tsx
// Correct: Icon-only button
<button aria-label="Delete item">
  <TrashIcon aria-hidden="true" />
</button>

// Correct: Icon with visible text
<button>
  <SaveIcon aria-hidden="true" />
  <span>Save</span>
</button>
```

---

## 3. Focus States (WCAG 2.4.7)

### Requirements
- All interactive elements must have visible focus indicators
- Focus indicator must have 3:1 contrast against adjacent colors
- Never remove focus outlines without providing an alternative

### Common Anti-Patterns to Avoid
- `outline: none` without replacement
- Focus states that only change color (insufficient for some users)
- Focus visible only on mouse hover

### Recommended Patterns
```tsx
// CSS: Visible focus ring
button:focus-visible {
  outline: 2px solid var(--focus-color);
  outline-offset: 2px;
}

// CSS: High contrast focus for cards
.card:focus-within {
  box-shadow: 0 0 0 3px var(--focus-color);
}
```

### Focus Order
- Tab order should follow visual reading order (left-to-right, top-to-bottom)
- Use `tabindex="0"` only when necessary for non-interactive elements
- Avoid positive tabindex values (disrupts natural tab order)

---

## 4. Interactive Elements

### Buttons vs Links
- **Buttons:** Actions (submit form, open modal, toggle state)
- **Links:** Navigation (go to URL, anchor within page)
- Never use `<div>` or `<span>` with click handlers for interactive purposes

### Buttons Checklist
- [ ] All buttons have accessible names (text content or aria-label)
- [ ] Disabled buttons use `disabled` attribute (not just visual styling)
- [ ] Loading states announced via `aria-busy="true"` or live region
- [ ] Icon buttons have text alternatives

### Cards as Interactive Elements
- If entire card is clickable:
  - Use `<article>` or `<div>` with `role="button"`
  - Add `tabindex="0"` and keyboard handlers (Enter/Space)
  - Or wrap only the actionable content in `<a>` or `<button>`

---

## 5. Semantic Structure

### Heading Hierarchy
- Only one `<h1>` per page
- Headings follow logical order (h1 -> h2 -> h3, no skipping)
- Dashboard sections should have descriptive headings

### Landmarks
- Use `<main>`, `<nav>`, `<aside>`, `<header>`, `<footer>` appropriately
- Dashboards benefit from `role="region"` with `aria-label` for card groups

### Lists
- Use `<ul>` / `<ol>` for grouped items
- Card grids can use `<ul>` with `<li>` containing each card

---

## 6. ARIA Best Practices

### When to Use ARIA
- Only when native HTML cannot convey the semantics
- Prefer native elements: `<button>` over `<div role="button">`

### Common Patterns for Dashboards

```tsx
// Card with status
<article aria-labelledby="card-title-1">
  <h3 id="card-title-1">Revenue</h3>
  <span aria-label="Status: Up 12%">+12%</span>
</article>

// Live region for dynamic updates
<div aria-live="polite" aria-atomic="true">
  {notificationMessage}
</div>

// Button with expanded state
<button aria-expanded="false" aria-controls="dropdown-menu">
  Options
</button>
```

---

## 7. Color Independence (WCAG 1.4.1)

### Requirements
- Information must not be conveyed by color alone
- Status indicators need additional cues (icons, patterns, text)

### Dashboard Specifics
- Error/success/warning states: Add icons + text, not just color
- Charts and graphs: Use patterns or labels in addition to color
- Data tables: Highlight rows with icons, not just background color

---

## 8. Keyboard Navigation

### Essential Shortcuts
- `Tab`: Navigate between interactive elements
- `Enter/Space`: Activate buttons and links
- `Escape`: Close modals, dropdowns, tooltips
- `Arrow keys`: Navigate within components (menus, tabs, grids)

### Dashboard Card Grid
- Consider implementing arrow key navigation between cards
- Use `roving tabindex` pattern for complex widgets

### Testing Method
1. Unplug mouse
2. Navigate entire dashboard using only keyboard
3. Verify all interactive elements are reachable and operable

---

## 9. Screen Reader Testing

### Recommended Testing
- **macOS:** VoiceOver (Cmd+F5)
- **Windows:** NVDA (free) or JAWS
- **Browser:** Chrome DevTools Accessibility panel

### What to Verify
- All content announced in logical order
- Images and icons have appropriate alternatives
- Interactive elements announce role and state
- Dynamic content updates are announced

---

## 10. Pre-Launch Checklist Summary

| Category | Test | Pass Criteria |
|----------|------|---------------|
| Contrast | Text on backgrounds | 4.5:1 (normal), 3:1 (large) |
| Contrast | Icons and graphics | 3:1 minimum |
| Alt Text | Informative images | Descriptive alt present |
| Alt Text | Decorative elements | aria-hidden="true" or alt="" |
| Focus | Visible indicator | All interactive elements |
| Focus | Tab order | Logical sequence |
| Keyboard | All functionality | Operable without mouse |
| Semantics | Heading hierarchy | No skipped levels |
| Semantics | Button/link usage | Correct element types |
| ARIA | Labels present | Where native HTML insufficient |
| Color | Not sole indicator | Icons/text accompany color |

---

## 11. Automated Testing Recommendations

### CI/CD Integration
```bash
# axe-core CLI
npm install -g @axe-core/cli
axe http://localhost:3000/dashboard --tags wcag2aa

# Pa11y
npm install -g pa11y
pa11y http://localhost:3000/dashboard

# Lighthouse CI
lighthouse http://localhost:3000/dashboard --only-categories=accessibility
```

### React-Specific Tools
- eslint-plugin-jsx-a11y: Static analysis for accessibility issues
- @axe-core/react: Runtime accessibility auditing in development

---

## Conclusion

For a dashboard launch, prioritize:
1. Contrast ratios for all text and icons
2. Visible focus states for all interactive elements
3. Alternative text for all icons conveying meaning
4. Keyboard navigability for the entire interface
5. Automated testing integration for ongoing compliance

---

*Generated: 2026-03-08 | Baseline Review (No Skill)*
