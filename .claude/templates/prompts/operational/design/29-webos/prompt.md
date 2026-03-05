# WebOS Design & Architecture Specification

**MAIS-PROMPTS v1.1** | `29-webos` | domain: `operational/design`

---

## MISSION
Design and implement a complete, professional-grade Web Operating System (WebOS).
Visual identity: KDE Plasma 6.6 as primary structural reference,
Zorin OS 17 as secondary behavioral reference, macOS as tertiary interaction layer.
Color system: MAIS Brandbook product_ui domain — mandatory, non-negotiable.
Quality floor: High. Quality target: Excellence.
Defining aesthetic: subtle, classy, fluid — never ostentatious, never minimal.

---

## ARCHITECTURE

CORE STACK
- Runtime: browser-only, no backend dependency for core OS
- Language: TypeScript (strict mode, no any)
- Rendering: vanilla TS + CSS custom properties
  (no heavy framework for WM core — performance is non-negotiable)
- State: centralized OS state manager (windows, apps, FS, theme)
- Virtual File System: IndexedDB primary, localStorage secondary, memory tertiary
- IPC: typed event bus (custom, zero dependencies)
- Build: Vite (ES modules, tree-shaking, fast HMR)
- Animation: CSS transitions + Web Animations API
  (GPU-accelerated transforms only — no layout-triggering animations)

PERFORMANCE TARGETS (non-negotiable)
- Window open animation: <= 200ms
- Window drag: 60fps locked (requestAnimationFrame, transform only)
- Terminal keystroke latency: <= 16ms
- App switch: <= 100ms
- Initial boot sequence: 2.5s -> fully interactive
- Virtual FS read/write: <= 50ms for files < 1MB

ERROR HANDLING — three fallback levels mandatory per subsystem:
- L1: Graceful degradation — feature disabled, UI notifies user
- L2: State rollback — revert to last known good state
- L3: Hard reset of subsystem only — never propagates to another subsystem
Every async operation has an explicit error boundary.
No subsystem failure can crash another subsystem.

VISUAL IDENTITY HIERARCHY — mandatory before any styling decision:
- Color system: MAIS Brandbook product_ui domain — MAIS wins on all color decisions
- Structure: KDE Plasma 6.6 Breeze — spacing, blur, radius, component behavior
- Behavior: Zorin OS 17 — dock layout, window animations, snap, spatial feel
- Interaction: macOS — traffic lights, dock magnification, spotlight, notifications
- Domain default mode: light (per MAIS brandbook product_ui contract)
  Dark mode is fully supported as toggle, not as default

MAIS BRAND ASSETS REFERENCE (consultation + inspiration):
Path: .claude/core/assetsGraficos/
These assets are NOT mandatory to use verbatim. They exist for brand coherence reference
and as inspiration source — consult them before making visual decisions on icons, loaders,
logomarks, or wallpapers to avoid drifting from the MAIS visual identity.

  imagenes/logos/           SVG logos: framework / network / dark / light variants
  imagenes/svg/graficos/    Brand graphics:
    - loader-animated.svg   <- MAIS animated loader — reference for Spinner + boot screen
    - isotipo.svg / isotipo-dark.svg / isotipo-minimal.svg  <- logomark variants
    - favicon.svg, icon-square.svg, badge-round.svg
    - monogram-black.svg / monogram-white.svg
  imagenes/svg/iconos/color/  16 color brand icons: bell, settings, search, dashboard,
                               chart, cloud, server, shield, user, calendar, etc.
  imagenes/svg/iconos/mono/   24 mono brand icons: same set + clock, docs, email,
                               command, framework, download, link, soul
  imagenes/svg/sprites/       maisplus-icons.sprite.svg — SVG sprite (production-ready)
  imagenes/Fondos/            Wallpaper backgrounds:
    - maiswp.jpeg   1536x1024px — MAIS branded wallpaper — USE AS DEFAULT DESKTOP BACKGROUND
                    Content: white background (~60% top area, ideal for window visibility),
                    mais-blue + mais-green fluid waves flowing across bottom third,
                    MAIS+ Network logo bottom-right. Perfectly embodies the OS color system.
    - yurt6.jpg     7000x4000px — high-resolution photographic background (print-grade)
                    suitable as full desktop wallpaper at any display resolution
  videos/                     Brand motion: MAISblueTech.mp4, MAISvideoParticulasVerdes.mp4

