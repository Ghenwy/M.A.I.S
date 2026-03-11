#!/usr/bin/env node
'use strict';
/**
 * @owner mais_tech_one
 * Environment Detector - CI/CD vs Interactive detection
 * Missing Critical Info detection
 *
 * @module environment-detector
 * @version 1.0.0
 */

/**
 * @owner mais_tech_one
 * Detect if running in CI/CD environment or interactive session
 * @returns {boolean} true if CI/CD, false if interactive
 */
function isCIEnvironment() {
  return process.env.CI === 'true' ||
         process.env.GITHUB_ACTIONS === 'true' ||
         process.env.GITLAB_CI === 'true' ||
         process.env.BUILD_NUMBER !== undefined ||
         process.stdin.isTTY !== true;
}

/**
 * @owner mais_tech_one
 * Detect missing critical information in prompt
 * @param {string} prompt - User prompt
 * @param {Object} analysis - Prompt analysis (optional)
 * @returns {string[]} Array of missing critical info types
 */
function detectMissingCriticalInfo(prompt, analysis = {}) {
  const missing = [];

  // Stack/framework detection for UI tasks
  const isUITask = /\b(landing|pagina|page|frontend|ui|componente|component|dashboard)\b/i.test(prompt);
  const hasStack = /\b(react|vue|angular|svelte|html|css|tailwind|bootstrap|next|nuxt|astro|sveltekit)\b/i.test(prompt);
  if (isUITask && !hasStack) {
    missing.push('stack');
  }

  // Auth type detection for auth tasks
  const isAuthTask = /\b(login|auth|autenticacion|authentication|signin|signup|sign-in|sign-up)\b/i.test(prompt);
  const hasAuthType = /\b(jwt|oauth|session|token|saml|ldap|2fa|totp|basic|bearer)\b/i.test(prompt);
  if (isAuthTask && !hasAuthType) {
    missing.push('auth_type');
  }

  // Database detection for data tasks
  const isDataTask = /\b(crud|api|backend|database|base de datos|persisten|storage|model|entity)\b/i.test(prompt);
  const hasDatabase = /\b(mysql|postgres|postgresql|mongodb|redis|sqlite|sql|nosql|firebase|supabase|prisma|sequelize|typeorm)\b/i.test(prompt);
  if (isDataTask && !hasDatabase) {
    missing.push('database');
  }

  // Test type detection for testing tasks
  const isTestTask = /\b(test|tests|testing|spec|specs)\b/i.test(prompt);
  const hasTestType = /\b(unit|integration|e2e|end-to-end|functional|smoke|regression)\b/i.test(prompt);
  if (isTestTask && !hasTestType && prompt.length > 20) {
    // Only flag if prompt is long enough to be a complex test request
    missing.push('test_type');
  }

  return missing;
}

/**
 * @owner mais_tech_one
 * Get instruction for handling missing info based on environment
 * @param {string[]} missingInfo - Array of missing info types
 * @param {boolean} isCI - Whether in CI/CD environment
 * @returns {string} Instruction string
 */
function getMissingInfoInstruction(missingInfo, isCI) {
  if (missingInfo.length === 0) {
    return '';
  }

  if (isCI) {
    return `USE DEFAULTS for: [${missingInfo.join(', ')}]`;
  } else {
    return `ASK user about: [${missingInfo.join(', ')}]`;
  }
}

module.exports = {
  isCIEnvironment,
  detectMissingCriticalInfo,
  getMissingInfoInstruction,
  // Backward compatibility alias
  isCIEvironment: isCIEnvironment
};
