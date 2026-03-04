# 04 - Component Library
## WebOS | MAIS+ Framework v10.3.2

---

## Overview

13 shared UI components for WebOS applications. All built with Svelte 5, TypeScript strict, and MAIS token styling.

---

## 1. Window Component

**Purpose**: Draggable/resizable application window container.

```typescript
interface WindowProps {
  id: string;                    // unique identifier
  title: string;                 // window title
  position: { x: number; y: number };
  size: { width: number; height: number };
  state: WindowState;            // 'normal' | 'minimized' | 'maximized' | 'fullscreen'
  minWidth?: number;             // default: 320
  minHeight?: number;            // default: 240
  maxWidth?: number;
  maxHeight?: number;
  isDraggable?: boolean;         // default: true
  isResizable?: boolean;         // default: true
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onResize?: (bounds: DOMRect) => void;
  onDrag?: (position: { x: number; y: number }) => void;
}

interface WindowEvents {
  close: void;
  minimize: void;
  maximize: void;
  restore: void;
  resize: DOMRect;
  drag: { x: number; y: number };
}
```

**Variants**:
- Standard (resizable + draggable)
- Fixed (non-resizable)
- Modal (centered, no drag/resize)

**States**:
- Default: --os-surface-raised background, --os-shadow-window
- Hover (title bar): --os-wash-neutral
- Focus: --os-border-focus ring
- Dragging: cursor grab, opacity 0.95
- Resizing: cursor resize-nwse (corner), will-change: none (no transform)

---

## 2. TitleBar Component

**Purpose**: Window title bar with traffic lights and custom controls.

```typescript
interface TitleBarProps {
  title: string;
  isDraggable?: boolean;         // default: true
  showTrafficLights?: boolean;   // default: true
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  actions?: Array<{
    icon: string;
    label: string;
    onClick: () => void;
  }>;
}

interface TitleBarEvents {
  close: void;
  minimize: void;
  maximize: void;
  actionClick: string; // action id
}
```

**Variants**:
- Standard (default)
- Compact (reduced height)
- Custom actions (right-side buttons)

**States**:
- Default: background --os-surface-soft, --os-height-titlebar (32px)
- Hover: --os-wash-neutral
- Active (dragging): opacity 0.9
- Focused: subtle glow var(--os-halo-focus)

---

## 3. TrafficLights Component

**Purpose**: macOS-style window controls.

```typescript
interface TrafficLightsProps {
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  isMaximized?: boolean;
  isDark?: boolean;             // color inversion for light/dark
}

interface TrafficLightsEvents {
  close: void;
  minimize: void;
  maximize: void;
}
```

**Colors** (macOS standard, NOT MAIS tokens - documented exception):
- Close: #FF5F57 (red)
- Minimize: #FEBC2E (yellow)
- Maximize: #28C840 (green)

**Note**: These colors are hardcoded per macOS convention and do not follow MAIS brand tokens. This is an intentional design choice to maintain OS familiarity.

**States**:
- Default: 12px circles, opacity 0.8
- Hover: opacity 1.0, slightly larger
- Active: slight scale(0.92)

---

## 4. Dock Component

**Purpose**: Bottom application launcher bar with auto-hide.

```typescript
interface DockProps {
  items: DockItem[];
  position?: 'bottom' | 'left' | 'right';  // default: 'bottom'
  autoHide?: boolean;                      // default: true
  onItemClick?: (appId: string) => void;
  onItemRightClick?: (appId: string) => void;
}

interface DockItem {
  appId: string;
  name: string;
  icon: string;               // SVG path
  isActive?: boolean;         // running
  badgeCount?: number;
}

interface DockEvents {
  itemClick: string;           // appId
  itemRightClick: string;      // appId
  toggle: void;
}
```

**Variants**:
- Standard (bottom, centered)
- Compact (mini icons)
- Vertical (left/right)

