'use strict';
/**
 * @owner mais_tech_excell
 * MAIS+ Sequence Manager
 * Shared ID sequence management for generators
 *
 * Used by: id-generator.js, fix-id-generator.js, analysis-id-generator.js
 *
 * @version 1.0.0
 * @license MIT
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * @owner mais_tech_excell
 * Load sequence file
 *
 * @param {string} sequenceFile - Path to sequence JSON file
 * @returns {Object} Sequence object { next: number, last_used: timestamp }
 */
function loadSequence(sequenceFile) {
  const defaultSeq = { next: 1, last_used: null };

  if (!fs.existsSync(sequenceFile)) {
    return defaultSeq;
  }

  try {
    const content = fs.readFileSync(sequenceFile, 'utf8');
    return JSON.parse(content);
  } catch (e) {
    return defaultSeq;
  }
}

/**
 * @owner mais_tech_excell
 * Save sequence file
 *
 * @param {string} sequenceFile - Path to sequence JSON file
 * @param {Object} sequence - Sequence object to save
 * @returns {void}
 */
function saveSequence(sequenceFile, sequence) {
  const dir = path.dirname(sequenceFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  sequence.last_used = new Date().toISOString();
  const tmp = sequenceFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(sequence, null, 2), 'utf8');
  fs.renameSync(tmp, sequenceFile);
}

/**
 * @owner mais_tech_excell
 * Generate hash from name
 *
 * @param {string} name - Name to hash
 * @returns {string} 4-character hexadecimal hash
 */
function generateHash(name) {
  const hash = crypto.createHash('md5').update(name).digest('hex');
  return hash.substring(0, 4).toUpperCase();
}

/**
 * @owner mais_tech_excell
 * Get next sequence number
 *
 * @param {string} sequenceFile - Path to sequence JSON file
 * @param {boolean} dryRun - If true, don't increment the sequence
 * @returns {number} Next sequence number
 */
function getNextSequence(sequenceFile, dryRun = false) {
  const seq = loadSequence(sequenceFile);
  const next = seq.next;

  if (!dryRun) {
    seq.next++;
    saveSequence(sequenceFile, seq);
  }

  return next;
}

/**
 * @owner mais_tech_excell
 * Generate formatted ID with hash and sequence
 *
 * @param {string} name - Base name for hash
 * @param {string} sequenceFile - Path to sequence file
 * @param {string} prefix - Optional prefix for ID
 * @returns {string} Formatted ID
 */
function generateId(name, sequenceFile, prefix = '') {
  const hash = generateHash(name);
  const seq = getNextSequence(sequenceFile);
  const seqStr = String(seq).padStart(4, '0');

  return prefix ? `${prefix}-${hash}-${seqStr}` : `${hash}-${seqStr}`;
}

module.exports = {
  loadSequence,
  saveSequence,
  generateHash,
  getNextSequence,
  generateId
};
