<script lang="ts">
  // ThinkingIndicator: animated "Claude is thinking" state for MaiStack chat.
  // Shows 3 spring-physics bouncing MAIS-orange dots + rotating contextual phrases.
  // Replaces the empty streaming bubble while waiting for first token.

  import { spring } from 'svelte/motion';

  const PHRASES = [
    'Pensando',
    'Procesando',
    'Analizando tu mensaje',
    'Leyendo el contexto',
    'Razonando',
    'Considerando opciones',
    'Evaluando la mejor respuesta',
    'Revisando',
    'Buscando la solución',
    'Reflexionando',
    'Formulando respuesta',
    'Organizando ideas',
    'Sintetizando',
    'Construyendo la respuesta',
    'Articulando',
    'Elaborando',
    'Preparando la respuesta',
    'Concentrándome',
    'Casi listo',
    'Un momento más',
  ];

  let phraseIdx = $state(0);
  let fading = $state(false);

  const dot1Y = spring(0, { stiffness: 0.3, damping: 0.4 });
  const dot2Y = spring(0, { stiffness: 0.3, damping: 0.4 });
  const dot3Y = spring(0, { stiffness: 0.3, damping: 0.4 });

  $effect(() => {
    const cycle = () => {
      dot1Y.set(-5);
      setTimeout(() => dot2Y.set(-5), 180);
      setTimeout(() => dot3Y.set(-5), 360);
      setTimeout(() => {
        dot1Y.set(0);
        dot2Y.set(0);
        dot3Y.set(0);
      }, 600);
    };
    cycle();
    const interval = setInterval(cycle, 1200);
    return () => clearInterval(interval);
  });

  $effect(() => {
    let swapTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      fading = true;
      swapTimer = setTimeout(() => {
        phraseIdx = (phraseIdx + 1) % PHRASES.length;
        fading = false;
        swapTimer = undefined;
      }, 240);
    }, 4400);
    return () => {
      clearInterval(timer);
      if (swapTimer) clearTimeout(swapTimer);
    };
  });
</script>

<div class="thinking" role="status" aria-label="Claude esta pensando">
  <div class="thinking-dots" aria-hidden="true">
    <span
      class="dot"
      class:dot--peak={$dot1Y < -2}
      style="transform: translateY({$dot1Y}px)"
    ></span>
    <span
      class="dot"
      class:dot--peak={$dot2Y < -2}
      style="transform: translateY({$dot2Y}px)"
    ></span>
    <span
      class="dot"
      class:dot--peak={$dot3Y < -2}
      style="transform: translateY({$dot3Y}px)"
    ></span>
  </div>
  <span class="thinking-label" class:thinking-label--fade={fading}>
    {PHRASES[phraseIdx]}
  </span>
</div>

<style>
  .thinking {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 2px 0;
    min-height: 28px;
  }

  /* -- Three-dot spring bounce ---------------------------------------- */
  .thinking-dots {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .dot {
    display: block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ms-orange, #F26522);
    opacity: 0.85;
    transition: background var(--ms-dur-fast, 140ms) var(--ms-ease-standard, ease);
  }

  .dot--peak {
    background: var(--ms-orange-dark, #C2410C);
  }

  /* -- Rotating phrase ------------------------------------------------ */
  .thinking-label {
    font-size: 12.5px;
    color: var(--ms-text-secondary, #71717A);
    font-style: italic;
    letter-spacing: 0.01em;
    transition: opacity var(--ms-dur-base) var(--ms-ease-standard), transform var(--ms-dur-base) var(--ms-ease-standard);
    opacity: 1;
    transform: translateY(0);
  }

  .thinking-label--fade {
    opacity: 0;
    transform: translateY(-3px);
  }
</style>
