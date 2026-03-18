import DOMPurify from 'dompurify';

const SVG_ALLOW_LIST: Record<string, string[]> = {
  'svg': ['viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset'],
  'circle': ['cx', 'cy', 'r', 'fill'],
  'path': ['d', 'fill', 'stroke'],
  'polyline': ['points'],
  'line': ['x1', 'y1', 'x2', 'y2'],
  'rect': ['x', 'y', 'width', 'height', 'rx', 'ry'],
};

const HTML_ALLOW_LIST: Record<string, string[]> = {
  // Container elements
  'div': ['style', 'class', 'id', 'data-*', 'role', 'tabindex', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-modal', 'aria-hidden'],
  'span': ['style', 'class', 'id', 'role', 'tabindex', 'aria-label', 'aria-hidden'],
  'p': ['style', 'class'],

  // Interactive elements
  'button': ['style', 'class', 'type', 'disabled', 'role', 'tabindex', 'aria-label', 'aria-pressed', 'aria-expanded', 'aria-haspopup', 'aria-controls'],
  'input': ['style', 'class', 'type', 'min', 'max', 'value', 'placeholder', 'disabled', 'tabindex', 'aria-label', 'aria-describedby', 'aria-required', 'aria-invalid'],

  // Links and media
  'a': ['href', 'target', 'rel', 'class', 'style'],
  'img': ['src', 'alt', 'class', 'style', 'loading'],

  // Text structure
  'h1': ['class', 'style'],
  'h2': ['class', 'style'],
  'h3': ['class', 'style'],
  'h4': ['class', 'style'],
  'h5': ['class', 'style'],
  'h6': ['class', 'style'],

  // Lists
  'ul': ['class', 'style'],
  'ol': ['class', 'style'],
  'li': ['class', 'style'],

  // Semantic HTML
  'section': ['class', 'style'],
  'article': ['class', 'style'],
  'header': ['class', 'style'],
  'footer': ['class', 'style'],
  'nav': ['class', 'style'],
  'main': ['class', 'style'],
};

export function sanitizeSvg(unsafe: string): string {
  return DOMPurify.sanitize(unsafe, {
    ALLOWED_TAGS: Object.keys(SVG_ALLOW_LIST) as string[],
    ALLOWED_ATTR: Object.values(SVG_ALLOW_LIST).flat(),
  });
}

export function sanitizeHtml(unsafe: string): string {
  const allTags = [...Object.keys(SVG_ALLOW_LIST), ...Object.keys(HTML_ALLOW_LIST)];
  const allAttrs = [...Object.values(SVG_ALLOW_LIST).flat(), ...Object.values(HTML_ALLOW_LIST).flat()];
  return DOMPurify.sanitize(unsafe, {
    ALLOWED_TAGS: allTags as string[],
    ALLOWED_ATTR: allAttrs,
  });
}
