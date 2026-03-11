#!/usr/bin/env node

/**
 * UC-09 — Behavioral Scenario Authoring Tool
 * Creates scaffold JSON for new behavioral scenarios with validation
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SCENARIOS_DIR = path.join(__dirname, 'scenarios');
const CUSTOM_DIR = path.join(SCENARIOS_DIR, 'custom');
const SCHEMA_FILE = path.join(SCENARIOS_DIR, 'scenarios-schema.json');

// Helper: Convert name to kebab-case
function toKebabCase(str) {
  return str
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Helper: Validate scenario_id format
function isValidScenarioId(id) {
  return /^SCENARIO-CUSTOM-[a-z0-9-]+$/.test(id);
}

// Helper: Load all existing scenarios to check for duplicates
function getAllScenarioIds() {
  const ids = new Set();

  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);

    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        scanDir(filePath);
      } else if (file.endsWith('.json')) {
        try {
          const content = fs.readFileSync(filePath, 'utf8');
          const json = JSON.parse(content);
          if (json.id) {
            ids.add(json.id);
          }
        } catch {
          // Skip invalid JSON files
        }
      }
    }
  }

  scanDir(SCENARIOS_DIR);
  return ids;
}

// Helper: Load and validate schema
function loadSchema() {
  if (!fs.existsSync(SCHEMA_FILE)) {
    throw new Error(`Schema file not found: ${SCHEMA_FILE}`);
  }

  const content = fs.readFileSync(SCHEMA_FILE, 'utf8');
  return JSON.parse(content);
}

// Helper: Validate scenario against schema (manual validation)
function validateScenario(scenario, schema) {
  const errors = [];

  // Check required fields
  if (!schema.required) {
    return errors;
  }

  for (const field of schema.required) {
    if (!(field in scenario)) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Validate id format
  if (scenario.id && !isValidScenarioId(scenario.id)) {
    errors.push(`Invalid scenario_id format: ${scenario.id}`);
  }

  // Validate domain enum
  if (scenario.domain && !['back', 'front', 'qa', 'security', 'custom'].includes(scenario.domain)) {
    errors.push(`Invalid domain: ${scenario.domain} (must be one of: back, front, qa, security, custom)`);
  }

  // Validate scoring
  if (scenario.scoring) {
    if (typeof scenario.scoring.weight !== 'number' || scenario.scoring.weight < 0 || scenario.scoring.weight > 2) {
      errors.push('Scoring.weight must be a number between 0 and 2');
    }
    if (typeof scenario.scoring.pass_threshold !== 'number' || scenario.scoring.pass_threshold < 0 || scenario.scoring.pass_threshold > 1) {
      errors.push('Scoring.pass_threshold must be a number between 0 and 1');
    }
  }

  // Validate arrays
  if (scenario.expected_patterns && !Array.isArray(scenario.expected_patterns)) {
    errors.push('expected_patterns must be an array');
  }
  if (scenario.anti_patterns && !Array.isArray(scenario.anti_patterns)) {
    errors.push('anti_patterns must be an array');
  }

  return errors;
}

// Main function
async function main() {
  // Parse arguments
  const args = process.argv.slice(2);
  const nameIndex = args.indexOf('--name');

  if (nameIndex === -1 || nameIndex === args.length - 1) {
    console.error('Usage: node create-scenario.js --name <scenario-name>');
    console.error('Example: node create-scenario.js --name "error-recovery-test"');
    process.exit(1);
  }

  const name = args[nameIndex + 1];

  // Validate name
  if (!name || name.trim().length === 0) {
    console.error('Error: Scenario name cannot be empty');
    process.exit(1);
  }

  // Derive scenario_id
  const kebabName = toKebabCase(name);
  if (!kebabName) {
    console.error('Error: Invalid scenario name. Must contain at least one alphanumeric character.');
    process.exit(1);
  }

  const scenarioId = `SCENARIO-CUSTOM-${kebabName}`;

  // Check for duplicates
  const existingIds = getAllScenarioIds();
  if (existingIds.has(scenarioId)) {
    console.error(`Error: Duplicate scenario ID: ${scenarioId}`);
    process.exit(1);
  }

  // Load schema
  let schema;
  try {
    schema = loadSchema();
  } catch (err) {
    console.error(`Error loading schema: ${err.message}`);
    process.exit(1);
  }

  // Create scaffold
  const now = new Date().toISOString();
  const scaffold = {
    id: scenarioId,
    domain: 'custom',
    name: name.trim(),
    description: 'TODO: describe what this scenario evaluates',
    expected_patterns: ['TODO: add expected patterns'],
    anti_patterns: ['TODO: add anti-patterns'],
    scoring: {
      weight: 1.0,
      pass_threshold: 0.7
    },
    created_at: now,
    version: '1.0'
  };

  // Validate scaffold against schema
  const validationErrors = validateScenario(scaffold, schema);
  if (validationErrors.length > 0) {
    console.error('Error: Scaffold validation failed:');
    validationErrors.forEach(err => console.error(`  - ${err}`));
    process.exit(1);
  }

  // Ensure custom directory exists
  if (!fs.existsSync(CUSTOM_DIR)) {
    fs.mkdirSync(CUSTOM_DIR, { recursive: true });
  }

  // Save scaffold
  const outputPath = path.join(CUSTOM_DIR, `${scenarioId}.json`);
  const scaffoldJson = JSON.stringify(scaffold, null, 2);

  try {
    fs.writeFileSync(outputPath, scaffoldJson, 'utf8');
    console.log(`Success: Scenario created at ${outputPath}`);
    console.log(`\nScenario ID: ${scenarioId}`);
    console.log(`Name: ${name.trim()}`);
    console.log(`\nContent:\n${scaffoldJson}`);
    process.exit(0);
  } catch (err) {
    console.error(`Error: Failed to write scenario file: ${err.message}`);
    process.exit(1);
  }
}

await main();
