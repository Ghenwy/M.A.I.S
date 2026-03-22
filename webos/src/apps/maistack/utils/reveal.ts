/**
 * Svelte action: fire-once IntersectionObserver reveal animation.
 * Adds 'message-reveal--visible' class when the element enters the scroll container.
 * Uses the closest `.chat-panel` ancestor as the observer root so messages
 * above the scroll fold are correctly detected (not the viewport default).
 * Disconnects after first intersection for zero ongoing overhead.
 */
export function reveal(node: HTMLElement): { destroy: () => void } {
  const scrollRoot = node.closest('.chat-panel') as HTMLElement | null;

  // Fail-safe: no scroll container found — reveal immediately
  if (!scrollRoot) {
    node.classList.add('message-reveal--visible');
    return { destroy: () => {} };
  }

  // Sync check: if element is already visible within the scroll container,
  // reveal immediately to prevent frame-flash on mount
  const rootRect = scrollRoot.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  if (nodeRect.bottom > rootRect.top && nodeRect.top < rootRect.bottom) {
    node.classList.add('message-reveal--visible');
    return { destroy: () => {} };
  }

  const obs = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        node.classList.add('message-reveal--visible');
        obs.disconnect();
      }
    },
    { root: scrollRoot, rootMargin: '0px 0px -40px 0px', threshold: 0.1 },
  );
  obs.observe(node);
  return { destroy: () => obs.disconnect() };
}
