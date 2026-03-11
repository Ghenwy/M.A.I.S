'use strict';
/**
 * @owner mais_tech_excell
 * INFRA-02: YAML Parser Integration (Enhanced v2.0)
 * Safe YAML loading with js-yaml, schema validation, profile loading, and alias resolution.
 *
 * @version 2.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROJECT_ROOT = process.cwd();
const CLEANCODE_DIR = path.join(PROJECT_ROOT, '.claude/core/cleanCode');
const INDEX_PATH = path.join(CLEANCODE_DIR, 'index.yaml');

// Cache for loaded profiles
const profileCache = new Map();

/**
 * Load and parse a YAML file safely
 * @param {string} absolutePath - Absolute path to YAML file
 * @returns {object|null} Parsed YAML content or null on error
 */
function loadYaml(absolutePath) {
  try {
    if (!fs.existsSync(absolutePath)) {
      return null;
    }
    const content = fs.readFileSync(absolutePath, 'utf8');
    return yaml.load(content);
  } catch (err) {
    console.error(`[yaml-loader] Error loading ${absolutePath}: ${err.message}`);
    return null;
  }
}

/**
 * Load the index.yaml to get profile registry
 * @returns {object|null} Index content with stacks and aliases
 */
function loadIndex() {
  return loadYaml(INDEX_PATH);
}

/**
 * Load a specific profile by name (resolves from index.yaml)
 * @param {string} profileName - Profile name (e.g., 'typescript', 'react')
 * @returns {object|null} Parsed profile content
 */
function loadProfile(profileName) {
  // Check cache first
  if (profileCache.has(profileName)) {
    return profileCache.get(profileName);
  }

  const index = loadIndex();
  if (!index || !index.stacks || !index.stacks[profileName]) {
    // Try direct file load as fallback
    const directPath = path.join(CLEANCODE_DIR, `${profileName}.yaml`);
    if (fs.existsSync(directPath)) {
      const profile = loadYaml(directPath);
      if (profile) {
        profileCache.set(profileName, profile);
      }
      return profile;
    }
    console.error(`[yaml-loader] Profile '${profileName}' not found in index`);
    return null;
  }

  const profileInfo = index.stacks[profileName];
  const profilePath = path.join(CLEANCODE_DIR, profileInfo.file);
  const profile = loadYaml(profilePath);

  if (profile) {
    profileCache.set(profileName, profile);
  }

  return profile;
}

/**
 * Load all profiles defined in index.yaml
 * @returns {Array<{name: string, data: object, file: string}>} Array of all profiles
 */
function loadAllProfiles() {
  const index = loadIndex();
  if (!index || !index.stacks) {
    return [];
  }

  const profiles = [];
  for (const [name, info] of Object.entries(index.stacks)) {
    const profilePath = path.join(CLEANCODE_DIR, info.file);
    const data = loadYaml(profilePath);
    if (data) {
      profiles.push({
        name,
        file: info.file,
        version: info.version,
        data
      });
    }
  }
  return profiles;
}

/**
 * Validate required fields in a profile
 * @param {object} profile - Parsed profile object
 * @returns {{valid: boolean, missing: string[], warnings: string[]}}
 */
function validateProfileSchema(profile) {
  const result = { valid: true, missing: [], warnings: [] };

  // Required fields
  const required = ['version', 'stack', 'policy'];
  for (const field of required) {
    if (!profile[field]) {
      result.missing.push(field);
      result.valid = false;
    }
  }

  // Recommended fields (warning if missing)
  const recommended = ['anti_patterns', 'relation_to_general', 'agent_binding'];
  for (const field of recommended) {
    if (!profile[field]) {
      result.warnings.push(field);
    }
  }

  // Validate gates if present
  if (profile.policy && profile.policy.gates) {
    const gates = profile.policy.gates;
    if (typeof gates.complexity_limit === 'number' && gates.complexity_limit > 20) {
      result.warnings.push('gates.complexity_limit > 20 (exceeds recommended 15)');
    }
  }

  return result;
}

/**
 * Get canonical path to cleanCode directory
 * @returns {string}
 */
function getCleanCodeDir() {
  return CLEANCODE_DIR;
}

/**
 * Resolve a profile name through aliases
 * @param {string} name - Name or alias (e.g., 'ts', 'typescript')
 * @returns {string|null} Canonical profile name
 */
function resolveProfileName(name) {
  const index = loadIndex();
  if (!index) return null;

  // Direct match
  if (index.stacks[name]) {
    return name;
  }

  // Alias match
  if (index.aliases && index.aliases[name]) {
    return index.aliases[name];
  }

  return null;
}

/**
 * Get load order for a profile (resolves inheritance chain)
 * @param {string} profileName - Profile name
 * @returns {string[]} Array of profile names in load order
 */
function getLoadOrder(profileName) {
  const profile = loadProfile(profileName);
  if (!profile) {
    return [profileName];
  }

  if (profile.relation_to_general && profile.relation_to_general.load_order) {
    return profile.relation_to_general.load_order;
  }

  // Default: general + profile
  return ['general', profileName];
}

/**
 * Clear the profile cache
 */
function clearCache() {
  profileCache.clear();
}

/**
 * Get profile metadata without loading full profile
 * @param {string} profileName - Profile name
 * @returns {object|null} Profile metadata from index
 */
function getProfileMetadata(profileName) {
  const index = loadIndex();
  if (!index || !index.stacks || !index.stacks[profileName]) {
    return null;
  }
  return index.stacks[profileName];
}

/**
 * List all available profile names
 * @returns {string[]}
 */
function listProfiles() {
  const index = loadIndex();
  if (!index || !index.stacks) {
    return [];
  }
  return Object.keys(index.stacks);
}

module.exports = {
  loadYaml,
  loadIndex,
  loadProfile,
  loadAllProfiles,
  validateProfileSchema,
  getCleanCodeDir,
  resolveProfileName,
  getLoadOrder,
  clearCache,
  getProfileMetadata,
  listProfiles,
  INDEX_PATH,
  CLEANCODE_DIR,
  PROJECT_ROOT
};