**States**:
- Default: --os-glass-dock, --os-height-dock (64px), elevated --os-shadow-dock
- Hover item: scale(1.15), badge shows
- Active: highlight ring var(--os-halo-accent)
- Auto-hide active: slide down/up animation

---

## 5. DockIcon Component

**Purpose**: Individual dock application icon.

```typescript
interface DockIconProps {
  appId: string;
  icon: string;                 // SVG
  label: string;
  isActive?: boolean;           // app running
  badgeCount?: number;
  size?: 'sm' | 'md' | 'lg';   // 32 | 48 | 64 (default: md)
  onClick?: () => void;
  onRightClick?: () => void;
}

interface DockIconEvents {
  click: void;
  rightClick: void;
}
```

**Variants**:
- With badge (badgeCount > 0)
- Active (running, highlight ring)
- Magnified (on hover, Dock zoom effect)

**States**:
- Default: --os-icon-dock (48px)
- Hover: scale(1.2), bounce animation --os-dock-bounce
- Active: ring var(--os-halo-accent)
- Dragging: opacity 0.8, scale(0.9)

---

## 6. TopPanel Component

**Purpose**: System menu bar equivalent (clock, tray, app menu).

```typescript
interface TopPanelProps {
  clock?: {
    show: boolean;
    format?: '12h' | '24h';
  };
  trayItems?: TrayItem[];
  appMenu?: MenuItem[];
  onAppMenuClick?: (itemId: string) => void;
}

interface TrayItem {
  id: string;
  icon: string;
  label: string;
  onClick?: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  submenu?: MenuItem[];
  onClick?: () => void;
}

interface TopPanelEvents {
  menuClick: string;           // itemId
  trayClick: string;           // trayItemId
}
```

**Variants**:
- Standard (clock + tray + menu)
- Compact (clock + menu)
- Full (all elements)

**States**:
- Default: --os-glass-panel, --os-height-top-panel (30px), --os-surface-soft background
- Hover item: --os-wash-accent
- Active: ring var(--os-border-focus)

---

## 7. ContextMenu Component

**Purpose**: Right-click context menu overlay.

```typescript
interface ContextMenuProps {
  items: ContextMenuItem[];
  position: { x: number; y: number };
  onClose?: () => void;
  onItemClick?: (itemId: string) => void;
}

interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  submenu?: ContextMenuItem[];
  divider?: boolean;
}

interface ContextMenuEvents {
  close: void;
  itemClick: string;           // itemId
}
```

**Variants**:
- Standard (vertical list)
- With icons (left-aligned icons)
- With dividers (grouped items)

**States**:
- Default: --os-glass-overlay, --os-shadow-modal
- Hover item: --os-wash-accent
- Active: --os-accent-subtle
- Disabled: opacity 0.5, no-pointer-events

---

## 8. Toast Component

**Purpose**: Notification overlay toast.

```typescript
interface ToastProps {
  id?: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;           // ms, default: 3000
  actions?: Array<{
    label: string;
    onClick: () => void;
  }>;
  onClose?: () => void;
  position?: 'top' | 'bottom'; // default: 'bottom'
}

interface ToastEvents {
  close: void;
  actionClick: string;         // action label
}
```

**Variants**:
- Info (--os-info-subtle background)
- Success (--os-success-subtle)
- Warning (--os-warning-subtle)
- Error (--os-error-subtle)

**States**:
- Entering: animation os-toast-enter
- Visible: static
- Exiting: animation os-toast-exit
- With action: button visible

---

## 9. Modal Component

**Purpose**: Dialog overlay modal.

```typescript
interface ModalProps {
  title: string;
  content?: string;            // or use slot
  actions?: ModalAction[];
  onClose?: () => void;
  onSubmit?: () => void;
  closeOnEscape?: boolean;      // default: true
  closeOnBackdrop?: boolean;    // default: false
  size?: 'sm' | 'md' | 'lg';   // default: 'md'
}

interface ModalAction {
  id: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  onClick: () => void;
}

interface ModalEvents {
  close: void;
  submit: void;
  actionClick: string;         // actionId
}
```

