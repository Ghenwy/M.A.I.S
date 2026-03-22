/**
 * Portal utility for moving DOM nodes to document.body
 * Escapes stacking contexts for modals and context menus
 */

export function portal(node: HTMLElement) {
  document.body.appendChild(node);
  return { destroy() { node.remove(); } };
}
