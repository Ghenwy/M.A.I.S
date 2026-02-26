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
 * Escape HTML special characters to prevent injection in Telegram messages.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Shorthand: escape with fallback default. */
function esc(val, def) { return escapeHtml(val || def || 'N/A'); }

/**
 * Map of 21 event types to template functions.
 * Each function receives a payload and returns an HTML string.
 */
const TEMPLATES = {
  'task.completed': (p) =>
    `<b>[OK] Tarea completada</b>\n<code>${esc(p.agent, 'mais_executor')}</code> finalizo con exito\n\nDuracion: ${esc(p.duration)}\nSubphases: ${esc(p.subphases)}\nPlan: <i>${esc(p.plan)}</i>\nBranch: <code>${esc(p.branch)}</code>`,

  'task.failed': (p) =>
    `<b>[FAIL] Tarea fallida</b>\n<code>${esc(p.agent, 'mais_executor')}</code> fallo\n\nError: <code>${esc(p.error)}</code>\nSubphase: ${esc(p.subphase)}\nPlan: <i>${esc(p.plan)}</i>\nSnapshot: <code>${esc(p.snapshot)}</code>`,

  'task.started': (p) =>
    `<b>[PHASE] Tarea iniciada</b>\n<code>${esc(p.agent, 'mais_executor')}</code> ejecutando plan <i>${esc(p.plan)}</i>\nSubphases: ${esc(p.subphases)} | Scope: ${esc(p.scope)} | Branch: <code>${esc(p.branch)}</code>`,

  'task.waiting_input': (p) =>
    `<b>[WAIT] Se requiere tu decision</b>\n\n<i>El executor necesita confirmacion:</i>\n"${esc(p.question, 'Confirmar?')}"\n\nContexto: ${esc(p.context)}\nPlan: <i>${esc(p.plan)}</i>\nEsperando desde: ${esc(p.since, new Date().toISOString())}`,

  'agent.dispatched': (p) =>
    `<b>[AGENT] Agente despachado</b>\n<code>${esc(p.agent)}</code> asignado a: ${esc(p.task)}\nTipo: ${esc(p.type)} | Dominio: ${esc(p.domain)}\nPlan: <i>${esc(p.plan)}</i> (subphase ${esc(p.subphase)})`,

  'agent.completed': (p) =>
    `<b>[AGENT] Agente finalizo</b>\n<code>${esc(p.agent)}</code> completo: ${esc(p.task)}\nDuracion: ${esc(p.duration)} | Status: ${esc(p.status, 'OK')}`,

  'agent.error': (p) =>
    `<b>[FAIL] Error de agente</b>\n<code>${esc(p.agent)}</code> fallo con: <code>${esc(p.error)}</code>\nTarea: ${esc(p.task)}`,

  'agent.idle': (p) =>
    `<b>[AGENT] Agente inactivo</b>\n<code>${esc(p.agent)}</code> sin tareas asignadas\nTiempo idle: ${esc(p.idle_time)}`,

  'build.started': (p) =>
    `<b>[BUILD] Build iniciado</b>\nProyecto: <i>${esc(p.project)}</i>\nTarget: ${esc(p.target)} | Branch: <code>${esc(p.branch)}</code>`,

  'build.passed': (p) =>
    `<b>[OK] Build exitoso</b>\nProyecto: <i>${esc(p.project)}</i>\nDuracion: ${esc(p.duration)} | Tests: ${esc(p.tests)}`,

  'build.failed': (p) =>
    `<b>[FAIL] Build fallido</b>\nProyecto: <i>${esc(p.project)}</i>\nError: <code>${esc(p.error)}</code>\nLogs: ${esc(p.logs)}`,

  'test.suite_passed': (p) =>
    `<b>[OK] Suite de tests aprobada</b>\nSuite: <code>${esc(p.suite)}</code>\nTests: ${p.passed || 0} passed, ${p.failed || 0} failed\nDuracion: ${esc(p.duration)}`,

  'test.suite_failed': (p) =>
    `<b>[FAIL] Suite de tests fallida</b>\nSuite: <code>${esc(p.suite)}</code>\nFallaron: ${p.failed || 0} tests\nDetalle: ${esc(p.detail)}`,

  'error.critical': (p) =>
    `<b>[FAIL] ERROR CRITICO</b>\n<code>${esc(p.code, 'UNKNOWN')}</code>: ${esc(p.message)}\nModulo: ${esc(p.module)}\nAccion requerida inmediatamente`,

  'error.recoverable': (p) =>
    `<b>[WARN] Error recuperable</b>\n<code>${esc(p.code, 'UNKNOWN')}</code>: ${esc(p.message)}\nModulo: ${esc(p.module)}\nReintentando automaticamente`,

  'input.required': (p) =>
    `<b>[WAIT] Input requerido</b>\n\n${esc(p.prompt, 'Se requiere una respuesta')}\n\nTiempo limite: ${esc(p.timeout)}\nContexto: ${esc(p.context)}`,

  'decision.pending': (p) =>
    `<b>[WAIT] Decision pendiente</b>\n\n<i>${esc(p.question, 'Confirmar accion?')}</i>\n\nOpciones: ${esc(p.options)}\nImpacto: ${esc(p.impact)}`,

  'framework.started': (p) =>
    `<b>[SYSTEM] MAIS+ Framework iniciado</b>\nVersion: ${esc(p.version)}\nEntorno: ${esc(p.env, 'development')}\nHora: ${esc(p.time, new Date().toISOString())}`,

  'framework.shutdown': (p) =>
    `<b>[SYSTEM] MAIS+ Framework apagado</b>\nSesion: ${esc(p.session)}\nTareas completadas: ${p.tasks || 0}\nHora: ${esc(p.time, new Date().toISOString())}`,

  'git.commit_complete': (p) =>
    `<b>[GIT] Commit realizado</b>\nHash: <code>${esc(p.hash)}</code>\nMensaje: ${esc(p.message)}\nBranch: <code>${esc(p.branch)}</code>`,

  'git.pr_created': (p) =>
    `<b>[GIT] Pull Request creado</b>\nPR: <code>#${esc(p.pr_number)}</code>\nTitulo: ${esc(p.title)}\nBranch: <code>${esc(p.branch)}</code> -> <code>${esc(p.base, 'master')}</code>`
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
  return `<b>[SYSTEM] Evento MAIS+</b>\nTipo: <code>${escapeHtml(eventType || 'unknown')}</code>\nPayload: <code>${escapeHtml(JSON.stringify(payload || {}).substring(0, 100))}</code>`;
}

module.exports = { TEMPLATES, renderTemplate };
