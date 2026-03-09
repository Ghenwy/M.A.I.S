'use strict';
/** @owner mais_ops_docs_one */
/**
 * MAIS+ Notification Templates - 21 event type HTML messages
 *
 * Prefixes: [OK][FAIL][WAIT][WARN][PHASE][AGENT][GIT][BUILD][SYSTEM][DIGEST]
 * Format: HTML parse_mode compatible with Telegram Bot API
 *
 * v1.1.0: Conditional fields - lines with empty values are omitted instead of showing N/A.
 *         Templates enriched with stdin data from Claude Code hooks.
 *
 * @module templates
 * @version 1.1.0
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
 * Conditional line: returns formatted line only if value is truthy and not empty.
 * @param {string} label - Field label
 * @param {*} value - Field value
 * @param {string} [format] - 'code' wraps in <code>, 'italic' in <i>
 * @returns {string} Formatted line or empty string
 */
function line(label, value, format) {
  if (!value || value === 'N/A' || value === '') return '';
  const escaped = escapeHtml(String(value));
  let formatted = escaped;
  if (format === 'code') formatted = '<code>' + escaped + '</code>';
  if (format === 'italic') formatted = '<i>' + escaped + '</i>';
  return '\n' + label + ': ' + formatted;
}

/**
 * Join non-empty parts with separator, filtering out empty strings.
 */
function joinParts(parts, sep) {
  return parts.filter(Boolean).join(sep || ' | ');
}

/**
 * Map of 21 event types to template functions.
 * Each function receives a payload and returns an HTML string.
 */
