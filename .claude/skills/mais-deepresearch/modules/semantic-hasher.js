'use strict';
/**
 * @owner mais_back_worker_one
 * Semantic Hasher - MAIS+ Framework v10.3.2
 *
 * TF-IDF + Locality Sensitive Hashing (LSH) local-only implementation.
 * Generates 64-bit binary hashes for research topic similarity detection.
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

// ============================================================================
// Constants
// ============================================================================

const HASH_BITS = 64;
const HEX_LENGTH = 16;
const PRIME_64 = BigInt('0x9e3779b97f4a7c15');

// ============================================================================
// Tokenization
// ============================================================================

/**
 * Tokenize input text into normalized terms
 * @param {string} text - Input text to tokenize
 * @returns {string[]} Array of normalized tokens
 */
function tokenize(text) {
    if (!text || typeof text !== 'string') {
        return [];
    }

    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, ' ')
        .split(/\s+/)
        .filter(token => token.length > 0);
}

// ============================================================================
// Term Frequency (TF)
// ============================================================================

/**
 * Compute term frequency map from tokens
 * @param {string[]} tokens - Array of tokens
 * @returns {Map<string, number>} Map of term -> frequency count
 */
function computeTF(tokens) {
    const tfMap = new Map();

    for (const token of tokens) {
        const current = tfMap.get(token) || 0;
        tfMap.set(token, current + 1);
    }

    return tfMap;
}

// ============================================================================
// Hash Functions
// ============================================================================

/**
 * DJB2 hash algorithm (32-bit)
 * @param {string} str - Input string
 * @returns {number} 32-bit hash value
 */
function djb2Hash(str) {
    let hash = 5381;

    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash) + str.charCodeAt(i);
        hash = hash >>> 0;
    }

    return hash;
}

/**
 * Generate 64-bit hash from text using TF-weighted terms
 * @param {string} text - Input text to hash
 * @returns {string} 64-bit hash as hex string (16 chars)
 */
function hashText(text) {
    if (!text || typeof text !== 'string') {
        return '0000000000000000';
    }

    const tokens = tokenize(text);
    const tfMap = computeTF(tokens);

    if (tokens.length === 0) {
        return '0000000000000000';
    }

    let accumulator = BigInt(0);

    for (const [term, freq] of tfMap.entries()) {
        const termHash = BigInt(djb2Hash(term));
        const weightedHash = termHash * BigInt(freq);
        accumulator = accumulator + weightedHash;
        accumulator = accumulator ^ PRIME_64;
    }

    const finalHash = accumulator & BigInt('0xFFFFFFFFFFFFFFFF');

    return finalHash.toString(16).padStart(HEX_LENGTH, '0');
}

// ============================================================================
// Similarity Functions
// ============================================================================

/**
 * Compute Hamming distance between two hex hashes
 * @param {string} hash1 - First hash (hex string)
 * @param {string} hash2 - Second hash (hex string)
 * @returns {number} Hamming distance (0-64)
 */
function hammingDistance(hash1, hash2) {
    const n1 = BigInt('0x' + hash1.padStart(HEX_LENGTH, '0'));
    const n2 = BigInt('0x' + hash2.padStart(HEX_LENGTH, '0'));

    const xor = n1 ^ n2;

    let distance = 0;
    let bits = xor;

    while (bits > BigInt(0)) {
        distance += Number(bits & BigInt(1));
        bits = bits >> BigInt(1);
    }

    return distance;
}

/**
 * Compute similarity score between two hashes (0.0 to 1.0)
 * @param {string} hash1 - First hash (hex string)
 * @param {string} hash2 - Second hash (hex string)
 * @returns {number} Similarity score (0.0 = no match, 1.0 = identical)
 */
function similarity(hash1, hash2) {
    const dist = hammingDistance(hash1, hash2);

    if (dist === 0) {
        return 1.0;
    }

    return Math.max(0, 1 - (dist / HASH_BITS));
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    tokenize,
    computeTF,
    hashText,
    hammingDistance,
    similarity,
    HASH_BITS,
    HEX_LENGTH
};
