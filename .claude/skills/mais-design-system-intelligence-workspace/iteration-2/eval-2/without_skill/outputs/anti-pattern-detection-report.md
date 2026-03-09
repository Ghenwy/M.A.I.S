# Anti-Pattern Detection Report - React Component UI/UX Review

**Review Date**: 2026-03-09
**Reviewer**: Claude Code (General Knowledge Assessment)
**Component**: Hypothetical React Component (No file provided)
**Scope**: Glassmorphism, Touch Targets, Animation Reflows

---

## Executive Summary

No actual component was provided for review. This report serves as a **detection checklist and template** for common UI/UX anti-patterns. Apply these criteria during code review to identify issues early.

---

## 1. Glassmorphism Visibility Anti-Patterns

### Critical Issues to Detect

| Anti-Pattern | Description | Detection Method |
|--------------|-------------|------------------|
| **Low contrast backgrounds** | Glassmorphism over low-contrast images makes content unreadable | Check `backdrop-filter: blur()` combined with alpha backgrounds on varied backgrounds |
| **Missing fallback** | No solid color fallback for browsers without backdrop-filter support | Look for `@supports (backdrop-filter: blur())` or alternative styling |
| **Text legibility failure** | White text on glassmorphism without shadow/contrast | Verify text-shadow or background contrast ratio >= 4.5:1 (WCAG AA) |
| **Z-index layering issues** | Glassmorphism panels obscured or overlapping incorrectly | Check stacking context and z-index hierarchy |
| **Performance on blur** | Heavy blur values (>20px) causing GPU strain | Flag `blur(30px)` or higher, recommend max 16-20px |

### Code Smells to Search

```css
/* RED FLAG: No fallback, no contrast guarantee */
.glass-card {
  background: rgba(255, 255, 255, 0.1); /* Too transparent */
  backdrop-filter: blur(40px); /* Too heavy */
  /* Missing: text-shadow, border, solid fallback */
}

/* GOOD: Proper implementation */
.glass-card {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}
@supports not (backdrop-filter: blur()) {
  .glass-card {
    background: rgba(255, 255, 255, 0.95); /* Solid fallback */
  }
}
```

---

## 2. Touch Target Anti-Patterns

### Critical Issues to Detect

| Anti-Pattern | Description | WCAG/Material Guidelines |
|--------------|-------------|--------------------------|
| **Targets < 44x44px** | Interactive elements too small for touch | Material Design minimum: 48x48px (WCAG 2.5.5) |
| **Insufficient spacing** | Touch targets too close together | Minimum 8px gap between targets |
| **Icon-only buttons** | Small icons without expanded hit area | Use padding or ::before/::after pseudo-elements |
| **Inline links in dense text** | Links hard to tap in paragraph text | Consider block-level treatment or larger tap area |
| **Custom radio/checkbox** | Native inputs replaced without sizing check | Ensure custom controls meet 44x44 minimum |

### Code Smells to Search

```jsx
// RED FLAG: Touch target too small
<button className="icon-btn" style={{ width: 24, height: 24 }}>
  <Icon name="close" size={16} />
</button>

// GOOD: Proper touch target with visible hit area
<button
  className="icon-btn"
  style={{ width: 48, height: 48, padding: 12 }}
  aria-label="Close"
>
  <Icon name="close" size={24} />
</button>

// RED FLAG: Links in mobile context without spacing
<a href="/help" className="text-link">Help</a>
<small className="text-xs text-gray-400"> (tap here)</small>

// GOOD: Mobile-friendly link with adequate target
<a
  href="/help"
  className="inline-flex items-center px-2 py-3 min-h-[44px]"
>
  Help
</a>
```

### Automated Check Commands

```bash
# Check for small button/icon dimensions in CSS
grep -rE "width:\s*[0-9]{1,2}px" --include="*.css" |
  grep -E "(button|icon|link|clickable)"

# Check for inline style violations in JSX
grep -rE "width:\s*[0-9]{1,2}" --include="*.tsx" --include="*.jsx"
```

---

## 3. Animation Reflow Anti-Patterns

### Critical Issues to Detect

