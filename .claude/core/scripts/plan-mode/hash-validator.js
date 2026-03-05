/**
 * @owner mais_tech_one
 * MAIS+ Plan Mode Hash Validator
 * Validates plan integrity before execution
 *
 * @version 2.0.0
 * @license MIT
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { readJson, writeJson } = require('../shared/file-utils');

/**
 * @owner mais_tech_one
 * Calculate SHA256 hash of file
 */
function calculateHash(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * @owner mais_tech_one
 * Calculate hash of plan content WITHOUT hash-related fields
 */
function calculatePlanHash(plan) {
    // Create a copy without hash-related metadata
    const planCopy = JSON.parse(JSON.stringify(plan));
    if (planCopy.metadata?.content_hash) delete planCopy.metadata.content_hash;
    if (planCopy.metadata?.hash_algorithm) delete planCopy.metadata.hash_algorithm;
    if (planCopy.metadata?.hash_calculated_at) delete planCopy.metadata.hash_calculated_at;

    const content = JSON.stringify(planCopy, null, 2);
    return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * @owner mais_tech_one
 * Validate plan integrity
 */
function validatePlan(planPath) {
    if (!fs.existsSync(planPath)) {
        return { valid: false, error: 'PLAN_NOT_FOUND' };
    }

    const plan = readJson(planPath);
    const storedHash = plan.metadata?.content_hash || plan.content_hash;

    // Calculate hash of content WITHOUT the hash field itself
    const currentHash = calculatePlanHash(plan);

    if (storedHash && storedHash !== currentHash) {
        return {
            valid: false,
            error: 'HASH_MISMATCH',
            current_hash: currentHash,
            stored_hash: storedHash,
            message: 'Plan has been modified since creation'
        };
    }

    if (!storedHash) {
        // Generate new hash
        plan.metadata = plan.metadata || {};
        plan.metadata.content_hash = currentHash;

        // Add algorithm and timestamp AFTER hash calculation
        plan.metadata.hash_algorithm = 'sha256';
        plan.metadata.hash_calculated_at = new Date().toISOString();

        writeJson(planPath, plan);

        return {
            valid: true,
            hash: currentHash,
            plan_id: plan.metadata?.project_id || 'unknown',
            created: true
        };
    }

    return {
        valid: true,
        hash: currentHash,
        plan_id: plan.metadata?.project_id || 'unknown',
        created: false
    };
}

// CLI entry point
function main() {
    const args = process.argv.slice(2);
    let planPath = null;
    let verifyHash = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--plan-path') planPath = args[++i];
        else if (args[i] === '--verify') verifyHash = args[++i];
    }

    if (!planPath) {
        console.error('Error: --plan-path is required');
        process.exit(1);
    }

    const result = validatePlan(planPath);

    if (verifyHash) {
        result.matches = result.hash === verifyHash;
        if (!result.matches) {
            result.error = 'HASH_VERIFICATION_FAILED';
        }
    }

    console.log(JSON.stringify(result, null, 2));
    process.exit(result.valid ? 0 : 1);
}

if (require.main === module) {
    main();
}

module.exports = { calculateHash, validatePlan };
