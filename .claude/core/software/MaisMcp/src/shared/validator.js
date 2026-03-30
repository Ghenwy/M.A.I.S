'use strict';
/**
 * MaisMcp - Request/Response Validator
 * Manual minimal validation without external dependencies.
 * Loads JSON Schema from schemas/ directory and validates data.
 */

const fs = require('fs');
const path = require('path');

const SCHEMAS_DIR = path.join(__dirname, '..', '..', 'schemas');

const _schemaCache = {};

function loadSchema(toolName, direction) {
  const cacheKey = `${toolName}.${direction}`;

  if (_schemaCache[cacheKey] !== undefined) {
    return _schemaCache[cacheKey];
  }

  const schemaFile = path.join(SCHEMAS_DIR, `${toolName}.${direction}.json`);

  if (!fs.existsSync(schemaFile)) {
    _schemaCache[cacheKey] = null;
    return null;
  }

  try {
    const raw = fs.readFileSync(schemaFile, 'utf8');
    const schema = JSON.parse(raw);
    _schemaCache[cacheKey] = schema;
    return schema;
  } catch (_err) {
    _schemaCache[cacheKey] = null;
    return null;
  }
}

function checkType(value, expectedType, fieldPath, errors) {
  if (expectedType === 'string') {
    if (typeof value !== 'string') {
      errors.push(`${fieldPath} must be a string, got ${typeof value}`);
      return false;
    }
    return true;
  }

  if (expectedType === 'integer') {
    if (!Number.isInteger(value)) {
      errors.push(`${fieldPath} must be an integer, got ${typeof value}`);
      return false;
    }
    return true;
  }

  if (expectedType === 'number') {
    if (typeof value !== 'number') {
      errors.push(`${fieldPath} must be a number, got ${typeof value}`);
      return false;
    }
    return true;
  }

  if (expectedType === 'boolean') {
    if (typeof value !== 'boolean') {
      errors.push(`${fieldPath} must be a boolean, got ${typeof value}`);
      return false;
    }
    return true;
  }

  if (expectedType === 'array') {
    if (!Array.isArray(value)) {
      errors.push(`${fieldPath} must be an array, got ${typeof value}`);
      return false;
    }
    return true;
  }

  if (expectedType === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      errors.push(`${fieldPath} must be an object`);
      return false;
    }
    return true;
  }

  return true;
}

function validateAgainstSchema(schema, data, errors) {
  if (!schema || typeof schema !== 'object') {
    return;
  }

  // Check required fields
  const requiredFields = schema.required || [];
  for (const field of requiredFields) {
    if (data[field] === undefined || data[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Check property types and constraints
  const properties = schema.properties || {};
  const propertyNames = Object.keys(properties);

  for (const propName of propertyNames) {
    const propSchema = properties[propName];
    const value = data[propName];

    if (value === undefined || value === null) {
      continue;
    }

    const typeOk = checkType(value, propSchema.type, propName, errors);

    if (!typeOk) {
      continue;
    }

    if (propSchema.type === 'string') {
      if (propSchema.minLength !== undefined && value.length < propSchema.minLength) {
        errors.push(`${propName} must have at least ${propSchema.minLength} character(s)`);
      }
      if (propSchema.maxLength !== undefined && value.length > propSchema.maxLength) {
        errors.push(`${propName} must not exceed ${propSchema.maxLength} character(s)`);
      }
      if (propSchema.enum !== undefined && !propSchema.enum.includes(value)) {
        errors.push(`${propName} must be one of: ${propSchema.enum.join(', ')}`);
      }
    }

    if (propSchema.type === 'integer' || propSchema.type === 'number') {
      if (propSchema.minimum !== undefined && value < propSchema.minimum) {
        errors.push(`${propName} must be >= ${propSchema.minimum}`);
      }
      if (propSchema.maximum !== undefined && value > propSchema.maximum) {
        errors.push(`${propName} must be <= ${propSchema.maximum}`);
      }
    }

    if (propSchema.type === 'object' && propSchema.properties) {
      validateAgainstSchema(propSchema, value, errors);
    }
  }

  // Check additionalProperties: false
  if (schema.additionalProperties === false) {
    const dataKeys = Object.keys(data);
    for (const key of dataKeys) {
      if (!properties[key]) {
        errors.push(`Additional property not allowed: ${key}`);
      }
    }
  }
}

/**
 * Validate data against the schema for a given tool and direction.
 *
 * @param {string} toolName - e.g. 'mais_memory_search'
 * @param {string} direction - 'request' | 'response'
 * @param {object} data - Data to validate
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validate(toolName, direction, data) {
  const schema = loadSchema(toolName, direction);

  if (!schema) {
    // Permissive: unknown tool or missing schema
    return { valid: true, errors: [] };
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { valid: false, errors: ['Request data must be a JSON object'] };
  }

  const errors = [];
  validateAgainstSchema(schema, data, errors);

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = { validate };
