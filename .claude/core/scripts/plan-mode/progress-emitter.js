'use strict';
/**
 * @owner mais_tech_one
 * MAIS+ Progress Emitter - Plan Mode Foundation Feature G-2
 *
 * EventEmitter-based progress tracking for plan mode phases.
 * Emits events during plan creation and persists to file.
 *
 * @version 1.0.0
 * @license MIT
 */

const EventEmitter = require('events');
const fs = require('fs');
const path = require('path');
const { writeJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const PLAN_MODE_DIR = path.join(getProjectRoot(), '.claude', 'Framework', 'commands', 'mais_plan_mode');

/**
 * @owner mais_tech_one
 * Progress state structure
 *
 * interface ProgressState {
 *   current_phase: string;
 *   files_scanned: number;
 *   patterns_found: number;
 *   agents_considered: number;
 *   errors: number;
 *   started_at: string;
 *   last_update: string;
 *   events: ProgressEvent[];
 * }
 *
 * interface ProgressEvent {
 *   type: 'files_scanned' | 'patterns_found' | 'agents_considered' | 'phase_complete' | 'error_event';
 *   phase: string;
 *   count: number;
 *   total?: number;
 *   details?: string;
 *   timestamp: string;
 * }
 */

class ProgressEmitter extends EventEmitter {
    constructor(planModeId) {
        super();
        this.planModeId = planModeId;
        this.state = {
            current_phase: 'init',
            files_scanned: 0,
            patterns_found: 0,
            agents_considered: 0,
            errors: 0,
            started_at: new Date().toISOString(),
            last_update: new Date().toISOString(),
            events: []
        };
        this.progressPath = path.join(PLAN_MODE_DIR, planModeId, 'progress.json');
    }

    /**
     * @owner mais_tech_one
     * Emit file scan progress event
     *
     * @param {number} count - Number of files scanned
     * @param {string} details - Optional details about scan
     */
    emitFileScanned(count, details = null) {
        this.state.files_scanned = count;
        this._emitEvent('files_scanned', { count, details });
    }

    /**
     * @owner mais_tech_one
     * Emit pattern found event
     *
     * @param {number} count - Number of patterns found
     * @param {string} details - Optional details about patterns
     */
    emitPatternFound(count, details = null) {
        this.state.patterns_found = count;
        this._emitEvent('patterns_found', { count, details });
    }

    /**
     * @owner mais_tech_one
     * Emit agent considered event
     *
     * @param {string} agentId - Agent ID being considered
     * @param {string} reason - Why this agent was considered
     */
    emitAgentConsidered(agentId, reason = null) {
        this.state.agents_considered++;
        this._emitEvent('agents_considered', { agentId, reason });
    }

    /**
     * @owner mais_tech_one
     * Emit phase complete event
     *
     * @param {string} phase - Phase name
     * @param {string} details - Optional completion details
     */
    emitPhaseComplete(phase, details = null) {
        this.state.current_phase = phase;
        this._emitEvent('phase_complete', { phase, details });
    }

    /**
     * @owner mais_tech_one
     * Emit error event (named error_event to avoid EventEmitter native error handling)
     *
     * @param {string} error - Error message
     * @param {string} phase - Phase where error occurred
     */
    emitError(error, phase = null) {
        this.state.errors++;
        this._emitEvent('error_event', { error, phase });
    }

    /**
     * @owner mais_tech_one
     * Change current phase
     *
     * @param {string} phase - New phase name
     */
    setPhase(phase) {
        this.state.current_phase = phase;
        this.state.last_update = new Date().toISOString();
        this._persist();
    }

    /**
     * @owner mais_tech_one
     * Internal event emission and persistence
     *
     * @param {string} type - Event type
     * @param {object} data - Event data
     */
    _emitEvent(type, data = {}) {
        const event = {
            type,
            phase: this.state.current_phase,
            timestamp: new Date().toISOString(),
            ...data
        };

        this.state.events.push(event);
        this.state.last_update = event.timestamp;

        // Emit to listeners
        this.emit('progress', event);
        this.emit(type, event);

        // Persist to file
        this._persist();
    }

    /**
     * @owner mais_tech_one
     * Persist state to file
     */
    _persist() {
        try {
            writeJson(this.progressPath, this.state);
        } catch (e) {
            // Silently fail to avoid disrupting plan mode
            // Progress is best-effort
        }
    }

    /**
     * @owner mais_tech_one
     * Get current progress summary
     *
     * @returns {object} Progress snapshot
     */
    getSummary() {
        return {
            plan_mode_id: this.planModeId,
            ...this.state
        };
    }

    /**
     * @owner mais_tech_one
     * Get events filtered by type
     *
     * @param {string} type - Event type to filter
     * @returns {array} Filtered events
     */
    getEventsByType(type) {
        return this.state.events.filter(e => e.type === type);
    }

    /**
     * @owner mais_tech_one
     * Reset state (for testing or re-entry)
     */
    reset() {
        this.state = {
            current_phase: 'init',
            files_scanned: 0,
            patterns_found: 0,
            agents_considered: 0,
            errors: 0,
            started_at: new Date().toISOString(),
            last_update: new Date().toISOString(),
            events: []
        };
        this._persist();
    }
}

/**
 * @owner mais_tech_one
 * Factory function to create or get progress emitter for a plan
 *
 * @param {string} planModeId - Plan mode ID
 * @returns {ProgressEmitter} Progress emitter instance
 */
function createProgressEmitter(planModeId) {
    return new ProgressEmitter(planModeId);
}

module.exports = {
    ProgressEmitter,
    createProgressEmitter
};