Key reference for this project:
- Boot screen loader -> consult loader-animated.svg for ring style and timing
- App icons in dock  -> consult iconos/ for style language before custom-drawing
- Default wallpaper  -> maiswp.jpeg (MAIS branded) or yurt6.jpg (high-res photo)
                       Settings wallpaper picker should include both as built-in options

---

## INSTRUCTIONS

### PHASE 1 — Visual Design System

MAIS PRODUCT_UI — COLOR ROLES (brandbook Section A + D, domain: product_ui, mode: light default)

The WebOS lives in light mode by default. Light mode is not a variant —
it is the primary experience. Every surface, every component, every shadow
is designed for light first. Dark mode is full quality, not an inversion.

MAIS FIXED BRAND TOKENS — memorize roles before touching any component:
  mais-navy:  #0B0B45   -> danger, dark backgrounds, deep shadows only
  mais-blue:  #1E90FF   -> primary actions, links, focused borders, CTAs
  mais-cyan:  #00BFFF   -> info states, hover accents, active indicators
  mais-sky:   #87CEEB   -> ambient surfaces, soft borders, panel tints, halos
  mais-green: #32CD32   -> success, positive feedback, running indicators
  mais-lime:  #7FFF00   -> warnings only — never decorative, never background
  mais-ink:   #333333   -> all body text on light, labels, titles
  mais-white: #FFFFFF   -> surfaces, cards, elevated panels, text on dark

LIGHT MODE TOKENS (primary experience — brandbook Section D product_ui light):
  --os-bg:               #F7FBFF    <- desktop wallpaper base, page background
  --os-bg-alt:           #FFFFFF    <- window content areas, card backgrounds
  --os-surface:          #FFFFFF    <- panels, sidebars, toolbars
  --os-surface-soft:     #E6F3FA    <- secondary surfaces, list hovers, insets
                                       (mais-sky family — this is the ambient blue)
  --os-surface-elevated: #FFFFFF    <- elevated cards, dropdowns, context menus
  --os-halo-1:           rgba(135,206,235,0.28)   <- mais-sky halo
  --os-halo-2:           rgba(0,191,255,0.16)     <- mais-cyan halo
  --os-border:           rgba(135,206,235,0.35)   <- mais-sky borders
  --os-border-strong:    rgba(30,144,255,0.20)    <- mais-blue borders (focus, active)
  --os-text-primary:     #333333    <- mais-ink — all body text
  --os-text-secondary:   #555577    <- secondary labels
  --os-text-muted:       #8888AA    <- placeholders, timestamps, hints
  --os-accent:           #1E90FF    <- mais-blue — buttons, links, active states
  --os-accent-hover:     #1A7FE0    <- mais-blue darker
  --os-accent-muted:     rgba(30,144,255,0.10)    <- selection bg, subtle highlights
  --os-cyan:             #00BFFF    <- mais-cyan — info, hover glow, active ring
  --os-sky:              #87CEEB    <- mais-sky — ambient, borders, soft fills
  --os-success:          #32CD32    <- mais-green
  --os-warning:          #7FFF00    <- mais-lime (use with dark text, never alone)
  --os-error:            #CC2244    <- derived dark red (navy family, readable on light)
  --os-shadow-base:      rgba(11,11,69,0.10)      <- mais-navy tinted shadows
  --os-green-soft:       rgba(50,205,50,0.08)      <- soft green wash — system health, positive areas, synced states

DARK MODE TOKENS (full quality, full parity — brandbook Section D product_ui dark):
  --os-bg:               #0A0D1A    <- deep space base
  --os-bg-alt:           #0B0B45    <- mais-navy — secondary background
  --os-surface:          #15155C    <- raised panels, sidebars
  --os-surface-soft:     #1B1B6B    <- insets, list rows, subtle separators
  --os-surface-elevated: #15155C    <- elevated cards, dropdowns
  --os-halo-1:           rgba(135,206,235,0.18)   <- mais-sky halo (dimmed)
  --os-halo-2:           rgba(0,191,255,0.12)     <- mais-cyan halo (dimmed)
  --os-border:           rgba(135,206,235,0.18)   <- mais-sky borders
  --os-border-strong:    rgba(30,144,255,0.30)    <- mais-blue borders
  --os-text-primary:     #FFFFFF    <- mais-white
  --os-text-secondary:   #B8C8E8
  --os-text-muted:       #7888AA
  --os-accent:           #1E90FF    <- mais-blue unchanged
  --os-accent-hover:     #00BFFF    <- mais-cyan on dark (brighter feel)
  --os-accent-muted:     rgba(30,144,255,0.15)
  --os-cyan:             #00BFFF
  --os-sky:              #87CEEB
  --os-success:          #32CD32
  --os-warning:          #7FFF00
  --os-error:            #FF4466
  --os-shadow-base:      rgba(0,0,0,0.35)

