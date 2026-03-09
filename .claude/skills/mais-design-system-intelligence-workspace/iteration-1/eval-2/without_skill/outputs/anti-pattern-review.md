# UI/UX Anti-Pattern Review Guide for React Components

## Executive Summary

This guide covers common UI/UX anti-patterns that should be checked before code review. Focus areas: glassmorphism issues, touch targets, animation performance, and accessibility.

---

## 1. Glassmorphism Anti-Patterns

### Invisible Glassmorphism Problem

**Issue:** Glassmorphism with `backdrop-filter: blur()` becomes invisible or broken in certain contexts.

**Anti-Patterns to Check:**

```css
/* BAD: No fallback, invisible on unsupported browsers */
.glass-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
}

/* BAD: No contrast, text unreadable */
.glass-card {
  backdrop-filter: blur(5px);
  background: rgba(0, 0, 0, 0.05);
  color: white; /* Invisible on light backgrounds */
}
```

**Best Practices:**

- Always provide solid fallback for unsupported browsers
- Ensure minimum contrast ratio of 4.5:1 (WCAG AA)
- Add semi-transparent background layer for text readability
- Test on Firefox (partial support) and Safari (full support)

**Checklist:**

- [ ] Fallback background color defined
- [ ] Text contrast verified against glass background
- [ ] `@supports (backdrop-filter: blur())` used for progressive enhancement
- [ ] Border or shadow added for edge definition

---

## 2. Touch Target Anti-Patterns

### Minimum Touch Target Size

**Issue:** Touch targets smaller than 44x44px cause usability problems on mobile.

**Anti-Patterns:**

```jsx
// BAD: Inline icon button with tiny hit area
<button onClick={handleClick}>
  <Icon size={16} />
</button>

// BAD: Dense list items with small tap areas
<li onClick={selectItem} style={{ padding: '4px' }}>
  {item.name}
</li>

// BAD: Close button too small
<button className="close-btn" style={{ width: 20, height: 20 }}>X</button>
```

**Best Practices:**

```jsx
// GOOD: Minimum 44x44px touch target
<button
  onClick={handleClick}
  style={{ minWidth: 44, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
>
  <Icon size={16} />
</button>

// GOOD: Using padding to expand hit area
<button className="icon-btn">
  <span className="hit-area">  {/* 44x44 with absolute positioning */}
    <Icon size={16} />
  </span>
</button>
```

**WCAG 2.1 Success Criterion 2.5.5 (AAA):** Target size minimum 44x44 CSS pixels.

**Checklist:**

- [ ] All interactive elements >= 44x44px
- [ ] Adequate spacing between touch targets (min 8px)
- [ ] Icon-only buttons have visible or aria-label
- [ ] Link text has sufficient click area

---

## 3. Reflow-Causing Animations

### Layout Thrashing Animations

**Issue:** Animating properties that trigger layout recalculation causes janky performance.

**Anti-Patterns:**

```css
/* BAD: Animating layout properties */
.card {
  transition: width 0.3s, height 0.3s, left 0.3s, top 0.3s;
}

/* BAD: Animating margin/padding */
.modal {
  animation: slide-in 0.3s;
}
@keyframes slide-in {
  from { margin-left: -100%; }
  to { margin-left: 0; }
}

/* BAD: Triggering reflow on every frame */
.list-item:hover {
  width: 120%;  /* Causes sibling reflow */
}
```

**Properties that Cause Reflow:**

- width, height
- padding, margin
- top, left, right, bottom
- font-size, line-height
- float, clear
- display, position (to some extent)

**Best Practices:**

```css
/* GOOD: Use transform and opacity (compositor-only) */
.card {
  transition: transform 0.3s, opacity 0.3s;
}
.card:hover {
  transform: scale(1.05) translateX(10px);
}

/* GOOD: Animate with transform for movement */
.modal {
  animation: slide-in 0.3s;
}
@keyframes slide-in {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}
```

**Compositor-Safe Properties:**

- transform (translate, scale, rotate)
- opacity
- filter (use sparingly)

**Checklist:**

- [ ] No width/height animation (use scale instead)
- [ ] No top/left animation (use translate instead)
- [ ] No margin/padding animation (use translate instead)
- [ ] `will-change` used sparingly for known animated elements

