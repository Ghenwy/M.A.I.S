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
  'div': ['style', 'class'],
  'span': ['style', 'class'],
  'button': ['style', 'class', 'type'],
  'input': ['style', 'class', 'type', 'min', 'max', 'value', 'aria-label'],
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
