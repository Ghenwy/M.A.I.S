# Anti-Pattern Detection Report

**Skill**: mais-design-system-intelligence v1.0
**Date**: 2026-03-09
**Scope**: Pre-code review UI/UX anti-pattern detection
**Component**: Hypothetical React component (no input file provided)

---

## Executive Summary

This report provides a comprehensive checklist for detecting common UI/UX anti-patterns in React components before code review. Use this as a systematic review guide.

---

## 1. GLASSMORPHISM INVISIBLE ANTI-PATTERN

### Detection Checklist

| Check | Status | Notes |
|-------|--------|-------|
| Glass surfaces visible in light mode | [ ] | Opacity >= 0.8 required |
| No `bg-white/10` on light backgrounds | [ ] | Use `bg-white/80` minimum |
| Glassmorphism has sufficient blur | [ ] | `backdrop-blur-md` or higher |
| Border visible on glass elements | [ ] | Add `border` with visible color |
| Tested in both light and dark modes | [ ] | Mandatory per Pre-Delivery Checklist |

### Code Patterns to Flag

```css
/* ANTI-PATTERN: Invisible in light mode */
.glass-bad {
  background: rgba(255, 255, 255, 0.1);  /* FAIL: Only 10% opacity */
}

/* CORRECT PATTERN */
.glass-good {
  background: rgba(255, 255, 255, 0.8);  /* PASS: 80% opacity */
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}
```

### Severity: HIGH
- Impact: Content unreadable in light mode
- Fix: Increase opacity to 0.8+ or provide solid fallback

---

## 2. TOUCH TARGETS ANTI-PATTERN

### Detection Checklist

| Check | Status | Notes |
|-------|--------|-------|
| All interactive elements >= 44x44px | [ ] | WCAG 2.1 minimum |
| Buttons have adequate padding | [ ] | `p-2.5` minimum (10px) |
| Icon-only buttons have explicit size | [ ] | `w-11 h-11` or equivalent |
| Links have sufficient click area | [ ] | Not just text width |
| Form inputs have adequate height | [ ] | Min 44px touch height |
| Mobile tested at 375px width | [ ] | Required for MVP+ scope |

### Code Patterns to Flag

```jsx
// ANTI-PATTERN: Touch target too small
<button className="w-8 h-8">  {/* FAIL: 32px < 44px */}
  <Icon />
</button>

// CORRECT PATTERN
<button className="w-11 h-11 p-2">  {/* PASS: 44px touch target */}
  <Icon className="w-6 h-6" />
</button>

// ANTI-PATTERN: Tiny icon button with no label
<IconButton size="sm">  {/* FAIL: Check actual rendered size */}
  <MenuIcon />
</IconButton>

// CORRECT PATTERN with aria-label
<button
  className="w-11 h-11 flex items-center justify-center"
  aria-label="Open menu"
>
  <MenuIcon className="w-6 h-6" />
</button>
```

### Quick Search Commands

```bash
# Find potentially small touch targets
rg "(w|h)-(8|10|20|28|32|36)" src/components/

# Find icon-only buttons (need aria-label)
rg "<button[^>]*>\\s*<[A-Z][a-zA-Z]*Icon" src/
```

### Severity: CRITICAL (Accessibility)
- Impact: WCAG 2.1 violation, unusable on touch devices
- Fix: Increase size or add padding

---

## 3. ANIMATIONS CAUSING REFLOW

### Detection Checklist

| Check | Status | Notes |
|-------|--------|-------|
| Animations use `transform` only | [ ] | translate, scale, rotate |
| Animations use `opacity` | [ ] | Safe property |
| No animated `width`/`height` | [ ] | Causes reflow |
| No animated `top`/`left`/`right`/`bottom` | [ ] | Causes reflow |
| No animated `padding`/`margin` | [ ] | Causes reflow |
| Duration in 150-400ms range | [ ] | Per animation guidelines |
| `prefers-reduced-motion` respected | [ ] | MANDATORY per A11y |

### Code Patterns to Flag

```css
/* ANTI-PATTERN: Causes reflow */
.animate-bad {
  animation: expand 0.3s ease;
}
@keyframes expand {
  from { width: 100px; }     /* FAIL: Triggers layout */
  to { width: 200px; }
}

/* ANTI-PATTERN: Causes reflow */
.slide-bad {
  transition: margin-left 0.3s;  /* FAIL: Triggers layout */
}

/* CORRECT PATTERN: GPU-accelerated */
.animate-good {
  animation: scale-in 0.3s ease;
  will-change: transform;
}
@keyframes scale-in {
  from { transform: scale(0.9); opacity: 0; }  /* PASS */
  to { transform: scale(1); opacity: 1; }
}

/* CORRECT PATTERN: Position with transform */
.slide-good {
  transition: transform 0.3s ease;  /* PASS */
}
.slide-good:hover {
  transform: translateX(10px);
}
```

### Reduced Motion Support

```css
/* MANDATORY: Respect user preference */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

```jsx
// React: Check preference via JS
const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

// Or with Tailwind
<div className="motion-reduce:transition-none">
```

### Severity: HIGH (Performance)
- Impact: Janky animations, poor UX, battery drain
- Fix: Use transform/opacity only

---

## 4. ADDITIONAL CRITICAL CHECKS

### Focus Visible

| Check | Status | Notes |
|-------|--------|-------|
| Focus ring present on all interactive | [ ] | `ring-2 ring-offset-2` |
| No `outline: none` without replacement | [ ] | Must have visible alternative |
| Focus order logical (Tab) | [ ] | DOM order matches visual |

```jsx
// ANTI-PATTERN: No focus indicator
<button className="outline-none">...</button>  {/* FAIL */}

