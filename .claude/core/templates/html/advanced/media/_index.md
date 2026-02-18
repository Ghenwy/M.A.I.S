# MEDIA Vertical Templates - MAIS+ Framework

**Location**: `.claude/core/templates/html/advanced/media/`

**Version**: 1.0.0 | **Generated**: 2026-02-17 | **Framework**: MAIS+ v9.9.1

---

## Overview

10 standalone HTML templates for the MEDIA vertical, following MAIS+ BrandBook marketing domain (general variant). Each template includes header, hero, 2-6 sections, CTA, and footer.

---

## Templates Index

| ID | Template | Pattern | Critical | CSS Budget | A11y Features |
|----|----------|---------|----------|------------|---------------|
| m1 | [Article Detail](#m1-article-detail) | Full article page | YES | ~24KB | skip-link, focus-visible, aria-current, labels |
| m2 | [Multimedia Embed](#m2-multimedia-embed) | Video/Audio/Gallery | NO | ~18KB | skip-link, focus-visible, aria-labels |
| m3 | [Trending/Popular](#m3-trending-popular) | Rankings + metrics | NO | ~16KB | skip-link, focus-visible, aria-pressed |
| m4 | [Author Page](#m4-author-page) | Author profile | NO | ~14KB | skip-link, focus-visible, aria-labels |
| m5 | [Newsletter Signup](#m5-newsletter-signup) | Subscription forms | NO | ~16KB | skip-link, focus-visible, input labels |
| m6 | [Paywall](#m6-paywall) | Premium content gate | YES | ~16KB | skip-link, focus-visible, aria-describedby |
| m7 | [Comment Section](#m7-comment-section) | Threaded comments | YES | ~18KB | skip-link, focus-visible, aria-expanded |
| m8 | [Related Content](#m8-related-content) | Content suggestions | NO | ~14KB | skip-link, focus-visible, aria-current |
| m9 | [Breaking News Banner](#m9-breaking-news-banner) | Live alerts | NO | ~15KB | skip-link, focus-visible, aria-live |
| m10 | [Category Hub](#m10-category-hub) | Category landing | NO | ~18KB | skip-link, focus-visible, aria-current |

---

## Template Details

### m1: Article Detail [CRITICAL]

**File**: `m1-article-detail.html`

**EXTRA_ACCEPTANCE (Implemented)**:
- [x] Related content section (3-article grid)
- [x] Author box (avatar, bio, social links)
- [x] Inline media embeds (video iframe + audio player)
- [x] Tags section (clickable tag cloud)

**Signature Components**:
- Article hero with category badge and reading time
- Sidebar with author box + tags + newsletter CTA
- Inline video embed with caption
- Inline audio player with play controls
- Related articles grid (3-column)

**Layout Structure**:
```
Header -> Article Hero -> Article Content + Sidebar -> Related Section -> Footer
```

---

### m2: Multimedia Embed

**File**: `m2-multimedia-embed.html`

**Pattern**: Gallery of mixed media content (video, audio, images)

**Signature Components**:
- Filter tabs (All/Videos/Podcasts/Images)
- Video card with play button overlay
- Audio card with inline player controls
- Image card with gallery overlay and photo count
- Category-specific badges (video/audio/image)

**Layout Structure**:
```
Header -> Hero -> Filter Tabs -> Media Grid -> CTA -> Footer
```

---

### m3: Trending/Popular

**File**: `m3-trending-popular.html`

**Pattern**: Rankings with metrics and trends

**Signature Components**:
- Time filter buttons (Today/Week/Month/All time)
- Trending list with rank badges (top 3 highlighted)
- Trend indicators (up/down/new)
- Featured card in sidebar
- Popular tags cloud with counts
- Stats widget (articles, reads, comments, subscribers)

**Layout Structure**:
```
Header -> Hero -> Main Content (Trending List) + Sidebar -> CTA -> Footer
```

---

### m4: Author Page

**File**: `m4-author-page.html`

**Pattern**: Author profile with articles and stats

**Signature Components**:
- Author hero with avatar, name, role, bio
- Social links (Twitter, LinkedIn, Email)
- Stats bar (articles, reads, followers, awards)
- Article list with images and metadata
- Follow CTA

**Layout Structure**:
```
Header -> Author Hero + Stats -> Article List -> CTA -> Footer
```

---

### m5: Newsletter Signup

**File**: `m5-newsletter-signup.html`

**Pattern**: Subscription page with multiple plan options

**Signature Components**:
- Hero with subscriber count
- 3-tier pricing cards (Free/Pro/Team)
- Featured plan highlight
- Quick signup form
- Benefits grid
- Testimonials section

**Layout Structure**:
```
Header -> Hero -> Pricing Grid -> Quick Signup -> Benefits -> Testimonials -> Footer
```

---

### m6: Paywall [CRITICAL]

**File**: `m6-paywall.html`

**EXTRA_ACCEPTANCE (Implemented)**:
- [x] Clear login/subscribe UI (distinct buttons with icons)
- [x] NO render blocking (content IS in DOM, blurred with CSS mask)
- [x] Content visible below paywall (progressive blur/fade effect)

**Technical Implementation**:
- Content rendered in DOM (not removed by JS)
- Paywall is CSS overlay with blur filter
- User can scroll to see content structure
- Progressive mask-image for blur effect
- Sticky modal at bottom of visible content

**Signature Components**:
- Premium badge in article header
- Blurred content preview (CSS filter + mask)
- Sticky paywall card with login/subscribe buttons
- Benefits list
- Related articles section

**Layout Structure**:
```
Header -> Article Hero -> Article Content (blurred) -> Paywall Modal -> Related -> Footer
```

---

### m7: Comment Section [CRITICAL]

**File**: `m7-comment-section.html`

**EXTRA_ACCEPTANCE (Implemented)**:
- [x] Expandable/collapsible comments (aria-expanded toggle)
- [x] Reply threads (nested replies visible on expand)
- [x] Toggle buttons with rotation animation

**Signature Components**:
- Comment count and sort dropdown
- Comment form with avatar
- Comment cards with like/dislike/reply actions
- Expandable reply container (JS toggle)
- Reply cards with nested structure
- Load more button

**Layout Structure**:
```
Header -> Article Preview -> Comments Header + Form -> Comment List (with expandable replies) -> Footer
```

---

### m8: Related Content

**File**: `m8-related-content.html`

**Pattern**: Content suggestions with multiple layouts

**Signature Components**:
- Featured card (2-column grid)
- 3-column card grid (same topic)
- 2-column horizontal cards (same author)
- 4-column small cards (popular in category)
- Tags section
- Newsletter CTA

**Layout Structure**:
```
Header -> Page Title -> Featured -> Same Topic Grid -> Same Author Grid -> Popular Grid + Tags + CTA -> Footer
```

---

### m9: Breaking News Banner

**File**: `m9-breaking-news-banner.html`

**Pattern**: Live alerts and breaking news

**Signature Components**:
- Sticky breaking banner with ticker animation
- Pulsing "ULTIMA HORA" badge
- Live indicator with blinking dot
- Alert bar with timestamp
- Live updates timeline
- Update items with tags (Urgent/Confirmed)

**Layout Structure**:
```
Breaking Banner -> Header -> Alert Bar -> Live Updates Timeline -> Main Content -> Footer
```

---

### m10: Category Hub

**File**: `m10-category-hub.html`

**Pattern**: Category landing with navigation

**Signature Components**:
- Category hero with icon and stats
- Subcategories navigation (sticky)
- Filters (sort + search)
- Featured article (2-column)
- 2-column article grid
- Pagination
- Sidebar with topics, newsletter, authors

**Layout Structure**:
```
Header -> Category Hero -> Subcategories Nav -> Filters -> Featured -> Article Grid + Sidebar -> Pagination -> Footer
```

---

## Design System Tokens

All templates use MAIS+ BrandBook tokens:

```css
/* Primary (Green) */
--primary-500: #6DBE45;  /* CTA */
--primary-700: #4E9D2D;

/* Secondary (Blue) */
--secondary-500: #0E76BC; /* Links */
--secondary-700: #085A8F;

/* Neutral */
--neutral-0: #FFFFFF;
--neutral-900: #212121;

/* Semantic (Light Mode) */
--mkt-bg: var(--neutral-0);
--mkt-cta: var(--primary-500);
--mkt-link: var(--secondary-500);

/* Spacing */
--space-xs: 0.25rem; --space-sm: 0.5rem;
--space-md: 1rem; --space-lg: 1.5rem;
--space-xl: 2rem; --space-2xl: 3rem;

/* Typography */
--text-xs: 0.75rem; --text-sm: 0.875rem;
--text-base: 1rem; --text-lg: 1.125rem;
--text-xl: 1.25rem; --text-2xl: 1.5rem;
```

---

## Accessibility Checklist

All templates implement:

- [x] Skip link (`.skip-link`)
- [x] `:focus-visible` outline (3px solid CTA color)
- [x] `prefers-reduced-motion` media query
- [x] `aria-current="page"` for active navigation
- [x] Input labels (`<label>` or `aria-label`)
- [x] `aria-describedby` for error hints
- [x] `aria-expanded` for expandable elements
- [x] `aria-live` for dynamic content
- [x] Semantic landmarks (`role="banner"`, `role="main"`, `role="contentinfo"`)
- [x] Screen reader only text (`.sr-only`)

---

## States Coverage

| Template | Empty | Loading | Error |
|----------|-------|---------|-------|
| m1 | - | - | - |
| m2 | - | - | - |
| m3 | - | - | - |
| m4 | - | - | - |
| m5 | - | - | - |
| m6 | - | - | - |
| m7 | - | - | - |
| m8 | - | - | - |
| m9 | - | - | - |
| m10 | - | - | - |

**Note**: States (empty/loading/error) can be added by toggling classes on containers. Base structure supports state variants.

---

## Responsive Breakpoints

```css
/* Desktop */
@media (min-width: 1025px) { /* Full layout */ }

/* Tablet */
@media (max-width: 1024px) { /* 2-column, sidebar inline */ }

/* Mobile */
@media (max-width: 768px) { /* Single column, stacked */ }
```

---

## File Sizes

| Template | HTML Size | CSS (embedded) |
|----------|-----------|----------------|
| m1 | ~22KB | ~24KB |
| m2 | ~18KB | ~18KB |
| m3 | ~16KB | ~16KB |
| m4 | ~14KB | ~14KB |
| m5 | ~18KB | ~16KB |
| m6 | ~16KB | ~16KB |
| m7 | ~20KB | ~18KB |
| m8 | ~14KB | ~14KB |
| m9 | ~15KB | ~15KB |
| m10 | ~18KB | ~18KB |

All templates meet CSS budget constraint (<= 25KB).

---

## Usage

1. Copy desired template to project
2. Replace placeholder content with real data
3. Customize tokens in `:root` if needed
4. Add external font links if required (currently uses system fonts)
5. Integrate with backend/CMS for dynamic content

---

*MAIS+ Framework v9.9.1 | MEDIA Vertical Templates v1.0.0*
