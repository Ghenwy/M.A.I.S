<script lang="ts">
  // ThinkingIndicator: animated "Claude is thinking" state for MaiStack chat.
  // Shows 3 bouncing MAIS-orange dots + rotating contextual phrases.
  // Replaces the empty streaming bubble while waiting for first token.

  const PHRASES = [
    'Pensando',
    'Analizando el contexto',
    'Procesando la solicitud',
    'Leyendo el codebase',
    'Buscando en los archivos',
    'Revisando el contexto del proyecto',
    'Consultando el historial',
    'Activando memoria MAIS+',
    'Sincronizando con el framework',
    'Consultando al CTO',
    'Invocando agentes',
    'Conectando con el agente correcto',
    'Revisando las reglas del framework',
    'Evaluando opciones',
    'Calculando la estrategia',
    'Trazando el plan',
    'Preparando el plan de acción',
    'Orquestando la respuesta',
    'Coordinando el equipo',
    'Refinando la solución',
    'Verificando la coherencia',
    'Escribiendo respuesta',
    'Ejecutando diagnósticos',
    'Accediendo al knowledge base',
  ];

  let phraseIdx = $state(0);
  let fading = $state(false);

  $effect(() => {
    const timer = setInterval(() => {
      fading = true;
      const swap = setTimeout(() => {
        phraseIdx = (phraseIdx + 1) % PHRASES.length;
        fading = false;
      }, 240);
      return () => clearTimeout(swap);
    }, 4400);
    return () => clearInterval(timer);
  });
</script>

<div class="thinking" role="status" aria-label="Claude está pensando">
  <div class="thinking-dots" aria-hidden="true">
    <span class="dot dot-1"></span>
    <span class="dot dot-2"></span>
    <span class="dot dot-3"></span>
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

  /* ── Three-dot bounce ───────────────────────────────────────────── */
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
    animation: ms-bounce 1.2s ease-in-out infinite;
  }

  .dot-1 { animation-delay: 0ms; }
  .dot-2 { animation-delay: 180ms; }
  .dot-3 { animation-delay: 360ms; }

  @keyframes ms-bounce {
    0%, 60%, 100% {
      transform: translateY(0);
      opacity: 0.5;
    }
    30% {
      transform: translateY(-5px);
      opacity: 1;
      background: var(--ms-orange-dark, #C2410C);
    }
  }

  /* ── Rotating phrase ────────────────────────────────────────────── */
  .thinking-label {
    font-size: 12.5px;
    color: var(--ms-text-secondary, #71717A);
    font-style: italic;
    letter-spacing: 0.01em;
    transition: opacity 0.24s ease, transform 0.24s ease;
    opacity: 1;
    transform: translateY(0);
  }

  .thinking-label--fade {
    opacity: 0;
    transform: translateY(-3px);
  }
</style>
