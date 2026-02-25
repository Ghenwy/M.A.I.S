/**
 * Cascade v2.0 - Smart Cascade Provider
 *
 * Combina cache + scoring + learning para contexto inteligente.
 * Nivel 2 del sistema Cascade.
 *
 * @created 2026-02-16
 * @author Montse MAIS+ Agent
 * @version 2.0
 */

const cache = require('./cascade-cache.js');
const { calculateRelevanceWithMemory, rankModules } = require('./cascade-scoring.js');
const { generateCascadePrompt, detectScenario, CASCADE_CONFIG } = require('./cascade-hook.js');

/**
 * Obtiene contexto inteligente: cache + scoring + learning
 */
function getSmartContext(trigger_type, user_input = '') {
  // Generar key de cache
  const cacheKey = `${trigger_type}:${(user_input || '').slice(0, 50)}`;

  // Detectar escenario para TTL correcto
  const scenario = detectScenario(trigger_type, user_input);

  // Check cache primero
  const cached = cache.get(cacheKey, scenario);
  if (cached) {
    cached.source = 'cache';
    cached.cache_hit = true;
    return cached;
  }

  // Calcular relevancia con learning
  const scores = calculateRelevanceWithMemory(user_input || '');
  const ranking = rankModules(scores);

  // Generar prompt base
  const basePrompt = generateCascadePrompt(trigger_type, user_input);

  // Añadir modulos con alta relevancia
  let enhancedPrompt = basePrompt;

  if (ranking.length > 0) {
    enhancedPrompt += `\n**Relevance Ranking** (based on query + learning):\n`;
    for (const { module, score } of ranking) {
      enhancedPrompt += `- ${module}: +${score}\n`;
    }
  }

  const result = {
    scenario: scenario,
    trigger: trigger_type,
    input: user_input,
    source: 'computed',
    cache_hit: false,
    prompt: enhancedPrompt,
    ranking: ranking,
    cache_stats: cache.getStats()
  };

  // Guardar en cache
  cache.set(cacheKey, result, scenario);

  return result;
}

/**
 * Obtiene solo el prompt (para uso simple)
 */
function getSmartPrompt(trigger_type, user_input = '') {
  const context = getSmartContext(trigger_type, user_input);
  return context.prompt;
}

/**
 * Invalida cache por escenario
 */
function invalidateScenarioCache(scenario) {
  return cache.invalidate({ scenario });
}

/**
 * Invalida cache por pattern
 */
function invalidatePatternCache(pattern) {
  return cache.invalidate({ pattern });
}

/**
 * Limpia todo el cache
 */
function clearCache() {
  return cache.clear();
}

/**
 * Obtiene estadisticas del cache
 */
function getCacheStats() {
  return cache.getStats();
}

/**
 * Obtiene top entries del cache
 */
function getTopCacheEntries(limit = 5) {
  return cache.getTopEntries(limit);
}

/**
 * CLI interface for smart-cascade-provider
 */
function main() {
  const args = process.argv.slice(2);

  // Handle --stats flag
  if (args.includes('--stats')) {
    const stats = getCacheStats();
    console.log('\n**Cascade Cache Statistics**\n');
    console.log(`Total entries: ${stats.size}`);
    console.log(`Total hits: ${stats.totalHits}`);
    if (stats.size > 0) {
      console.log(`Hit rate: ${(stats.totalHits / Math.max(stats.size, 1)).toFixed(1)}x`);
    }

    if (stats.entries.length > 0) {
      console.log('\nTop entries:');
      stats.entries
        .sort((a, b) => b.hits - a.hits)
        .slice(0, 5)
        .forEach((e, i) => {
          console.log(`  ${i + 1}. ${e.scenario || 'unknown'} - ${e.hits} hits - ${e.age} old`);
        });
    }
    return;
  }

  // Handle --clear flag
  if (args.includes('--clear')) {
    const count = clearCache();
    console.log(`Cache cleared: ${count} entries removed`);
    return;
  }

  // Handle --invalidate flag
  if (args.includes('--invalidate')) {
    const scenarioIdx = args.indexOf('--invalidate');
    const scenario = args[scenarioIdx + 1];
    if (scenario) {
      const count = invalidateScenarioCache(scenario);
      console.log(`Invalidated ${count} entries for scenario: ${scenario}`);
    } else {
      console.log('Usage: --invalidate <scenario>');
    }
    return;
  }

  // Default: generate context
  const trigger_type = args[0] || 'session_start';
  const user_input = args.slice(1).join(' ');

  const context = getSmartContext(trigger_type, user_input);

  // Output JSON format
  if (args.includes('--json')) {
    console.log(JSON.stringify({
      scenario: context.scenario,
      source: context.source,
      cache_hit: context.cache_hit,
      ranking: context.ranking,
      prompt_length: context.prompt.length
    }, null, 2));
  } else {
    console.log(context.prompt);
    if (context.ranking.length > 0) {
      console.log('\n---');
      console.log(`Source: ${context.source}`);
      console.log(`Cache hit: ${context.cache_hit}`);
    }
  }
}

module.exports = {
  getSmartContext,
  getSmartPrompt,
  invalidateScenarioCache,
  invalidatePatternCache,
  clearCache,
  getCacheStats,
  getTopCacheEntries
};

// CLI entry point
if (require.main === module) {
  main();
}
