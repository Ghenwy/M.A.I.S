#!/usr/bin/env node
'use strict';

/**
 * @owner mais_tech_one
 * INTENT_FILTER - Sistema de dos filtros para prompt enhancement
 *
 * Filtro 1: Tiene intencion tecnica? (verbos tecnicos explicitos)
 * Filtro 2: Es tecnico pero simple? (hello world, ejemplos, demos)
 *
 * @module intent-filter
 * @version 1.0.0
 */

/**
 * @owner mais_tech_one
 * Indicadores de intencion tecnica
 * Debe tener al menos 1 verbo tecnico para pasar el Filtro 1
 */
const TECHNICAL_INDICATORS = {
  // Verbos de accion tecnica (debe tener al menos 1)
  actions: [
    // Ingles
    'implement', 'create', 'build', 'fix', 'debug', 'refactor',
    'write', 'generate', 'add', 'update', 'modify', 'remove', 'delete',
    'optimize', 'configure', 'test', 'document', 'analyze', 'review',
    'migrate', 'integrate', 'deploy', 'setup', 'install', 'configure',
    'solve', 'resolve', 'improve', 'enhance', 'extend', 'scale',
    // Espanol
    'implementa', 'implementar', 'crea', 'crear', 'construir', 'construye',
    'arregla', 'arreglar', 'fix', 'depura', 'depurar', 'debug',
    'refactoriza', 'refactorizar', 'escribe', 'escribir',
    'genera', 'generar', 'anade', 'anadir', 'agrega', 'agregar',
    'actualiza', 'actualizar', 'modifica', 'modificar',
    'elimina', 'eliminar', 'borra', 'borrar',
    'optimiza', 'optimizar', 'configura', 'configurar',
    'testea', 'testear', 'prueba', 'probar', 'test',
    'documenta', 'documentar', 'analiza', 'analizar',
    'revisa', 'revisar', 'migra', 'migrar',
    'integra', 'integrar', 'despliega', 'desplegar', 'deploy',
    'resuelve', 'resolver', 'mejora', 'mejorar',
    'extiende', 'extender', 'escala', 'escalar'
  ],

  // Sustantivos tecnicos (refuerzan la intencion)
  nouns: [
    'codigo', 'code', 'funcion', 'function', 'clase', 'class',
    'metodo', 'method', 'componente', 'component', 'modulo', 'module',
    'api', 'endpoint', 'route', 'ruta', 'database', 'base de datos',
    'query', 'consulta', 'schema', 'esquema', 'model', 'modelo',
    'interface', 'interfaz', 'type', 'tipo', 'hook', 'service',
    'servicio', 'test', 'spec', 'prueba', 'bug', 'error', 'issue',
    'feature', 'funcionalidad', 'auth', 'authentication', 'autenticacion',
    'login', 'jwt', 'token', 'security', 'seguridad',
    'backend', 'frontend', 'server', 'servidor', 'cliente', 'client',
    'request', 'response', 'cache', 'caching', 'log', 'logging',
    'config', 'configuracion', 'environment', 'entorno', 'variable',
    'package', 'paquete', 'library', 'libreria', 'dependency', 'dependencia',
    'migration', 'migracion', 'seed', 'factory', 'mock', 'stub',
    'middleware', 'guard', 'filter', 'filtro', 'validator', 'validador'
  ]
};

/**
 * @owner mais_tech_one
 * Indicadores de simplicidad
 * Si el prompt tiene estos indicadores, pasa el Filtro 1 pero se hace SKIP en Filtro 2
 */
const SIMPLICITY_INDICATORS = {
  // Palabras clave de simplicidad
  keywords: [
    'hello world', 'hola mundo', 'example', 'ejemplo', 'demo',
    'basic', 'basico', 'simple', 'sencillo', 'quick', 'rapido',
    'prototype', 'prototipo', 'poc', 'proof of concept',
    'minimal', 'minimo', 'starter', 'boilerplate', 'template'
  ],

  // Patterns regex de simplicidad
  patterns: [
    /crea?\s+(un|a|el|the)?\s*(simple|basico|basic|sencillo)/i,
    /implementa?\s+(un|a|el|the)?\s*(simple|basico|basic|sencillo)/i,
    /escribe?\s+(un|a|el|the)?\s*(simple|basico|basic|sencillo)/i,
    /hello\s*world/i,
    /hola\s*mundo/i
  ]
};

