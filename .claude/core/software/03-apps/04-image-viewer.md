# 04 - Image Viewer App
## WebOS | MAIS+ Framework v10.3.2

---

## Purpose

Image viewer with Gwenview (KDE) aesthetic. Minimal controls, GPU-accelerated transforms, slideshow mode.

---

## App Manifest

```typescript
{
  id: 'image-viewer',
  name: 'Image Viewer',
  version: '1.0.0',
  description: 'View and navigate images in folder',
  icon: 'src/apps/image-viewer/icon.svg',
  category: 'media',
  entrypoint: 'src/apps/image-viewer/ImageViewer.svelte',
  windowDefaults: {
    width: 1024,
    height: 768,
    minWidth: 320,
    minHeight: 240,
    resizable: true,
    centered: true
  },
  permissions: {
    vfs: 'read',
    ipc: ['window:open', 'window:close', 'notification:show']
  },
  fileAssociations: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml'
  ]
}
```

---

## Layout

```
[Canvas — Centered Image]
[Overlay Controls — top right / bottom]
[Optional Info Panel — toggle]
```

### Components

**Canvas**:
- Full viewport, centered image
- Background: #000000 in all modes (standard viewer aesthetic)
- Image scales to fit window (letterbox/pillarbox)
- Hover reveals controls

**Overlay Controls** (semi-transparent, --os-glass-soft):
- Top-right corner:
  - Zoom: 10% - 800% (display + Ctrl+scroll)
  - Fit / Actual Size / Fullscreen toggles
- Bottom controls:
  - Prev / Play (slideshow) / Next
  - Frame count "3/12"
  - Info toggle (i)

**Info Panel** (toggle, right side):
- File name
- Dimensions (wxh)
- File size (bytes)
- Mime type
- Modification date
- Color space (RGB/CMYK)

---

## Features

### Navigation

| Control | Effect | Keyboard |
|---------|--------|----------|
| Prev | Previous image in dir | Left arrow |
| Next | Next image in dir | Right arrow |
| Play | Start slideshow (2s intervals) | Space |
| Stop | Stop slideshow | Space or Esc |
| Fullscreen | Expand to screen | F |

### Zoom

| Action | Effect | Keyboard |
|--------|--------|----------|
| Zoom In | Increase scale | Ctrl+Scroll Up |
| Zoom Out | Decrease scale | Ctrl+Scroll Down |
| Fit | Fit to window | Ctrl+0 |
| Actual | 100% (1:1) | Ctrl+1 |
| Fullscreen | Expand to monitor | F or Shift+F |

Zoom range: 10% - 800%, increments 10%

### Slideshow

- 2 second interval between images
- Auto-advance to next image in directory
- Space to start/stop
- Loop at end (back to first)
- Pause on window blur

---

## Transform Handling (GPU-only)

### Transform Pipeline

```typescript
// GPU-accelerated transforms ONLY
// Using transform: scale3d() + translate3d()

const transform = `
  translate3d(${panX}px, ${panY}px, 0)
  scale3d(${zoomLevel}, ${zoomLevel}, 1)
`;

image.style.transform = transform;
// No layout thrashing
```

### Performance Constraints

- Transform applied via CSS, not canvas redraw
- Use `will-change: transform` while zoom/pan active
- Remove `will-change` after interaction ends
- Pointer capture for pan outside viewport
- RAF-throttled for drag handlers

### Forbidden Transforms

- Image filters (brightness, blur, grayscale) — expensive
- CSS rotate — reserved for future
- Canvas pixel manipulation — expensive

---

## Supported Formats

| Format | Extension | Mime Type | Support |
|--------|-----------|-----------|---------|
| JPEG | .jpg, .jpeg | image/jpeg | Full |
| PNG | .png | image/png | Full |
| WebP | .webp | image/webp | Full |
| GIF | .gif | image/gif | Static only |
| SVG | .svg | image/svg+xml | Full (scalable) |

Unsupported formats show placeholder: "Format not supported"

---

## VFS Integration

### Load Images from Directory

```typescript
// On app launch with file
const dirPath = getParentDir(filePath);
const result = await vfs.list(dirPath);

if (result.ok) {
  state.images = result.data
    .filter(e => e.mime?.startsWith('image/'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const index = state.images.findIndex(i => i.path === filePath);
  state.currentIndex = index >= 0 ? index : 0;
  loadCurrentImage();
}
```