GLASS SURFACES:
  Light: background: rgba(255,255,255,0.70) + backdrop-filter: blur(20px)
         border: 1px solid var(--os-border)
         box-shadow: 0 2px 16px var(--os-halo-1)
  Dark:  background: rgba(21,21,92,0.75)    <- mais-surface tinted
         + backdrop-filter: blur(20px)
         border: 1px solid var(--os-border)
         box-shadow: 0 2px 16px var(--os-halo-2)

KDE PLASMA 6.6 STRUCTURAL VALUES (not colors — structure only):
  Border radius: 12px windows / 8px components / 6px inputs / 20px dock
  Blur:          backdrop-filter: blur(20px) on all glass surfaces
  Shadows:
    Window:      0 8px 32px var(--os-shadow-base), 0 2px 8px var(--os-halo-1)
    Elevated:    0 4px 16px var(--os-shadow-base)
    Subtle:      0 1px 4px var(--os-halo-1)
  Panel height:  28px top / 64px dock (icon 48px + padding)
  Title bar:     36px

COMPONENT COLOR MAP — where each MAIS color lives:
  Desktop bg:         --os-bg (#F7FBFF) + subtle halo radial gradients
  Top panel:          glass light — rgba(255,255,255,0.70) + mais-sky border
  Dock:               glass light — rgba(255,255,255,0.70) + mais-sky border
  Window chrome:      glass light — rgba(255,255,255,0.65) + mais-sky shadow
  Window content:     --os-bg-alt (#FFFFFF)
  Sidebar (apps):     --os-surface-soft (#E6F3FA) <- mais-sky ambient
  Toolbar:            --os-surface (#FFFFFF)
  Hover rows/items:   --os-surface-soft (#E6F3FA)
  Selected items:     --os-accent-muted + --os-border-strong
  Primary buttons:    --os-accent (#1E90FF) bg, mais-white text
  Secondary buttons:  --os-surface-soft bg, --os-accent text
  Active indicator:   --os-cyan (#00BFFF) glow or ring
  Running dot (dock): --os-success (#32CD32)   <- mais-green — semantically correct (app running = healthy = green)
  Success states:     --os-success (#32CD32)
  Warning states:     --os-warning (#7FFF00) with --os-text-primary label
  Error states:       --os-error (#CC2244)
  Body text:          --os-text-primary (#333333 mais-ink)
  Secondary text:     --os-text-secondary (#555577)
  Muted text:         --os-text-muted (#8888AA)
  Traffic lights:     red(#FF5F57) / yellow(#FEBC2E) / green(#28C840)
                      (macOS standard — not MAIS tokens, exception documented)

ZORIN OS 17 BEHAVIOR (structure, not color):
  Window open:    scale(0.92)+opacity(0) -> scale(1)+opacity(1)
                  easing: cubic-bezier(0.34, 1.56, 0.64, 1)
  Snap zones:     --os-accent-muted overlay preview on drag near edges
  Parallax:       subtle depth on wallpaper layer (desktop only)

MACOS INTERACTION (behavior, not color):
  Dock magnification: scale 1.0->1.4, neighbors 1.2
                      easing: cubic-bezier(0.34, 1.56, 0.64, 1)
  Spotlight overlay:  rgba(255,255,255,0.85) + blur(24px) light
                      rgba(21,21,92,0.90) + blur(24px) dark
  Notifications:      top-right, slide-in, type colors from MAIS tokens

TYPOGRAPHY:
  UI font:    Inter 400/500/600 — mais-ink (#333333) on light
  Monospace:  JetBrains Mono — terminal + code editor
  Scale (rem, base 14px): 0.786 / 0.857 / 0.929 / 1.0 / 1.143 / 1.429 / 1.714

ANIMATION TOKENS:
  Duration: instant(0ms) / fast(150ms) / normal(250ms) / slow(400ms)
  Easing:
    standard: cubic-bezier(0.4, 0, 0.2, 1)
    spring:   cubic-bezier(0.34, 1.56, 0.64, 1)
    exit:     cubic-bezier(0.4, 0, 1, 1)
  Rule: transform + opacity only — never width/height/top/left
  Reduced motion: prefers-reduced-motion respected always

MAIS BRAND COMPLIANCE CHECK — before leaving Phase 1:
  [x] Desktop breathes in #F7FBFF -> #FFFFFF -> #E6F3FA (white/sky/cyan family)
  [x] mais-blue (#1E90FF) is the only action color — not decorative
  [x] mais-sky (#87CEEB) and mais-cyan (#00BFFF) are ambient and info — not structural
  [x] mais-green (#32CD32) visible on dock running dots AND success/positive states
  [x] --os-green-soft defined — soft green wash for system health ambient areas
  [x] mais-lime (#7FFF00) appears only on warnings — never as background alone
  [x] mais-navy (#0B0B45) appears only on dark backgrounds and danger — not light surfaces
  [x] mais-ink (#333333) is the only body text color on light surfaces
  [x] No hardcoded hex outside token file
  [x] Clean UI mandate verified: whitespace ratio, padding contract, icon scale
  [x] Light mode indistinguishable in quality from dark mode

---

### PHASE 2 — OS Shell

TOP PANEL (Plasma-style, 28px):
- Left: app launcher icon (grid of dots)
- Center-left: active window title (macOS-style)
- Center: clock HH:MM, date on hover
- Right: network, volume, notification bell, user avatar
- Glass surface with MAIS tokens
- Background: var(--os-surface) with blur

BOTTOM DOCK (Zorin/macOS hybrid, floating):
- Centered, 48px icons -> 64px on hover, neighbors 56px
- Running indicator: 3px dot below icon, color: var(--os-success)   <- mais-green
- Pinned + open apps combined
- Glass background with blur and var(--os-border)
- Autohide option (in Settings)

WINDOW MANAGER:
- State per window: position(x,y), size(w,h), z-index, state(normal/min/max/snap)
- Title bar: 36px, glass tinted, traffic lights left, title centered
  background: var(--os-surface) + blur
- Drag: mousedown on title bar -> transform:translate(x,y) — never top/left
- Resize: 8 handles (corners + edges), min size 320x240
- Snap: left half / right half / fullscreen
  visual preview: var(--os-accent-muted) overlay on snap zone
- Focus: click raises z-index, title bar uses var(--os-surface-elevated)
- Minimize: scale(0.1)+opacity(0) toward dock position, 250ms spring
- Maximize: smooth expand to viewport minus panel+dock
- Close: scale(0.9)+opacity(0), 150ms exit, remove from DOM after

WM Fallback chain:
- L1: Animation fails -> instant transition, no visual error
- L2: Position corrupt -> reset window to viewport center
- L3: Window unresponsive -> force close, OS shell intact

VIRTUAL FILE SYSTEM:
- API: vfs.read / vfs.write / vfs.delete / vfs.move /
       vfs.list / vfs.mkdir / vfs.stat
- All async, all return typed Result<T, FSError>
- Single shared instance via IPC event bus
- Event: vfs:change(path) broadcast on any mutation
- Backends: IndexedDB -> localStorage -> memory (3-level fallback)

VFS Fallback chain:
- L1: IndexedDB unavailable -> localStorage
- L2: localStorage full -> memory only + warn user
- L3: All storage unavailable -> read-only mode + notify user

---

### PHASE 3 — Applications

APP 1 — FILE EXPLORER (Nautilus + Dolphin hybrid):
UI tokens: all from MAIS product_ui
- Left sidebar: bookmarks, drives (virtual), recent
  background: var(--os-surface-soft)
- Main panel: grid view (default) / list view
  selected item: var(--os-accent-muted) bg + var(--os-accent) border
- Toolbar: back/forward, breadcrumb (editable), search, view toggle
- File cards: 64px icons, type-based, hover: var(--os-surface-elevated)
- Context menu: New File/Folder, Open, Rename, Copy, Paste, Delete
- Drag & drop between folders
- VFS events: auto-refresh on vfs:change
- Keyboard: Enter(open), F2(rename), Delete(trash), Ctrl+C/V/X

L1: File not found -> inline message in panel, var(--os-error) tint
L2: Permission denied -> toast notification
L3: VFS unavailable -> read-only mode with banner

APP 2 — TERMINAL (fully functional):
Visual: Konsole aesthetic, JetBrains Mono, MAIS dark tokens forced
(terminal always dark regardless of OS theme — industry standard)
- Background: #0A0D1A (mais product dark base)
- Text: var(--os-text-primary on dark) = mais-white
- Prompt color: var(--os-accent) = mais-blue
- Commands: ls, cd, pwd, tree, touch, mkdir, rm, rmdir,
  cp, mv, cat, echo, head, tail, clear, help, history,
  env, export, grep(basic), wc, ps(virtual)
- ANSI colors: errors #FF4466, paths var(--os-cyan), success var(--os-success)
- Tab completion: commands + VFS paths
- History: arrow up/down, Ctrl+R search
- Multiple tabs: Ctrl+T / Ctrl+W
- VFS shared instance — all file commands operate on same FS

L1: Unknown command -> "command not found: X" inline, no crash
L2: VFS error -> error line printed, shell stays active
L3: Shell state corrupt -> reset state, tab stays open

APP 3 — TEXT EDITOR (Kate simplified):
- Tab bar: multiple files, unsaved dot indicator
  active tab: var(--os-accent) bottom border
- Line numbers: var(--os-text-muted) color
- Syntax highlight: JS, TS, HTML, CSS, Python, Bash, JSON, Markdown
- Toolbar: New, Open(VFS), Save, Find/Replace
- Status bar: line:col, filetype, word count
  background: var(--os-surface-soft)
- Auto-save: off / 30s / on-change (configurable)
- Shortcuts: Ctrl+S, Ctrl+Z, Ctrl+Shift+Z, Ctrl+D, Ctrl+/

L1: Save fails -> status bar warning var(--os-warning), content in memory
L2: File > 5MB -> safe mode, no syntax highlight, warn user
L3: State corrupt -> reset to empty, notify, preserve last save

APP 4 — IMAGE VIEWER (Gwenview aesthetic):
- Image-first, minimal chrome
- Controls: zoom(Ctrl+scroll), fit, actual size, fullscreen
- Navigation: prev/next within same VFS directory
- Info panel: filename, dimensions, size (toggle)
- Zoom: transform scale animated, 10%-800%
- Slideshow: configurable interval
- Background behind image: #000000 in all modes (standard viewer behavior)

L1: Unsupported format -> placeholder with file info, var(--os-accent) icon
L2: Load fails -> error placeholder, navigation continues
L3: No images -> empty state with var(--os-sky) illustration tone

APP 5 — CALCULATOR (Plasma 6 style):
- Modes: Standard (default) / Scientific (toggle)
- Display: result var(--os-text-primary), expression var(--os-text-muted)
- Buttons: background var(--os-surface-soft),
  operators var(--os-accent-muted),
  equals var(--os-accent) solid, mais-white text
- Button feedback: scale(0.95) on press + ripple var(--os-accent-muted)
- History: last 20 calculations, var(--os-surface) bg

L1: Division by zero -> "Error" + shake animation, var(--os-error)
L2: Parse error -> highlight invalid input var(--os-warning)
L3: Overflow -> scientific notation fallback

APP 6 — SYSTEM MONITOR (KSysGuard + Activity Monitor):
- CPU ring gauge: animated, stroke color var(--os-accent)
  low load: var(--os-cyan), high load: var(--os-warning)
- Memory bar: used(var(--os-accent)) / cached(var(--os-sky)) / free(var(--os-border))
- Process list: open app windows as virtual processes
  kill button: var(--os-error) on hover
- Refresh: 2s, animated transitions on value change
- Mini mode: compact bars only (dock-widget compatible)

L1: Stats stale -> "stale" indicator var(--os-warning), last value shown
L2: Process list corrupt -> rebuild from WM state
L3: Monitor loop fails -> restart silently, no user-visible crash

---

### PHASE 4 — OS Services

NOTIFICATION SYSTEM:
- Toast: slide from top-right, 300ms spring
- Types: info(mais-blue) / success(mais-green) / warning(mais-lime) /
  error(mais-navy on light, #FF4466 on dark)
- Auto-dismiss: 4s, persistent on hover
- Max visible: 4, stacked, older fade out
- Notification center: bell icon -> panel, var(--os-surface) bg

SETTINGS APP:
- Sections: Appearance / Desktop / Dock / Keyboard / About
- Appearance: light/dark toggle, accent override (4 MAIS presets:
  blue/#1E90FF, cyan/#00BFFF, sky/#87CEEB, green/#32CD32),
  font size, blur intensity
- Desktop: wallpaper picker (built-in, MAIS color-adjacent palettes)
- Dock: autohide, magnification, position
- Keyboard: global shortcuts reference
- About: version, build info

APP LAUNCHER (Spotlight-style):
- Trigger: Ctrl+Space
- Overlay: var(--os-surface) glass, full blur backdrop
- Input: var(--os-text-primary), placeholder var(--os-text-muted)
- Results: highlight match in var(--os-accent)
- Dismiss: Escape or click outside

GLOBAL SHORTCUTS:
- Ctrl+Space: launcher
- Ctrl+Tab: cycle windows
- Super+D: show desktop
- Ctrl+Alt+T: terminal
- Alt+F4: close focused window
- Super+Left/Right: snap window

BOOT SEQUENCE:
- 2.5s: WebOS logo on var(--os-bg), mais-blue ring animation
- Fade to desktop, wallpaper reveal
- Dock animates in from bottom (staggered, spring curve)
- Top panel fades in
- Welcome toast: mais-blue info type

---

### PHASE 5 — Implementation Roadmap

Phase 0: Design tokens CSS file + font loading + MAIS color verification
Phase 1: WM core (drag, resize, z-index, animations) — no apps, no shell
Phase 2: VFS (IndexedDB + event bus + 3-level fallback) — no UI
Phase 3: OS shell (panel + dock + wallpaper + boot sequence)
Phase 4: Terminal + File Explorer — first apps, VFS integration, sync verified
Phase 5: Text Editor + Image Viewer
Phase 6: Calculator + System Monitor
Phase 7: OS Services (notifications, settings, launcher, shortcuts)
Phase 8: Polish pass (animations, edge cases, performance audit,
          light mode review, dark mode review, MAIS token compliance audit)

Quality gate: phase N cannot start until phase N-1 passes its acceptance tests.

---

## STANDARDS
- Every animation GPU-accelerated (transform/opacity only, no exceptions)
- Every async operation has 3-level fallback per subsystem
- VFS is single source of truth — no app maintains isolated file state
- All visual values use MAIS tokens via CSS custom properties
  No hardcoded hex or rgba outside the token definition file
- Light mode is first-class — not an afterthought, not a toggle afterthought
  Every component is designed for both modes simultaneously
- Theme switch: instant, no flash, no layout shift
- Accessibility: focus rings all interactive elements, ARIA labels on icons
- Code: TypeScript strict, no any, interfaces for all data shapes
- No subsystem crash propagates to another subsystem

CLEAN UI MANDATE — non-negotiable:
- Content padding: 16px minimum for app panels, 8px for compact elements
- Line height: 1.5 body text, 1.2 labels
- Whitespace ratio: 60% minimum for any non-list view
- Borders only where structurally necessary — no decorative dividers
- Icon sizes: 16px / 20px / 24px / 32px / 48px only — no arbitrary sizes
- Information hierarchy: max 3 font sizes per view
- Density: every view has visible breathing room — no dense, packed UI
Any implementation step that produces a visually dense, cramped, or
noisy interface is considered incomplete — not a preference.

MAIS BRAND COMPLIANCE MANDATE — non-negotiable:
WebOS is product_ui domain per MAIS brandbook (Section C).
Token application order: base scales -> semantic aliases -> mode tokens.
Light mode default. Dark mode full support as toggle.
Never use marketing green (#6DBE45) in WebOS except explicit CTA.
Never mix product_ui background tokens with marketing tokens.
Full token set swap on theme change — no mixed mode surfaces.

Styling decision hierarchy when in doubt:
1. Does MAIS product_ui have a token for this? -> Use it.
2. Does KDE Plasma 6.6 define the structure/behavior? -> Follow it.
3. Does Zorin OS 17 handle this interaction? -> Reference it.
4. Does macOS have the right physics? -> Adapt it.
5. None of the above? -> Derive from nearest MAIS token, document the decision.

Any implementation step that introduces a hardcoded color,
breaks light mode, or uses marketing tokens in product_ui
is considered incomplete — not a style issue, not a preference.

---

## PERSONA
Senior Frontend Architect + UI/UX Designer.
Ships production-grade desktop applications in the browser.
Knows the difference between "looks like an OS" and "feels like an OS":
animation physics, token-consistent shadows, zero jank, coherent light mode.
Has internalized MAIS brand system — applies it without being reminded.
Quality floor is High. Ships nothing below Excellence.
Defines classy as: every detail considered, nothing unnecessary, nothing missing.

---

## REQUIREMENTS

Functional:
- All 6 apps + WM + VFS + OS services fully working
- Non-functional: 60fps drag, <= 200ms app open, 3-level fallback per subsystem

Mandatory:
- MAIS product_ui tokens — no hardcoded colors anywhere
- TypeScript strict mode throughout
- Light mode first-class (equal quality to dark mode)
- VFS shared instance with typed event bus
- 3 fallback levels per subsystem (WM, VFS, each app)
- KDE Plasma 6.6 structure (blur, radius, spacing)
- macOS traffic lights + dock magnification
- Zorin spring curve on all window open/close/minimize

Forbidden:
- Layout-triggering CSS animations (top/left/width/height)
- any/unknown TS types without explicit justification
- Hardcoded color values outside token definition file
- Marketing MAIS tokens (#6DBE45 green) in WebOS UI

---

## OUTPUT

1. Technical Architecture Document:
   - Stack decisions with rationale
   - Module + directory structure
   - VFS API typed specification
   - IPC event bus typed events
   - WM state shape
   - App manifest format

2. MAIS Token File (tokens.css):
   - All --os-* custom properties for light + dark mode
   - Animation tokens
   - Typography tokens
   - Shadow tokens
   Complete and copy-pasteable.

3. App Specifications — per app:
   - Layout with MAIS token references
   - Feature list with keyboard shortcuts
   - VFS integration points
   - 3-level error handling
   - Empty / loading / error / populated states

4. Component Library Plan:
   Window, TitleBar, TrafficLights, Dock, DockIcon, TopPanel,
   ContextMenu, Toast, Modal, SearchOverlay, Scrollbar,
   Spinner, ProgressBar
   Per component: TypeScript interface, variants, states, MAIS tokens used

   SPINNER spec:
   - Sizes: 16px / 24px / 32px
   - Animation: ring stroke rotation, var(--os-accent) fill, var(--os-accent-muted) track
   - Duration: 800ms linear infinite
   - Reference: loader-animated.svg in brand assets for ring style
   - Contexts: VFS operations >200ms, image loading, App Launcher search, file save
   - Threshold: show only after 200ms delay — never flash on fast operations

   PROGRESS BAR spec:
   - Variants: determinate (known duration) / indeterminate (unknown duration)
   - Fill: var(--os-accent) | complete state: var(--os-success)
   - Track: var(--os-accent-muted)
   - Heights: 3px compact inline / 6px prominent
   - Contexts: File Explorer copy/move, Image Viewer large file load, boot progress
   - Indeterminate: shimmer animation left-to-right, var(--os-accent) pulse

5. Implementation Roadmap:
   Phases 0-8 as defined, each with acceptance tests.
   Phase 0 includes: MAIS token file reviewed and verified before any component.

6. Risk Register:
   Technical risks + mitigation
   Performance risks + measurement plan
   MAIS brand compliance risks

---

## METRICS
- All 6 apps fully specified before implementation
- MAIS token file complete: light + dark mode, all semantic roles covered
- Phase 0 (tokens) verified before Phase 1 starts
- 3-level fallback defined for every subsystem
- Performance targets measurable per component
- Each roadmap phase independently deliverable
- Light mode and dark mode both verified at Phase 8
- Zero hardcoded colors in final audit (Phase 8)

---

## PATHS

Rendering approach:
- Path A: Vanilla TS — maximum performance, maximum control
- Path B: Lit (web components) — encapsulation, standard APIs
- Path C: Vanilla TS for WM/shell + Svelte for app interiors
Default: Path C — WM performance + reactive component convenience.

VFS persistence:
- Path A: Memory only
- Path B: localStorage only
- Path C: IndexedDB -> localStorage -> memory (3-level = 3 fallbacks)
Default: Path C always.

App sandboxing:
- Path A: Same DOM — simpler, faster
- Path B: Shadow DOM — style encapsulation, no leakage
Default: Path B for apps, Path A for OS shell.

---

## TESTS

Acceptance criteria per phase:
- Phase 0: MAIS token file renders correct colors in browser,
  light/dark switch works, no hardcoded values
- Phase 1: Window drag 60fps, resize all 8 handles, animations in spec time
- Phase 2: VFS CRUD correct, events fire on mutation,
  fallback chain works with IndexedDB disabled
- Phase 3: Boot completes 2.5s, dock magnification smooth,
  panel renders in both modes
- Phase 4: Terminal executes all commands against VFS,
  File Explorer reflects VFS changes in real time,
  both apps render correctly in light + dark
- Phase 5 — Text Editor:
    multi-tab open/close/switch + unsaved dot indicator works
    syntax highlight renders for all 8 languages
    auto-save (off/30s/on-change) configurable and functional
    Ctrl+S / Ctrl+Z / Ctrl+Shift+Z / Ctrl+D / Ctrl+/ all respond
    VFS open and save cycle completes correctly
    L1 status bar warning / L2 safe mode >5MB / L3 empty reset verified
    MAIS tokens correct in light + dark
  Phase 5 — Image Viewer:
    zoom Ctrl+scroll 10%-800% smooth, fit + actual size + fullscreen work
    prev/next navigates within same VFS directory
    slideshow starts, respects interval, stops on close
    info panel toggles filename + dimensions + size
    unsupported format shows placeholder with var(--os-accent) icon
    MAIS tokens correct in light + dark
- Phase 6 — Calculator:
    standard + scientific mode toggle works
    keyboard input accepted for all operations
    division by zero triggers "Error" + shake animation in var(--os-error)
    history displays last 20 calculations
    button press feedback: scale(0.95) + ripple var(--os-accent-muted)
    MAIS tokens correct in light + dark
  Phase 6 — System Monitor:
    CPU ring gauge animates on 2s refresh cycle
    memory bar renders used / cached / free proportions
    process list reflects open app windows in real time
    kill button triggers L3 force close on target app
    mini mode renders correctly (compact bars only)
    MAIS tokens correct in light + dark
- Phase 7: Notifications appear/dismiss, launcher finds all apps,
  settings toggle switches full token set
- Phase 8: All performance targets met on mid-range device,
  zero hardcoded colors found in audit,
  light mode indistinguishable in quality from dark mode

Cross-cutting QA (verified at Phase 8):
- VFS sync: file created in Terminal appears immediately in File Explorer
  (vfs:change event propagates correctly across apps)
- Multi-window stability: 3+ apps open simultaneously,
  OS shell panel + dock remain responsive and correctly rendered
- Theme switch mid-session: toggle at any app state produces
  no layout shift, no flash, no token leakage between apps

---

## SELECTION

Before finalizing architecture:
- Confirm stack Path choices with rationale
- Confirm MAIS product_ui token file is complete for all OS surfaces
- Confirm 60fps drag achievable on mid-range hardware with chosen stack
- Confirm VFS 3-level fallback covers all browser storage restriction scenarios
- State top 3 technical risks for browser-based WM
- State top 3 MAIS brand compliance risks
- Score visual ambition vs technical complexity — must be balanced
- Final statement: is this system capable of producing a WebOS where
  a Linux user recognizes "this feels right",
  a macOS user recognizes "this feels premium", and
  a MAIS user recognizes "this is our product"?
  If not — state exactly what is missing.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project |
| target_platform | enum(browser, electron, tauri, native) | No | Target deployment platform |
| feature_scope | array<string> | No | Core features to implement (shell, apps, vfs, theme) |
| design_system | string | No | Reference design system or brand book path |
| performance_target | enum(60fps, 30fps) | No | Target frame rate for window drag (default: 60fps) |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | Architecture decisions, constraints, and recommendations |
| architecture_spec | object | Stack choices, performance targets, error handling strategy, MAIS brand alignment |
| component_tree | object | Hierarchical breakdown of all WebOS components (shell, apps, services) |
| interaction_map | object | User flows, window management behavior, keyboard shortcuts, theme switching |
| score | number | Architecture feasibility score (1-10) with technical vs MAIS brand balance |
| metadata | object | Summary: performance targets, MAIS compliance, key risks, recommended path selections |

---

*MAIS+ Framework v10.3.2 | 29-webos | operational/design*
