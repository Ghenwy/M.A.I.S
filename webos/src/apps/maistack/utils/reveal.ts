/**
 * Svelte action: fire-once IntersectionObserver reveal animation.
 * Adds 'message-reveal--visible' class when the element enters the viewport.
 * Disconnects after first intersection for zero ongoing overhead.
 */
export function reveal(node: HTMLElement): { destroy: () => void } {
  const obs = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        node.classList.add('message-reveal--visible');
        obs.disconnect();
      }
    },
    { rootMargin: '0px 0px -40px 0px', threshold: 0.1 },
  );
  obs.observe(node);
  return { destroy: () => obs.disconnect() };
}
