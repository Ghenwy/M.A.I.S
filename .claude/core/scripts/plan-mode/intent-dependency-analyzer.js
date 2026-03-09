/**
 * @owner mais_tech_one
 * MAIS+ Intent Dependency Analyzer - Phase 3 Intelligence (MR-2)
 *
 * Analyzes intent sequences to detect dependencies between intents.
 * Implements dependency detection rules:
 * - CREATE before FIX: If FIX references file produced by CREATE
 * - ANALYZE before REFACTOR: If REFACTOR needs findings from ANALYZE
 * - File path analysis: Detect if deliverables of one intent are inputs of another
 * - Parallel detection: Intents without dependencies can be parallelized
 *
 * @version 1.0.0
 * @license MIT
 */

const path = require('path');

/**
 * @owner mais_tech_one
 * Dependency types
 * @readonly
 */
const DEPENDENCY_TYPES = {
    HARD: 'hard',  // Must come before
    SOFT: 'soft'   // Should come before
};

/**
 * @owner mais_tech_one
 * Known dependency patterns between intent types
 */
const INTENT_DEPENDENCY_PATTERNS = [
    {
        fromType: 'create',
        toType: 'fix',
        reason: 'CREATE produces file that FIX needs to modify',
        defaultConfidence: 90
    },
    {
        fromType: 'create',
        toType: 'validate',
        reason: 'CREATE produces file that VALIDATE needs to test',
        defaultConfidence: 85
    },
    {
        fromType: 'analyze',
        toType: 'refactor',
        reason: 'ANALYZE findings needed to guide REFACTOR',
        defaultConfidence: 85
    },
    {
        fromType: 'analyze',
        toType: 'fix',
        reason: 'ANALYZE identifies issues that FIX resolves',
        defaultConfidence: 90
    },
    {
        fromType: 'create',
        toType: 'migrate',
        reason: 'CREATE establishes structure for MIGRATE to follow',
        defaultConfidence: 70
    }
];

/**
 * @owner mais_tech_one
 * Extract path from single item (string or object)
 *
 * @param {any} item - Item to extract path from
 * @returns {string|null} Normalized path or null
 */
function extractSinglePath(item) {
    if (typeof item === 'string' && looksLikePath(item)) {
        return normalizePath(item);
    }
    if (typeof item === 'object' && item !== null) {
        if (item.path) return normalizePath(item.path);
        if (item.file) return normalizePath(item.file);
    }
    return null;
}

/**
 * @owner mais_tech_one
 * Extract paths from array of items
 *
 * @param {Array} items - Array of items
 * @returns {string[]} Extracted paths
 */
function extractFromArray(items) {
    const paths = [];
    for (const item of items) {
        const path = extractSinglePath(item);
        if (path) paths.push(path);
    }
    return paths;
}

/**
 * @owner mais_tech_one
 * Extract file paths from deliverables
 * Supports string arrays, objects with paths, and nested structures
 *
 * @param {any} deliverables - Deliverables from intent
 * @returns {string[]} Array of normalized file paths
 */
function extractFilePaths(deliverables) {
    if (!deliverables) return [];

    // Handle string array
    if (Array.isArray(deliverables)) {
        return extractFromArray(deliverables);
    }

    // Handle single string
    if (typeof deliverables === 'string') {
        return looksLikePath(deliverables) ? [normalizePath(deliverables)] : [];
    }

    // Handle object with paths
    const paths = [];
    if (typeof deliverables === 'object') {
        if (deliverables.path) paths.push(normalizePath(deliverables.path));
        if (deliverables.file) paths.push(normalizePath(deliverables.file));
        if (deliverables.files && Array.isArray(deliverables.files)) {
            paths.push(...extractFromArray(deliverables.files));
        }
    }

    return [...new Set(paths)];
}

/**
 * @owner mais_tech_one
 * Check if a string looks like a file path
 *
 * @param {string} str - String to check
 * @returns {boolean} True if looks like path
 */
function looksLikePath(str) {
    if (typeof str !== 'string' || str.length < 3) return false;
    // Contains path separators or common file extensions
    return str.includes('/') ||
           str.includes('\\') ||
           /\.(ts|js|json|md|yaml|yml|py|go|rs|java)$/i.test(str) ||
           /^src\//.test(str) ||
           /^\.claude\//.test(str);
}

/**
 * @owner mais_tech_one
 * Normalize path for comparison
 *
 * @param {string} p - Path to normalize
 * @returns {string} Normalized path
 */
