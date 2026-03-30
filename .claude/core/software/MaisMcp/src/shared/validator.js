'use strict';
/**
 * MaisMcp - Request/Response Validator
 * Manual minimal validation without external dependencies.
 * Loads JSON Schema from schemas/ directory and validates data.
 */

const fs = require('fs');
const path = require('path');
const logger = require('./logger');
const { createValidationError } = require('../domain/errors');

const SCHEMAS_DIR = path.join(__dirname, '..', '..', 'schemas');

// S1-11: Sentinels to distinguish missing schema file from corrupt schema file.
const SCHEMA_MISSING = Symbol('SCHEMA_MISSING');
const SCHEMA_CORRUPT = Symbol('SCHEMA_CORRUPT');

const _schemaCache = {};

function loadSchema(toolName, direction) {
  const cacheKey = toolName + '.' + direction;

  if (_schemaCache[cacheKey] !== undefined) {
    return _schemaCache[cacheKey];
  }

  const schemaFile = path.join(SCHEMAS_DIR, toolName + '.' + direction + '.json');

  if (!fs.existsSync(schemaFile)) {
    _schemaCache[cacheKey] = SCHEMA_MISSING;
    return SCHEMA_MISSING;
  }

  try {
    const raw = fs.readFileSync(schemaFile, 'utf8');
    const schema = JSON.parse(raw);
    _schemaCache[cacheKey] = schema;
    return schema;
  } catch (_err) {
    logger.warn('Schema file corrupt: ' + schemaFile);
    _schemaCache[cacheKey] = SCHEMA_CORRUPT;
    return SCHEMA_CORRUPT;
  }
}

// S2-04: TYPE_CHECKERS map replaces the if-chain in checkType (CCN ~3).
const TYPE_CHECKERS = {
  string: function checkString(value, fieldPath, errors) {
    if (typeof value !== 'string') {
      errors.push(fieldPath + ' must be a string, got ' + typeof value);
      return false;
    }
    return true;
  },
  integer: function checkInteger(value, fieldPath, errors) {
    if (!Number.isInteger(value)) {
      errors.push(fieldPath + ' must be an integer, got ' + typeof value);
      return false;
    }
    return true;
  },
  number: function checkNumber(value, fieldPath, errors) {
    if (typeof value !== 'number') {
      errors.push(fieldPath + ' must be a number, got ' + typeof value);
      return false;
    }
    return true;
  },
  boolean: function checkBoolean(value, fieldPath, errors) {
    if (typeof value !== 'boolean') {
      errors.push(fieldPath + ' must be a boolean, got ' + typeof value);
      return false;
    }
    return true;
  },
  array: function checkArray(value, fieldPath, errors) {
    if (!Array.isArray(value)) {
      errors.push(fieldPath + ' must be an array, got ' + typeof value);
      return false;
    }
    return true;
  },
  object: function checkObject(value, fieldPath, errors) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      errors.push(fieldPath + ' must be an object');
      return false;
    }
    return true;
  }
};

function checkType(value, expectedType, fieldPath, errors) {
  const checker = TYPE_CHECKERS[expectedType];
  if (!checker) {
    return true;
  }
  return checker(value, fieldPath, errors);
}

function formatFieldPath(basePath, fieldName) {
  if (!basePath) {
    return fieldName;
  }
  return basePath + '.' + fieldName;
}

// S2-01: 4 extracted helpers from validateAgainstSchema.

// S4-08: null is a valid value -- only undefined counts as absent.
function validateRequiredFields(schema, data, errors, basePath) {
  const requiredFields = schema.required || [];
  for (let i = 0; i < requiredFields.length; i++) {
    const field = requiredFields[i];
    if (data[field] === undefined) {
      errors.push('Missing required field: ' + formatFieldPath(basePath, field));
    }
  }
}

function validateStringConstraints(propName, propSchema, value, errors) {
  if (propSchema.minLength !== undefined && value.length < propSchema.minLength) {
    errors.push(propName + ' must have at least ' + propSchema.minLength + ' character(s)');
  }
  if (propSchema.maxLength !== undefined && value.length > propSchema.maxLength) {
    errors.push(propName + ' must not exceed ' + propSchema.maxLength + ' character(s)');
  }
  if (propSchema.enum !== undefined && !propSchema.enum.includes(value)) {
    errors.push(propName + ' must be one of: ' + propSchema.enum.join(', '));
  }
}

function validateNumericConstraints(propName, propSchema, value, errors) {
  if (propSchema.minimum !== undefined && value < propSchema.minimum) {
    errors.push(propName + ' must be >= ' + propSchema.minimum);
  }
  if (propSchema.maximum !== undefined && value > propSchema.maximum) {
    errors.push(propName + ' must be <= ' + propSchema.maximum);
  }
}

function validateAdditionalProperties(schema, data, properties, errors, basePath) {
  if (schema.additionalProperties !== false) {
    return;
  }
  const dataKeys = Object.keys(data);
  for (let i = 0; i < dataKeys.length; i++) {
    const key = dataKeys[i];
    if (!properties[key]) {
      errors.push('Additional property not allowed: ' + formatFieldPath(basePath, key));
    }
  }
}

function validateArrayItems(fieldPath, schema, value, errors) {
  if (!schema.items) {
    return;
  }

  for (let i = 0; i < value.length; i++) {
    validateValueAgainstSchema(schema.items, value[i], fieldPath + '[' + i + ']', errors);
  }
}

function validateValueAgainstSchema(schema, value, fieldPath, errors) {
  if (!schema || typeof schema !== 'object') {
    return;
  }

  const typeOk = checkType(value, schema.type, fieldPath, errors);
  if (!typeOk) {
    return;
  }

  if (schema.type === 'string') {
    validateStringConstraints(fieldPath, schema, value, errors);
  }

  if (schema.type === 'integer' || schema.type === 'number') {
    validateNumericConstraints(fieldPath, schema, value, errors);
  }

  if (schema.type === 'array') {
    validateArrayItems(fieldPath, schema, value, errors);
  }

  if (schema.type === 'object') {
    validateAgainstSchema(schema, value, errors, fieldPath);
  }
}

function validateAgainstSchema(schema, data, errors, basePath) {
  if (!schema || typeof schema !== 'object') {
    return;
  }

  validateRequiredFields(schema, data, errors, basePath);

  const properties = schema.properties || {};
  const propertyNames = Object.keys(properties);

  for (let i = 0; i < propertyNames.length; i++) {
    const propName = propertyNames[i];
    const propSchema = properties[propName];
    const value = data[propName];

    if (value === undefined || value === null) {
      continue;
    }

    validateValueAgainstSchema(propSchema, value, formatFieldPath(basePath, propName), errors);
  }

  validateAdditionalProperties(schema, data, properties, errors, basePath);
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

  // S1-11: SCHEMA_MISSING -> permissive pass (unknown tool).
  if (schema === SCHEMA_MISSING) {
    return { valid: true, errors: [] };
  }

  // S1-11: SCHEMA_CORRUPT -> fail-fast with typed error.
  if (schema === SCHEMA_CORRUPT) {
    throw createValidationError('Schema corrupt: ' + toolName + '.' + direction);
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

module.exports = {
  validate,
  validateRequiredFields,
  validateStringConstraints,
  validateNumericConstraints,
  validateAdditionalProperties,
  TYPE_CHECKERS,
  SCHEMA_MISSING,
  SCHEMA_CORRUPT
};