**Variants**:
- Confirmation (title + message + Yes/No)
- Input (form fields inside)
- Large (full screen relative)

**States**:
- Opening: animation os-window-open, backdrop blur ramps
- Visible: focused, Esc/backdrop closes
- Closing: animation os-window-close

---

## 10. SearchOverlay Component

**Purpose**: Spotlight-style application launcher / search.

```typescript
interface SearchOverlayProps {
  onSelect?: (appId: string) => void;
  onClose?: () => void;
  placeholder?: string;
  fuzzySearch?: boolean;       // default: true
}

interface SearchResult {
  appId: string;
  name: string;
  icon: string;
  category: string;
}

interface SearchOverlayEvents {
  select: string;              // appId
  close: void;
}
```

**Variants**:
- Compact (top-center)
- Full (centered, larger)
- With history

**States**:
- Closed: opacity 0, pointer-events none
- Open: animation os-launcher-open, backdrop visible
- Searching: results list visible, up/down navigate
- Selected: highlighted item has --os-accent background

---

## 11. Scrollbar Component

**Purpose**: Custom styled scrollbar for containers.

```typescript
interface ScrollbarProps {
  container: HTMLElement;       // element to attach to
  orientation?: 'vertical' | 'horizontal'; // default: 'vertical'
  size?: number;                // width/height in px, default: 8
  onScroll?: (position: number) => void;
}

interface ScrollbarEvents {
  scroll: number;              // scroll position
}
```

**Variants**:
- Vertical (default)
- Horizontal
- Thin (4px)
- Thick (12px)

**States**:
- Default: --os-border-subtle color, opacity 0.6
- Hover: opacity 0.9
- Dragging: --os-accent color

---

## 12. Spinner Component

**Purpose**: Loading indicator with rotating ring.

```typescript
interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';   // 16 | 24 | 32 (default: 'md')
  color?: string;               // token, default: --os-accent
  strokeWidth?: number;         // default: 3
  duration?: number;            // ms, default: 800
}
```

**Variants**:
- Small (16px, inline)
- Medium (24px, default)
- Large (32px, prominent)
- Custom color

**States**:
- Animating: rotation animation --os-spinner-rotate
- Paused: static (on demand)

**SVG Reference**: Uses `loader-animated.svg` with `stroke: var(--os-accent)` override via CSS.

---

## 13. ProgressBar Component

**Purpose**: Determinate/indeterminate progress indicator.

```typescript
interface ProgressBarProps {
  value?: number;               // 0-100, undefined = indeterminate
  max?: number;                 // default: 100
  variant?: 'default' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';   // 3 | 6 | 10 px (default: 'md')
  showLabel?: boolean;          // show percent text
  animated?: boolean;           // default: true
}
```

**Variants**:
- Determinate (value set, shows %)
- Indeterminate (shimmer animation)
- Colored variants (--os-success, --os-warning, --os-error)

**States**:
- Determinate: width proportional to value, no animation
- Indeterminate: animation os-progress-shimmer (infinite)
- Complete: solid fill, label "100%"

---

## MAIS Token Reference

All components use these canonical tokens:

**Surfaces**: --os-surface-base, --os-surface-raised, --os-surface-soft, --os-surface-overlay

**Text**: --os-text-primary, --os-text-secondary, --os-text-muted, --os-accent

**Accents**: --os-accent, --os-accent-hover, --os-accent-subtle

**Semantics**: --os-success, --os-warning, --os-error, --os-info

**Shadows**: --os-shadow-sm, --os-shadow-md, --os-shadow-lg, --os-shadow-window, --os-shadow-modal, --os-shadow-dock

**Glass**: --os-glass-bg, --os-glass-blur, --os-glass-border, --os-glass-soft

**Animations**: --os-dur-*, --os-ease-*, keyframes os-*

---

*04-components.md | WebOS | MAIS+ Framework v10.3.2*