function normalizePath(p) {
    return p.replace(/\\/g, '/').toLowerCase();
}

/**
 * @owner mais_tech_one
 * Check if two paths refer to the same file or if one is a parent
 *
 * @param {string} path1 - First path
 * @param {string} path2 - Second path
 * @returns {boolean} True if related
 */
function arePathsRelated(path1, path2) {
    const norm1 = normalizePath(path1);
    const norm2 = normalizePath(path2);

    // Exact match
    if (norm1 === norm2) return true;

    // One is prefix of other (parent directory)
    if (norm1.startsWith(norm2 + '/') || norm2.startsWith(norm1 + '/')) return true;

    // Same file with different extensions (e.g., .ts -> .js)
    const ext1 = path.extname(norm1);
    const ext2 = path.extname(norm2);
    const base1 = norm1.slice(0, -ext1.length);
    const base2 = norm2.slice(0, -ext2.length);
    if (base1 === base2) return true;

    return false;
}

/**
 * @owner mais_tech_one
 * Detect file-based dependencies between intents
 *
 * @param {object} intent1 - First intent with deliverables
 * @param {object} intent2 - Second intent with deliverables or inputs
 * @returns {object|null} Dependency object or null
 */
function detectFileDependency(intent1, intent2) {
    const paths1 = extractFilePaths(intent1.deliverables);
    const paths2 = extractFilePaths(intent2.deliverables);
    const inputs2 = extractFilePaths(intent2.inputs);

    // Check if intent2's inputs match intent1's deliverables
    for (const p1 of paths1) {
        for (const input of inputs2) {
            if (arePathsRelated(p1, input)) {
                return {
                    type: DEPENDENCY_TYPES.HARD,
                    reason: `File dependency detected: ${p1} -> ${input}`,
                    confidence: 95
                };
            }
        }
    }

    // Check if intent2 references intent1's deliverables in its own deliverables
    for (const p1 of paths1) {
        for (const p2 of paths2) {
            if (arePathsRelated(p1, p2)) {
                return {
                    type: DEPENDENCY_TYPES.HARD,
                    reason: `Same file reference detected: ${p1}`,
                    confidence: 80
                };
            }
        }
    }

    return null;
}

/**
 * @owner mais_tech_one
 * Detect type-based dependencies using known patterns
 *
 * @param {string} type1 - First intent type
 * @param {string} type2 - Second intent type
 * @returns {object|null} Dependency pattern or null
 */
function detectTypeDependency(type1, type2) {
    return INTENT_DEPENDENCY_PATTERNS.find(
        p => p.fromType === type1 && p.toType === type2
    ) || null;
}

/**
 * @owner mais_tech_one
 * Analyze a single pair of intents for dependencies
 *
 * @param {object} intent1 - First intent (potential dependency source)
 * @param {number} index1 - Index of first intent
 * @param {object} intent2 - Second intent (potential dependency target)
 * @param {number} index2 - Index of second intent
 * @returns {object|null} IntentDependency or null
 */
function analyzeIntentPair(intent1, index1, intent2, index2) {
    // Skip if same intent
    if (index1 === index2) return null;

    const type1 = (intent1.type || '').toLowerCase();
    const type2 = (intent2.type || '').toLowerCase();

    // Check file-based dependency (higher confidence)
    const fileDep = detectFileDependency(intent1, intent2);
    if (fileDep) {
        return {
            from_intent: `intent-${index1}`,
            to_intent: `intent-${index2}`,
            type: fileDep.type,
            reason: fileDep.reason,
            confidence: fileDep.confidence
        };
    }

    // Check type-based dependency
    const typeDep = detectTypeDependency(type1, type2);
    if (typeDep && index2 < index1) {
        // Dependency exists but order is wrong (type2 should come after type1)
        return {
            from_intent: `intent-${index1}`,
            to_intent: `intent-${index2}`,
            type: DEPENDENCY_TYPES.HARD,
            reason: typeDep.reason,
            confidence: typeDep.defaultConfidence
        };
    }

    return null;
}

/**
 * @owner mais_tech_one
 * Main analyzer function - analyzes full intent sequence
 *
 * @param {Array} intentSequence - Array of intent objects
 * @returns {IntentDependency[]} Array of detected dependencies
 */