// CORRECT PATTERN
<button className="focus:ring-2 focus:ring-mais-blue focus:ring-offset-2">
  ...
</button>
```

### Color Contrast

| Check | Status | Notes |
|-------|--------|-------|
| Text contrast >= 4.5:1 | [ ] | WCAG AA minimum |
| Large text contrast >= 3:1 | [ ] | 18px+ or 14px bold |
| Not relying on color alone | [ ] | Add icons/underlines |

```bash
# Quick check for potential contrast issues
rg "text-gray-[3-5]00|text-slate-[3-5]00" src/
```

### Layout Anti-Patterns

| Check | Status | Notes |
|-------|--------|-------|
| No horizontal scroll on mobile | [ ] | `overflow-x-hidden` where needed |
| Content not hidden behind fixed nav | [ ] | Add `pt-16` or equivalent |
| Z-index scale defined | [ ] | Use 10, 20, 30, 50, 100 |
| No z-index scattered values | [ ] | e.g., 999, 1001, 53 |

### Icon Consistency

| Check | Status | Notes |
|-------|--------|-------|
| SVG icons used (not emoji) | [ ] | Heroicons, Lucide, Phosphor |
| Consistent icon sizes | [ ] | `w-6 h-6` or `w-5 h-5` |
| Consistent stroke width | [ ] | 2px standard |
| Correct viewBox | [ ] | 24x24 or match design |

---

## 5. REACT-SPECIFIC ANTI-PATTERNS

### Hooks and Performance

| Check | Status | Notes |
|-------|--------|-------|
| `useMemo` for expensive calculations | [ ] | Prevent recalculation |
| `useCallback` for handlers to children | [ ] | Prevent re-renders |
| No unnecessary `useEffect` | [ ] | Prefer server state |
| Animations cleaned up on unmount | [ ] | No memory leaks |

```jsx
// ANTI-PATTERN: Animation not cleaned up
useEffect(() => {
  const id = setInterval(animate, 16);
  // FAIL: No cleanup
}, []);

// CORRECT PATTERN
useEffect(() => {
  const id = setInterval(animate, 16);
  return () => clearInterval(id);  // PASS
}, []);
```

### Component Structure

| Check | Status | Notes |
|-------|--------|-------|
| Component under 300 LOC | [ ] | Per Frontend Rules |
| Props under 18 total | [ ] | Group related props |
| Max 12 hooks per component | [ ] | Per React rules |
| No prop drilling beyond 4 levels | [ ] | Use Context |

---

## 6. QUICK REFERENCE: DETECTION COMMANDS

```bash
# Touch targets
rg "(w|h)-(8|10|20|28|32|36)" src/components/

# Emoji icons (anti-pattern)
rg "[\p{Emoji}]" src/app/

# Missing aria-labels
rg "<button[^>]*>\\s*<" src/ | grep -v "aria-label"

# Hardcoded animations without reduced motion
rg "animation:|transition:" src/ | grep -v "prefers-reduced-motion"

# Outline none without ring
rg "outline-none|outline: none" src/ | grep -v "ring"

# Z-index scattered values
rg "z-\[999\]|z-\[1001\]|z-\[53\]" src/
```

---

## 7. SEVERITY MATRIX

| Issue | Severity | Priority | Fix Time |
|-------|----------|----------|----------|
| Touch targets < 44px | CRITICAL | P0 | 5-15 min |
| No focus visible | CRITICAL | P0 | 5-10 min |
| Glassmorphism invisible | HIGH | P1 | 10-20 min |
| Animation reflow | HIGH | P1 | 15-30 min |
| No reduced motion support | HIGH | P1 | 5-10 min |
| Color contrast < 4.5:1 | HIGH | P1 | 10-20 min |
| Horizontal scroll mobile | MEDIUM | P2 | 10-30 min |
| Emoji icons | MEDIUM | P2 | 10-15 min |
| Inconsistent icon sizes | LOW | P3 | 10-20 min |

---

## 8. COMPLIANCE SCORE TEMPLATE

When reviewing a real component, calculate compliance:

```
Category              | Pass | Fail | Score
----------------------|------|------|-------
Accessibility (A11y)  |  /5  |  /5  |    %
Visual Quality        |  /5  |  /5  |    %
Responsive            |  /4  |  /4  |    %
Performance           |  /4  |  /4  |    %
----------------------|------|------|-------
TOTAL                 |  /18 |  /18 |    %
```

**Pass Threshold**: 85% minimum for Production scope
**A11y Threshold**: 100% (non-negotiable)

---

## Conclusion

This checklist covers the most common UI/UX anti-patterns found in React components:

1. **Glassmorphism invisible in light mode** - Use 80%+ opacity
2. **Touch targets too small** - Minimum 44x44px
3. **Animations causing reflow** - Use transform/opacity only
4. **Missing accessibility** - Focus, contrast, reduced motion
5. **Layout issues** - Horizontal scroll, z-index chaos

Apply this checklist systematically before code review to catch issues early.

---

*Generated by mais-design-system-intelligence v1.0 | MAIS+ Framework v10.3.2*
