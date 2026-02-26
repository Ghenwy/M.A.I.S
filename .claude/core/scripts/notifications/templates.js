/**
 * MAIS+ Notification Templates - 20 event type HTML messages
 *
 * Prefixes: [OK][FAIL][WAIT][WARN][PHASE][AGENT][GIT][BUILD][SYSTEM][DIGEST]
 * Format: HTML parse_mode compatible with Telegram Bot API
 *
 * @module templates
 * @version 1.0.0
 */

'use strict';

/**
 * Map of 20 event types to template functions.
 * Each function receives a payload and returns an HTML string.
 */
const TEMPLATES = {
  'task.completed': (p) =>
    `<b>[OK] Tarea completada</b>\n<code>${p.agent || 'mais_executor'}</code> finalizo con exito\n\nDuracion: ${p.duration || 'N/A'}\nSubphases: ${p.subphases || 'N/A'}\nPlan: <i>${p.plan || 'N/A'}</i>\nBranch: <code>${p.branch || 'N/A'}</code>`,

  'task.failed': (p) =>
    `<b>[FAIL] Tarea fallida</b>\n<code>${p.agent || 'mais_executor'}</code> fallo\n\nError: <code>${p.error || 'N/A'}</code>\nSubphase: ${p.subphase || 'N/A'}\nPlan: <i>${p.plan || 'N/A'}</i>\nSnapshot: <code>${p.snapshot || 'N/A'}</code>`,

  'task.started': (p) =>
    `<b>[PHASE] Tarea iniciada</b>\n<code>${p.agent || 'mais_executor'}</code> ejecutando plan <i>${p.plan || 'N/A'}</i>\nSubphases: ${p.subphases || 'N/A'} | Scope: ${p.scope || 'N/A'} | Branch: <code>${p.branch || 'N/A'}</code>`,

  'task.waiting_input': (p) =>
    `<b>[WAIT] Se requiere tu decision</b>\n\n<i>El executor necesita confirmacion:</i>\n"${p.question || 'Confirmar?'}"\n\nContexto: ${p.context || 'N/A'}\nPlan: <i>${p.plan || 'N/A'}</i>\nEsperando desde: ${p.since || new Date().toISOString()}`,

  'agent.dispatched': (p) =>
    `<b>[AGENT] Agente despachado</b>\n<code>${p.agent || 'N/A'}</code> asignado a: ${p.task || 'N/A'}\nTipo: ${p.type || 'N/A'} | Dominio: ${p.domain || 'N/A'}\nPlan: <i>${p.plan || 'N/A'}</i> (subphase ${p.subphase || 'N/A'})`,

  'agent.completed': (p) =>
    `<b>[AGENT] Agente finalizo</b>\n<code>${p.agent || 'N/A'}</code> completo: ${p.task || 'N/A'}\nDuracion: ${p.duration || 'N/A'} | Status: ${p.status || 'OK'}`,

  'agent.error': (p) =>
    `<b>[FAIL] Error de agente</b>\n<code>${p.agent || 'N/A'}</code> fallo con: <code>${p.error || 'N/A'}</code>\nTarea: ${p.task || 'N/A'}`,

  'agent.idle': (p) =>
    `<b>[AGENT] Agente inactivo</b>\n<code>${p.agent || 'N/A'}</code> sin tareas asignadas\nTiempo idle: ${p.idle_time || 'N/A'}`,

  'build.started': (p) =>
    `<b>[BUILD] Build iniciado</b>\nProyecto: <i>${p.project || 'N/A'}</i>\nTarget: ${p.target || 'N/A'} | Branch: <code>${p.branch || 'N/A'}</code>`,

  'build.passed': (p) =>
    `<b>[OK] Build exitoso</b>\nProyecto: <i>${p.project || 'N/A'}</i>\nDuracion: ${p.duration || 'N/A'} | Tests: ${p.tests || 'N/A'}`,

  'build.failed': (p) =>
    `<b>[FAIL] Build fallido</b>\nProyecto: <i>${p.project || 'N/A'}</i>\nError: <code>${p.error || 'N/A'}</code>\nLogs: ${p.logs || 'N/A'}`,

  'test.suite_passed': (p) =>
    `<b>[OK] Suite de tests aprobada</b>\nSuite: <code>${p.suite || 'N/A'}</code>\nTests: ${p.passed || 0} passed, ${p.failed || 0} failed\nDuracion: ${p.duration || 'N/A'}`,

  'test.suite_failed': (p) =>
    `<b>[FAIL] Suite de tests fallida</b>\nSuite: <code>${p.suite || 'N/A'}</code>\nFallaron: ${p.failed || 0} tests\nDetalle: ${p.detail || 'N/A'}`,

  'error.critical': (p) =>
    `<b>[FAIL] ERROR CRITICO</b>\n<code>${p.code || 'UNKNOWN'}</code>: ${p.message || 'N/A'}\nModulo: ${p.module || 'N/A'}\nAccion requerida inmediatamente`,

  'error.recoverable': (p) =>
    `<b>[WARN] Error recuperable</b>\n<code>${p.code || 'UNKNOWN'}</code>: ${p.message || 'N/A'}\nModulo: ${p.module || 'N/A'}\nReintentando automaticamente`,

  'input.required': (p) =>
    `<b>[WAIT] Input requerido</b>\n\n${p.prompt || 'Se requiere una respuesta'}\n\nTiempo limite: ${p.timeout || 'N/A'}\nContexto: ${p.context || 'N/A'}`,

  'decision.pending': (p) =>
    `<b>[WAIT] Decision pendiente</b>\n\n<i>${p.question || 'Confirmar accion?'}</i>\n\nOpciones: ${p.options || 'N/A'}\nImpacto: ${p.impact || 'N/A'}`,

  'framework.started': (p) =>
    `<b>[SYSTEM] MAIS+ Framework iniciado</b>\nVersion: ${p.version || 'N/A'}\nEntorno: ${p.env || 'development'}\nHora: ${p.time || new Date().toISOString()}`,

  'framework.shutdown': (p) =>
    `<b>[SYSTEM] MAIS+ Framework apagado</b>\nSesion: ${p.session || 'N/A'}\nTareas completadas: ${p.tasks || 0}\nHora: ${p.time || new Date().toISOString()}`,

  'git.commit_complete': (p) =>
    `<b>[GIT] Commit realizado</b>\nHash: <code>${p.hash || 'N/A'}</code>\nMensaje: ${p.message || 'N/A'}\nBranch: <code>${p.branch || 'N/A'}</code>`
};

/**
 * Render a template for the given event type and payload.
 * Falls back to a generic template if the event type is unknown.
 *
 * @param {string} eventType - The dot-notation event type
 * @param {Object} payload - Event payload data
 * @returns {string} HTML-formatted message string
 */
function renderTemplate(eventType, payload) {
  const fn = TEMPLATES[eventType];
  if (typeof fn === 'function') {
    return fn(payload || {});
  }
  return `<b>[SYSTEM] Evento MAIS+</b>\nTipo: <code>${eventType || 'unknown'}</code>\nPayload: <code>${JSON.stringify(payload || {}).substring(0, 100)}</code>`;
}

module.exports = { TEMPLATES, renderTemplate };