function analyzeDependencies(intentSequence) {
    if (!Array.isArray(intentSequence) || intentSequence.length < 2) {
        return [];
    }

    const dependencies = [];

    // Check all pairs
    for (let i = 0; i < intentSequence.length; i++) {
        for (let j = 0; j < intentSequence.length; j++) {
            if (i === j) continue;

            const dep = analyzeIntentPair(intentSequence[i], i, intentSequence[j], j);
            if (dep) {
                // Avoid duplicates
                const exists = dependencies.some(
                    d => d.from_intent === dep.from_intent && d.to_intent === dep.to_intent
                );
                if (!exists) {
                    dependencies.push(dep);
                }
            }
        }
    }

    return dependencies;
}

/**
 * @owner mais_tech_one
 * Check if intents can run in parallel (no dependencies between them)
 *
 * @param {number} index1 - First intent index
 * @param {number} index2 - Second intent index
 * @param {IntentDependency[]} dependencies - All detected dependencies
 * @returns {boolean} True if can run in parallel
 */
function canRunInParallel(index1, index2, dependencies) {
    const id1 = `intent-${index1}`;
    const id2 = `intent-${index2}`;

    return !dependencies.some(
        d => (d.from_intent === id1 && d.to_intent === id2) ||
             (d.from_intent === id2 && d.to_intent === id1)
    );
}

/**
 * @owner mais_tech_one
 * Identify parallel groups from intent sequence
 *
 * @param {number} intentCount - Total number of intents
 * @param {IntentDependency[]} dependencies - Detected dependencies
 * @returns {number[][]} Array of parallel groups (each group is array of indices)
 */
function identifyParallelGroups(intentCount, dependencies) {
    if (intentCount === 0) return [];
    if (intentCount === 1) return [[0]];

    const groups = [];
    const assigned = new Set();

    // Build dependency graph
    const dependsOn = {}; // intent -> set of intents it depends on
    for (let i = 0; i < intentCount; i++) {
        dependsOn[`intent-${i}`] = new Set();
    }

    for (const dep of dependencies) {
        if (dep.type === DEPENDENCY_TYPES.HARD) {
            // dep.to_intent depends on dep.from_intent
            dependsOn[dep.to_intent].add(dep.from_intent);
        }
    }

    // Greedy grouping - intents with no mutual dependencies
    for (let i = 0; i < intentCount; i++) {
        if (assigned.has(i)) continue;

        const group = [i];
        assigned.add(i);

        // Try to add more intents to this group
        for (let j = i + 1; j < intentCount; j++) {
            if (assigned.has(j)) continue;

            // Check if j can join group (no dependencies with any group member)
            const canJoin = group.every(memberIdx =>
                canRunInParallel(memberIdx, j, dependencies)
            );

            if (canJoin) {
                group.push(j);
                assigned.add(j);
            }
        }

        groups.push(group);
    }

    return groups;
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);

    if (args.includes('--help')) {
        console.log(`
MAIS+ Intent Dependency Analyzer

Usage: node intent-dependency-analyzer.js [options]

Options:
  --test               Run with sample data
  --analyze FILE       Analyze intents from JSON file
  --help               Show this help

Output:
  JSON array of IntentDependency objects
`);
        process.exit(0);
    }

    if (args.includes('--test')) {
        const testIntents = [
            { type: 'fix', deliverables: ['src/auth.ts'], objective: 'Fix auth bug' },
            { type: 'create', deliverables: ['src/auth.ts'], objective: 'Create auth module' },
            { type: 'create', deliverables: ['src/utils.ts'], objective: 'Create utils' }
        ];

        const deps = analyzeDependencies(testIntents);
        console.log(JSON.stringify(deps, null, 2));
        return;
    }

    const analyzeIdx = args.indexOf('--analyze');
    if (analyzeIdx >= 0) {
        const filePath = args[analyzeIdx + 1];
        if (!filePath) {
            console.error('Error: --analyze requires file path');
            process.exit(1);
        }

        const { readJson } = require('../shared/file-utils');
        const data = readJson(filePath, { intent_sequence: [] });
        const deps = analyzeDependencies(data.intent_sequence || data);
        console.log(JSON.stringify(deps, null, 2));
        return;
    }

    console.log('Use --help for usage information');
}

module.exports = {
    analyzeDependencies,
    analyzeIntentPair,
    extractFilePaths,
    detectFileDependency,
    detectTypeDependency,
    identifyParallelGroups,
    canRunInParallel,
    DEPENDENCY_TYPES,
    INTENT_DEPENDENCY_PATTERNS
};

if (require.main === module) {
    main();
}
