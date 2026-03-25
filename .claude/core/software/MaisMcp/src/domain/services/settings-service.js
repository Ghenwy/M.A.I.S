'use strict';
/**
 * MaisMcp - SettingsService
 * Use case: orchestrates SettingsPort to retrieve framework settings.
 * Secrets are redacted at the adapter layer (SEC-TOKEN-001).
 * Pure domain logic -- no I/O, no direct dependencies on infrastructure.
 */

class SettingsService {
  /**
   * @param {import('../ports/settings-port').SettingsPort} settingsPort
   */
  constructor(settingsPort) {
    this._settingsPort = settingsPort;
  }

  /**
   * Get framework settings. Secrets are always redacted.
   *
   * @param {boolean} [refresh=false] - Force re-read from disk
   * @returns {Promise<{settings: object}>}
   */
  async get(refresh) {
    const forceRefresh = refresh === true;
    const result = await this._settingsPort.get(forceRefresh);
    return result;
  }
}

module.exports = { SettingsService };