const TEMPLATES = {
  'task.completed': (p) => {
    let msg = `<b>[OK] Tarea completada</b>`;
    msg += `\n<code>${esc(p.agent, 'executor')}</code> finalizo con exito`;
    if (p.task_subject) msg += `\n<i>${escapeHtml(p.task_subject)}</i>`;
    if (p.task_description) msg += `\n${escapeHtml(p.task_description)}`;
    msg += line('Duracion', p.duration);
    msg += line('Subphases', p.subphases);
    msg += line('Plan', p.plan, 'italic');
    msg += line('Branch', p.branch, 'code');
    msg += line('Team', p.team_name);
    return msg;
  },

  'task.failed': (p) =>
    `<b>[FAIL] Tarea fallida</b>\n<code>${esc(p.agent, 'executor')}</code> fallo\n\nError: <code>${esc(p.error)}</code>${line('Subphase', p.subphase)}${line('Plan', p.plan, 'italic')}${line('Snapshot', p.snapshot, 'code')}`,

  'task.started': (p) =>
    `<b>[PHASE] Tarea iniciada</b>\n<code>${esc(p.agent, 'executor')}</code> ejecutando plan <i>${esc(p.plan)}</i>${line('Subphases', p.subphases)}${line('Scope', p.scope)}${line('Branch', p.branch, 'code')}`,

  'task.waiting_input': (p) =>
    `<b>[WAIT] Se requiere tu decision</b>\n\n<i>El executor necesita confirmacion:</i>\n"${esc(p.question, 'Confirmar?')}"\n${line('Contexto', p.context)}${line('Plan', p.plan, 'italic')}\nEsperando desde: ${esc(p.since, new Date().toISOString())}`,

  'agent.dispatched': (p) => {
    let msg = `<b>[AGENT] Agente despachado</b>`;
    msg += `\n<code>${esc(p.agent)}</code>`;
    if (p.task) msg += ` -> ${escapeHtml(String(p.task).substring(0, 320))}`;
    const meta = joinParts([
      p.type ? 'Tipo: ' + escapeHtml(p.type) : '',
      p.agent_id ? 'ID: ' + escapeHtml(String(p.agent_id).substring(0, 12)) : ''
    ]);
    if (meta) msg += '\n' + meta;
    msg += line('Plan', p.plan, 'italic');
    return msg;
  },

  'agent.completed': (p) => {
    let msg = `<b>[AGENT] Agente finalizo</b>`;
    msg += `\n<code>${esc(p.agent)}</code> | Status: ${esc(p.status, 'OK')}`;
    msg += line('Duracion', p.duration);
    if (p.task) msg += `\n<i>${escapeHtml(String(p.task).substring(0, 2000))}</i>`;
    return msg;
  },

  'agent.error': (p) =>
    `<b>[FAIL] Error de agente</b>\n<code>${esc(p.agent)}</code> fallo con: <code>${esc(p.error)}</code>${line('Tarea', p.task)}`,

  'agent.idle': (p) =>
    `<b>[AGENT] Agente inactivo</b>\n<code>${esc(p.agent)}</code> sin tareas asignadas${line('Tiempo idle', p.idle_time)}`,

  'build.started': (p) =>
    `<b>[BUILD] Build iniciado</b>\nProyecto: <i>${esc(p.project)}</i>${line('Target', p.target)}${line('Branch', p.branch, 'code')}`,

  'build.passed': (p) =>
    `<b>[OK] Build exitoso</b>\nProyecto: <i>${esc(p.project)}</i>${line('Duracion', p.duration)}${line('Tests', p.tests)}`,

  'build.failed': (p) =>
    `<b>[FAIL] Build fallido</b>\nProyecto: <i>${esc(p.project)}</i>\nError: <code>${esc(p.error)}</code>${line('Logs', p.logs)}`,

  'test.suite_passed': (p) =>
    `<b>[OK] Suite de tests aprobada</b>\nSuite: <code>${esc(p.suite)}</code>\nTests: ${p.passed || 0} passed, ${p.failed || 0} failed${line('Duracion', p.duration)}`,

  'test.suite_failed': (p) =>
    `<b>[FAIL] Suite de tests fallida</b>\nSuite: <code>${esc(p.suite)}</code>\nFallaron: ${p.failed || 0} tests${line('Detalle', p.detail)}`,

  'error.critical': (p) =>
    `<b>[FAIL] ERROR CRITICO</b>\n<code>${esc(p.code, 'UNKNOWN')}</code>: ${esc(p.message)}\nModulo: ${esc(p.module)}\nAccion requerida inmediatamente`,

  'error.recoverable': (p) =>
    `<b>[WARN] Error recuperable</b>\n<code>${esc(p.code, 'UNKNOWN')}</code>: ${esc(p.message)}${line('Modulo', p.module)}\nReintentando automaticamente`,

  'input.required': (p) =>
    `<b>[WAIT] Input requerido</b>\n\n${esc(p.prompt, 'Se requiere una respuesta')}${line('Contexto', p.context)}`,

  'decision.pending': (p) =>
    `<b>[WAIT] Decision pendiente</b>\n\n<i>${esc(p.question, 'Confirmar accion?')}</i>\n${line('Opciones', p.options)}${line('Impacto', p.impact)}`,

  'framework.started': (p) => {
    let msg = `<b>[SYSTEM] MAIS+ Framework iniciado</b>`;
    msg += `\nVersion: ${esc(p.version)}`;
    msg += line('Modelo', p.model, 'code');
    msg += `\nEntorno: ${esc(p.env, 'development')}`;
    msg += `\nHora: ${esc(p.time, new Date().toISOString())}`;
    return msg;
  },

  'framework.shutdown': (p) => {
    let msg = `<b>[SYSTEM] MAIS+ Framework apagado</b>`;
    msg += line('Sesion', p.session, 'code');
    msg += line('Razon', p.reason);
    msg += `\nTareas completadas: ${p.tasks || 0}`;
    msg += `\nHora: ${esc(p.time, new Date().toISOString())}`;
    return msg;
  },

  'git.commit_complete': (p) =>
    `<b>[GIT] Commit realizado</b>\nHash: <code>${esc(p.hash)}</code>\nMensaje: ${esc(p.message)}${line('Branch', p.branch, 'code')}`,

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

module.exports = { TEMPLATES, renderTemplate, escapeHtml };