### Load Image Data

```typescript
const result = await vfs.read(state.images[currentIndex].path);

if (result.ok) {
  const blob = new Blob([result.data]);
  const url = URL.createObjectURL(blob);
  image.src = url;
  state = 'loaded';
} else {
  state = 'error';
  showError(`Cannot load: ${result.error.message}`);
}
```

### Handle VFS Changes

```typescript
// Refresh image list if directory changes
ipc.on('vfs:change', (event) => {
  if (getParentDir(event.path) === currentDir) {
    reloadImageList();
  }
});
```

---

## Error Handling

### L1 — Unsupported Format
- State: `error_format`
- Display: Placeholder "Format not supported: .bmp"
- Action: Show prev/next to navigate to other images

### L2 — Load Fails (corrupt file)
- State: `error_load`
- Message: "Cannot load image"
- Action: Skip to next, log error

### L3 — No Images in Directory
- State: `empty_dir`
- Display: "No images in this folder"
- Action: Show open-file dialog or return to file explorer

### L4 — VFS Unavailable
- State: `vfs_error`
- Message: "File system unavailable"
- Action: Show last-loaded image in memory, disable navigation

---

## Component States

| State | Trigger | Display | Controls |
|-------|---------|---------|----------|
| loading | Image loading | Spinner center | Disabled |
| loaded | Image ok | Full image on black bg | All enabled |
| error_format | Unsupported mime | "Format not supported" | Prev/Next only |
| error_load | Load fails (L2) | "Cannot load image" | Prev/Next only |
| empty_dir | No images (L3) | "No images in folder" | Dialog/back buttons |
| vfs_error | VFS fails (L4) | "File system unavailable" | Basic nav |
| slideshow_active | Play pressed | Auto-advance every 2s | Stop only |
| fullscreen | F pressed | Expand to monitor | All, exit with Esc |

---

## Visual Styling (MAIS Tokens)

```css
/* Canvas container */
.canvas-container {
  background: #000000; /* Always black */
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  overflow: hidden;
}

/* Image */
.image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  will-change: transform; /* During interaction */
}

/* Overlay controls */
.overlay-controls {
  position: absolute;
  top: var(--os-space-4);
  right: var(--os-space-4);
  background: var(--os-glass-soft);
  backdrop-filter: blur(var(--os-glass-blur-soft));
  border: 1px solid var(--os-glass-border);
  border-radius: var(--os-radius-md);
  padding: var(--os-space-3);
  display: flex;
  flex-direction: column;
  gap: var(--os-space-2);
  opacity: 0;
  transition: opacity var(--os-dur-normal) var(--os-ease-default);
}

.canvas-container:hover .overlay-controls {
  opacity: 1;
}

.overlay-controls.visible {
  opacity: 1;
}

/* Control buttons */
.control-button {
  background: var(--os-accent);
  color: var(--os-accent-on);
  border: none;
  padding: var(--os-space-2) var(--os-space-3);
  border-radius: var(--os-radius-sm);
  cursor: pointer;
  font-family: var(--os-font-ui);
  font-size: var(--os-text-sm);
  transition: background var(--os-dur-fast) var(--os-ease-default);
}

.control-button:hover {
  background: var(--os-accent-hover);
}

/* Info panel */
.info-panel {
  position: absolute;
  right: 0;
  top: 0;
  width: 300px;
  background: var(--os-surface-soft);
  border-left: 1px solid var(--os-border-subtle);
  padding: var(--os-space-4);
  max-height: 100%;
  overflow-y: auto;
  transform: translateX(100%);
  transition: transform var(--os-dur-normal) var(--os-ease-default);
}

.info-panel.visible {
  transform: translateX(0);
}

/* Zoom display */
.zoom-display {
  font-family: var(--os-font-mono);
  font-size: var(--os-text-sm);
  color: var(--os-text-muted);
  background: rgba(0, 0, 0, 0.5);
  padding: var(--os-space-2) var(--os-space-3);
  border-radius: var(--os-radius-sm);
  position: absolute;
  bottom: var(--os-space-4);
  right: var(--os-space-4);
}

/* Error state */
.error-placeholder {
  color: var(--os-text-muted);
  text-align: center;
  font-size: var(--os-text-lg);
}
```

---

*04-image-viewer.md | WebOS | MAIS+ Framework v10.3.2*