| Anti-Pattern | Description | Performance Impact |
|--------------|-------------|-------------------|
| **Animating layout properties** | Animating width, height, top, left triggers full reflow | Use transform: translate/scale instead |
| **Box-shadow animation** | Expensive paint operations on every frame | Use opacity or transform with pseudo-element |
| **Margin/padding animation** | Causes reflow of entire document flow | Animate transform instead |
| **Border-width animation** | Triggers layout recalculation | Use border-color or opacity instead |
| **Continuous animation on mobile** | Infinite animations drain battery | Use prefers-reduced-motion, pause when hidden |

### Code Smells to Search

```jsx
// RED FLAG: Animating layout properties
.card {
  transition: width 0.3s, height 0.3s, margin 0.3s; /* CAUSES REFLOW */
}
.card:hover {
  width: 320px; /* CAUSES REFLOW */
  margin-left: 10px; /* CAUSES REFLOW */
}

// GOOD: GPU-accelerated transforms only
.card {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: transform; /* Hint for GPU layering */
}
.card:hover {
  transform: scale(1.05) translateY(-4px);
}

// RED FLAG: Box-shadow animation
.button {
  transition: box-shadow 0.3s; /* EXPENSIVE PAINT */
}

// GOOD: Pseudo-element with opacity
.button::after {
  content: '';
  position: absolute;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  opacity: 0;
  transition: opacity 0.3s;
}
.button:hover::after {
  opacity: 1;
}
```

### Performance Audit Commands

```javascript
// Chrome DevTools: Identify forced reflows
// Run in Console during interaction
let reflows = 0;
const originalOffset = Object.getOwnPropertyDescriptor(
  Element.prototype, 'offsetWidth'
).get;
Object.defineProperty(Element.prototype, 'offsetWidth', {
  get() { reflows++; return originalOffset.call(this); }
});
// Interact with component, then check: console.log(reflows);

// Check for layout thrashing patterns in code
// Search for sequential reads/writes in animation loops
```

---

## 4. Additional Anti-Patterns Checklist

### Responsive Design

- [ ] Fixed pixel values without clamp/min/max for fluid scaling
- [ ] Media queries that only target specific devices (use breakpoints)
- [ ] Horizontal scroll on mobile (overflow-x not handled)
- [ ] Font sizes below 16px causing iOS zoom on focus

### Accessibility

- [ ] Focus states missing or invisible
- [ ] Color-only differentiation (no icon/text fallback)
- [ ] Motion sensitivity not respected (no prefers-reduced-motion)
- [ ] Skip links missing for keyboard navigation

### Performance

- [ ] Large images without lazy loading
- [ ] Unoptimized animations running in background tabs
- [ ] Inline styles causing recalc on every render
- [ ] Heavy blur/filter effects on large areas

---

## 5. Recommended Tools for Detection

| Tool | Purpose | Integration |
|------|---------|-------------|
| **axe DevTools** | Accessibility violations | Browser extension, CI |
| **Lighthouse** | Performance + Accessibility | Chrome DevTools, CLI |
| **eslint-plugin-jsx-a11y** | Static a11y analysis | Pre-commit, CI |
| **stylelint** | CSS anti-patterns | Pre-commit, CI |
| **React DevTools Profiler** | Runtime performance | Browser extension |

---

## 6. Review Checklist Summary

### Before Code Review - Run These Checks

1. **Visual regression test** with various backgrounds (solid, gradient, image)
2. **Touch target audit** on mobile viewport (Chrome device mode)
3. **Performance profile** during animations (Chrome Performance tab)
4. **Accessibility scan** with axe or Lighthouse
5. **Reduced motion test** (prefers-reduced-motion: reduce)

### Acceptable Thresholds

| Metric | Threshold | Source |
|--------|-----------|--------|
| Touch target size | >= 44x44px | WCAG 2.5.5 |
| Color contrast ratio | >= 4.5:1 (text), 3:1 (UI) | WCAG AA |
| Animation FPS | >= 60fps (16.67ms/frame) | Chrome DevTools |
| Cumulative Layout Shift | < 0.1 | Web Vitals |
| First Input Delay | < 100ms | Web Vitals |

---

## Conclusion

This report provides a detection framework for common UI/UX anti-patterns. To perform an actual review:

1. Provide the specific React component file(s) to analyze
2. Run automated scans (Lighthouse, axe, eslint)
3. Manual test on various devices/browsers
4. Profile animations for performance regressions

**Status**: Template ready for application
**Next Steps**: Submit actual component code for detailed analysis

---

*Generated by Claude Code - General Knowledge Assessment*
*Framework: MAIS+ v10.3.2*
