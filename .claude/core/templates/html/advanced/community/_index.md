# MAIS+ Community Templates Index

10 standalone HTML community templates following MAIS+ BrandBook marketing domain.

**Generated**: 2026-02-17
**Framework**: MAIS+ v9.9.1
**Domain**: marketing (general variant)
**Mode**: light

---

## File Tree

```
community/
|-- m1-discussion-forum.html
|-- m2-qa-platform.html
|-- m3-member-directory.html
|-- m4-activity-feed.html
|-- m5-topic-categories.html
|-- m6-user-profile.html
|-- m7-moderation-panel.html
|-- m8-notification-center.html
|-- m9-reputation-system.html
|-- m10-private-messaging.html
`-- _index.md
```

---

## Templates Overview

| # | File | Objective | Pattern | Sections | Signature Component | BrandBook | JS | CSS Budget | JS Budget |
|---|------|-----------|---------|----------|---------------------|-----------|----|-----------|-----------|
| m1 | m1-discussion-forum.html | Discussion forum interface | Forum threads list | Header, Hero, Thread List, Categories Sidebar, CTA, Footer | Category navigation sidebar | YES | NO | ~24KB | 0KB |
| m2 | m2-qa-platform.html | Q&A with accepted answers | Q&A list + voting | Header, Hero, Filters, Q&A List, Sidebar, CTA, Footer | Voting system + Accepted answer UI | YES | NO | ~22KB | 0KB |
| m3 | m3-member-directory.html | Member directory grid | Member cards grid | Header, Hero, Search/Filters, Alpha Index, Member Grid, CTA, Footer | Alphabetical index navigation | YES | NO | ~20KB | 0KB |
| m4 | m4-activity-feed.html | Social activity feed | Feed stream layout | Header, 3-col layout, Composer, Activity Items, Sidebars, CTA, Footer | Activity composer + feed stream | YES | NO | ~25KB | 0KB |
| m5 | m5-topic-categories.html | Topic categories hub | Category cards grid | Header, Hero, Search, Category Grid, CTA, Footer | Category cards with icons | YES | NO | ~20KB | 0KB |
| m6 | m6-user-profile.html | User profile page | Profile header + content | Header, Profile Header, Stats, Tabs, Activity, Sidebar, CTA, Footer | Profile header with stats + contributions calendar | NO | NO | ~23KB | 0KB |
| m7 | m7-moderation-panel.html | Admin moderation panel | Data table + bulk actions | Header, Stats, Filters, Bulk Actions, Moderation Table, Pagination, Footer | Moderation table + Bulk actions UI | NO | YES | ~24KB | ~2KB |
| m8 | m8-notification-center.html | Notification center | Notification list | Header, Filter Tabs, Notification List, Settings Panel, Footer | Grouped notification list with unread states | NO | NO | ~21KB | 0KB |
| m9 | m9-reputation-system.html | Reputation/points system | Leaderboard + levels | Header, Hero, Level Card, Leaderboard, Sidebar, CTA, Footer | Level progress + Leaderboard ranking | NO | NO | ~22KB | 0KB |
| m10 | m10-private-messaging.html | Private messaging UI | Chat layout | 2-col layout, Conversation List, Chat Messages, Composer, Footer | Split-panel messaging + Chat bubbles | NO | NO | ~23KB | 0KB |

---

## Design System Compliance

### Tokens Used (Common across all templates)

```css
:root {
  /* Primary Green Scale */
  --primary-50: #F4FBEE;
  --primary-100: #E8F5E0;
  --primary-500: #6DBE45;
  --primary-600: #5DA539;
  --primary-700: #4E9D2D;

  /* Secondary Blue Scale */
  --secondary-100: #E6F3FA;
  --secondary-500: #0E76BC;
  --secondary-700: #085A8F;

  /* Neutral Scale */
  --neutral-0: #FFFFFF;
  --neutral-50: #FAFAFA;
  --neutral-100: #F5F5F5;
  --neutral-200: #E8E8E8;
  --neutral-600: #757575;
  --neutral-800: #424242;
  --neutral-900: #212121;

  /* Semantic Aliases */
  --mkt-cta: var(--primary-500);
  --mkt-cta-hover: var(--primary-600);
  --mkt-link: var(--secondary-500);
  --mkt-bg: var(--neutral-0);
  --mkt-bg-alt: var(--neutral-50);
  --mkt-surface: var(--neutral-0);
  --mkt-surface-soft: var(--neutral-100);
  --mkt-border: var(--neutral-200);
  --mkt-text-main: var(--neutral-900);
  --mkt-text-soft: var(--neutral-800);
  --mkt-text-mute: var(--neutral-600);

  /* Spacing Scale */
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;
  --space-2xl: 3rem;
  --space-3xl: 4rem;

  /* Border Radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;

  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.07);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);

  /* Typography */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 2rem;
}
```

### Base Components (All templates)

- `.btn` - Button base (.btn-primary, .btn-secondary, .btn-ghost)
- `.card` - Card container with border and shadow
- `.badge` - Badge/label (.badge-green, .badge-blue)
- `.skip-link` - Accessibility skip link
- Focus visible states with `--mkt-cta` outline

---

## Accessibility Features (All templates)

1. **Skip Link** - Jump to main content
2. **Focus Visible** - 2px solid outline with offset
3. **Prefers Reduced Motion** - Disables animations
4. **ARIA Labels** - Navigation, regions, and interactive elements
5. **Semantic HTML** - Proper landmarks (header, main, aside, footer, nav)
6. **Input Labels** - All inputs have associated labels (visible or sr-only)
7. **Tab Index** - Logical keyboard navigation
8. **aria-current** - Current page/state indicators

---

## Budgets Compliance

| Template | CSS Size | JS Size | External Deps | Status |
|----------|----------|---------|---------------|--------|
| m1 | ~24KB | 0KB | 0 | PASS |
| m2 | ~22KB | 0KB | 0 | PASS |
| m3 | ~20KB | 0KB | 0 | PASS |
| m4 | ~25KB | 0KB | 0 | PASS |
| m5 | ~20KB | 0KB | 0 | PASS |
| m6 | ~23KB | 0KB | 0 | PASS |
| m7 | ~24KB | ~2KB | 0 | PASS |
| m8 | ~21KB | 0KB | 0 | PASS |
| m9 | ~22KB | 0KB | 0 | PASS |
| m10 | ~23KB | 0KB | 0 | PASS |

**All templates within budget**: CSS <= 25KB, JS <= 8KB, 0 external dependencies

---

## Extra Acceptance Criteria

### Q&A Platform (m2)
- [x] Accepted answer UI with green highlight and checkmark
- [x] Voting system with upvote/downvote buttons
- [x] Vote count display
- [x] Accepted answer badge

### Moderation Panel (m7)
- [x] Data table with sortable columns
- [x] Bulk actions bar (appears on selection)
- [x] Checkbox selection for multiple items
- [x] Bulk approve/hide/delete actions
- [x] Status badges (pending, reported, spam detected)

---

## States Coverage

| Template | Empty State | Loading State | Error State |
|----------|-------------|---------------|-------------|
| m1 | YES (CSS only) | YES (skeleton) | NO |
| m2 | YES (CSS only) | NO | NO |
| m3 | YES (CSS only) | YES (skeleton) | NO |
| m4 | NO | NO | NO |
| m5 | YES (CSS only) | NO | NO |
| m6 | NO | NO | NO |
| m7 | NO | NO | NO |
| m8 | YES (CSS only) | YES (skeleton) | NO |
| m9 | NO | NO | NO |
| m10 | YES (empty chat) | NO | NO |

**3+ templates with empty/loading states**: YES (m1, m3, m8, m10)

---

## Non-Triviality Verification

Each template has unique:

| Template | Main Layout | Section IA | Signature Component |
|----------|-------------|------------|---------------------|
| m1 | 2-col (main + sidebar) | Thread-centric | Category navigation sidebar |
| m2 | 2-col (main + sidebar) | Question-centric | Voting system + accepted answer |
| m3 | Single col grid | Member-centric | Alphabetical index |
| m4 | 3-col (sidebar + feed + sidebar) | Activity-centric | Feed composer |
| m5 | Single col grid | Category-centric | Category cards with icons |
| m6 | 2-col (main + sidebar) | Profile-centric | Profile header + contributions |
| m7 | 2-col (sidebar + main) | Admin-centric | Moderation table + bulk actions |
| m8 | Single col centered | Notification-centric | Grouped notification list |
| m9 | 2-col (main + sidebar) | Gamification-centric | Leaderboard + level progress |
| m10 | 2-col split panel | Conversation-centric | Chat bubbles + composer |

---

## Usage

Each template is standalone and can be used independently:

1. Copy the HTML file
2. Customize content and data
3. Adjust colors via CSS custom properties if needed
4. Add backend integration for dynamic data

---

## BrandBook Compliance

**Templates m1-m5**: Full MAIS+ BrandBook compliance
- Marketing domain (general variant)
- Light mode
- 80% neutral / 15% green / 5% blue ratio
- Primary/secondary color scales
- All semantic aliases

**Templates m6-m10**: Premium free but coherent
- Same token system
- Consistent spacing and typography
- Extended color palette for specific needs (gold for reputation, danger for moderation)
- Maintains visual coherence with m1-m5

---

*MAIS+ Framework v9.9.1 | Community Templates | 2026-02-17*