/**
 * @owner mais_tech_one
 * Filtro 1: Tiene intencion tecnica explicita?
 *
 * @param {string} prompt - Prompt del usuario
 * @returns {boolean} true si tiene al menos 1 verbo tecnico
 */
function hasTechnicalIntent(prompt) {
  const lower = prompt.toLowerCase();

  // Debe tener al menos 1 verbo tecnico
  const hasAction = TECHNICAL_INDICATORS.actions.some(action => lower.includes(action));

  return hasAction;
}

/**
 * @owner mais_tech_one
 * Filtro 2: Es una tarea tecnica simple?
 *
 * @param {string} prompt - Prompt del usuario
 * @param {Object} analysis - Analisis opcional del prompt
 * @returns {boolean} true si es una tarea simple que no necesita enhancement
 */
function isSimpleTechnicalTask(prompt, analysis = {}) {
  const lower = prompt.toLowerCase();
  const wordCount = analysis.wordCount || prompt.split(/\s+/).filter(w => w.length > 0).length;

  // Indicador 1: Palabras clave de simplicidad
  const hasSimpleKeyword = SIMPLICITY_INDICATORS.keywords.some(k => lower.includes(k));
  if (hasSimpleKeyword) return true;

  // Indicador 2: Patterns de simplicidad
  const matchesSimplePattern = SIMPLICITY_INDICATORS.patterns.some(p => p.test(prompt));
  if (matchesSimplePattern) return true;

  // Indicador 3: Muy corto (< 6 palabras) + sin terminos tecnicos
  if (wordCount < 6) {
    const techTerms = TECHNICAL_INDICATORS.nouns.filter(n => lower.includes(n)).length;
    // Si NO hay terminos tecnicos en un prompt muy corto, es simple
    if (techTerms === 0) return true;
  }

  // Indicador 4: Una sola tarea muy corta sin terminos tecnicos
  // Solo aplicar si NO hay terminos tecnicos especificos
  const techTerms = TECHNICAL_INDICATORS.nouns.filter(n => lower.includes(n)).length;
  if (wordCount < 6 && techTerms === 0) {
    return true;
  }

  return false;
}

/**
 * @owner mais_tech_one
 * Evaluacion combinada de ambos filtros
 *
 * @param {string} prompt - Prompt del usuario
 * @param {Object} analysis - Analisis opcional del prompt
 * @returns {Object} { shouldEvaluate: boolean, reason: string, message: string }
 */
function shouldEvaluateForEnhancement(prompt, analysis = {}) {
  // Filtro 1: Intencion tecnica
  if (!hasTechnicalIntent(prompt)) {
    return {
      shouldEvaluate: false,
      reason: 'no_technical_intent',
      message: 'Casual conversation - no enhancement needed',
      filtersPassed: []
    };
  }

  // Filtro 2: Tarea simple
  if (isSimpleTechnicalTask(prompt, analysis)) {
    return {
      shouldEvaluate: false,
      reason: 'simple_technical_task',
      message: 'Simple technical task - no enhancement needed',
      filtersPassed: ['technical_intent']
    };
  }

  // Paso ambos filtros -> evaluar con matriz de enhancement
  return {
    shouldEvaluate: true,
    reason: 'complex_technical_task',
    message: 'Complex technical task - evaluating enhancement',
    filtersPassed: ['technical_intent', 'not_simple']
  };
}

/**
 * @owner mais_tech_one
 * Obtener indicadores detectados en un prompt (para debug)
 *
 * @param {string} prompt - Prompt del usuario
 * @returns {Object} Indicadores encontrados
 */
function getDetectedIndicators(prompt) {
  const lower = prompt.toLowerCase();

  const actions = TECHNICAL_INDICATORS.actions.filter(a => lower.includes(a));
  const nouns = TECHNICAL_INDICATORS.nouns.filter(n => lower.includes(n));
  const simpleKeywords = SIMPLICITY_INDICATORS.keywords.filter(k => lower.includes(k));
  const simplePatterns = SIMPLICITY_INDICATORS.patterns.filter(p => p.test(prompt));

  return {
    actions,
    nouns,
    simpleKeywords,
    simplePatterns,
    hasTechnicalIntent: actions.length > 0,
    isSimple: simpleKeywords.length > 0 || simplePatterns.length > 0
  };
}

module.exports = {
  hasTechnicalIntent,
  isSimpleTechnicalTask,
  shouldEvaluateForEnhancement,
  getDetectedIndicators,
  TECHNICAL_INDICATORS,
  SIMPLICITY_INDICATORS
};