---

## 4. Additional Common Anti-Patterns

### 4.1 Color Contrast Issues

| Text Type | Minimum Ratio | Target Ratio |
|-----------|---------------|--------------|
| Normal text | 4.5:1 (AA) | 7:1 (AAA) |
| Large text (18px+) | 3:1 (AA) | 4.5:1 (AAA) |
| UI components | 3:1 | 3:1 |

**Anti-Pattern:** Low contrast placeholder text, disabled states, or labels.

### 4.2 Animation Accessibility

**Anti-Patterns:**

- Animations that cannot be disabled
- Auto-playing animations longer than 5 seconds
- Flashing content (more than 3 flashes/second)

**Best Practice:**

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 4.3 Focus Management

**Anti-Patterns:**

- Removing focus outline without replacement
- Non-interactive elements with click handlers
- Incorrect tab order

**Best Practice:**

```css
/* GOOD: Custom focus indicator */
button:focus-visible {
  outline: 2px solid var(--focus-color);
  outline-offset: 2px;
}
```

### 4.4 Z-Index Chaos

**Anti-Patterns:**

- Random high z-index values (9999, 99999)
- Multiple stacking contexts without hierarchy

**Best Practice:** Define z-index scale:

```css
:root {
  --z-dropdown: 100;
  --z-sticky: 200;
  --z-modal-backdrop: 300;
  --z-modal: 400;
  --z-popover: 500;
  --z-tooltip: 600;
}
```

---

## 5. React-Specific Anti-Patterns

### 5.1 Inline Styles in Animations

```jsx
// BAD: Creating new object on every render
<div style={{ transform: `translateX(${offset}px)` }} />

// GOOD: Use CSS custom properties
<div style={{ '--offset': `${offset}px` }} className="animated-div" />
```

```css
.animated-div {
  transform: translateX(var(--offset));
}
```

### 5.2 Animation State in Render

```jsx
// BAD: Animation state causes re-renders
const [animationProgress, setAnimationProgress] = useState(0);

// GOOD: Use ref for animation values
const progressRef = useRef(0);
useEffect(() => {
  let frame;
  const animate = () => {
    progressRef.current += 0.01;
    // Update DOM directly or via CSS custom property
    frame = requestAnimationFrame(animate);
  };
  frame = requestAnimationFrame(animate);
  return () => cancelAnimationFrame(frame);
}, []);
```

---

## 6. Pre-Review Checklist Summary

### Glassmorphism

- [ ] Fallback background for unsupported browsers
- [ ] Text contrast >= 4.5:1
- [ ] Visible borders/edges for definition

### Touch Targets

- [ ] All interactive elements >= 44x44px
- [ ] 8px minimum spacing between targets
- [ ] Icon buttons have aria-label

### Animations

- [ ] Only transform/opacity animated
- [ ] `prefers-reduced-motion` respected
- [ ] No layout-thrashing properties

### Accessibility

- [ ] Focus indicators present
- [ ] Color contrast meets WCAG AA
- [ ] No motion-triggered seizures

### Performance

- [ ] No inline style objects in hot paths
- [ ] Animation state uses refs, not state
- [ ] `will-change` used sparingly

---

## 7. Quick Reference: Properties to Avoid in Animations

| Property | Reflow | Repaint | Compositor | Alternative |
|----------|--------|---------|------------|-------------|
| width/height | YES | YES | NO | transform: scale() |
| top/left | YES | NO | NO | transform: translate() |
| margin | YES | YES | NO | transform: translate() |
| padding | YES | YES | NO | transform: scale() + adjust |
| border-width | YES | YES | NO | transform + box-shadow |
| opacity | NO | NO | YES | (safe to animate) |
| transform | NO | NO | YES | (safe to animate) |
| filter | NO | NO | YES* | (use sparingly) |

*filter may cause repaint depending on browser

---

## References

- WCAG 2.1 Guidelines
- Google Web Fundamentals: Animations
- MDN: CSS transform performance
- React Documentation: Animation best practices

---

*Generated: 2026-03-08 | Baseline evaluation (no skill used)*
