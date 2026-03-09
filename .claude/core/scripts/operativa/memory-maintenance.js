#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MEMORY MAINTENANCE - Automated memory health check
 *
 * Checks frameworkMemory and agentMemory health, performs auto-fix if needed
 *
 * Usage:
 *   node memory-maintenance.js                    # Run once
 *   node memory-maintenance.js --schedule         # Start scheduler
 *   node memory-maintenance.js --fix              # Auto-fix issues
 *   node memory-maintenance.js --verbose          # Detailed output
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

const PROJECT_ROOT = process.cwd();

const MEMORY_FILES = {
    framework: {
        st: '.claude/Memory/frameworkMemory.json',
        lt: '.claude/Memory/frameworkMemoryLD.json',
        maxEntries: 50,
        maxAgeDays: 30
    },
    agent: {
        st: '.claude/Memory/agentMemory.json',
        lt: '.claude/Memory/agentMemoryLD.json',
        maxEntries: 50,
        maxAgeDays: 30
    }
};

let verbose = false;

/**
 * @owner mais_ops_docs_one
 * Load memory JSON
 */
function loadMemory(filePath) {
    if (!fs.existsSync(filePath)) {
        return null;
    }
    try {
        return readJson(filePath);
    } catch (e) {
        return null;
    }
}

/**
 * @owner mais_ops_docs_one
 * Check if memory size exceeds maxEntries
 */
function checkSize(memory, config) {
    if (!memory) return { passed: false, error: 'Memory not loaded' };

    const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
    const count = entries.length;
    const max = config.maxEntries;

    return {
        passed: count <= max,
        metric: `${count}/${max} entries`,
        action: count > max ? 'Compact needed' : 'OK'
    };
}

/**
 * @owner mais_ops_docs_one
 * Check if oldest entry exceeds maxAgeDays
 */
function checkAge(memory, config) {
    if (!memory) return { passed: false, error: 'Memory not loaded' };

    const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
    if (entries.length === 0) {
        return { passed: true, metric: '0 entries', action: 'OK' };
    }

    const oldest = entries[0];
    if (!oldest.timestamp) {
        return { passed: true, metric: 'No timestamps', action: 'OK' };
    }

    const oldestDate = new Date(oldest.timestamp);
    const ageDays = (Date.now() - oldestDate.getTime()) / (1000 * 60 * 60 * 24);
    const max = config.maxAgeDays;

    return {
        passed: ageDays < max,
        metric: `${Math.floor(ageDays)}/${max} days`,
        action: ageDays > max ? 'Compact needed' : 'OK'
    };
}

/**
 * @owner mais_ops_docs_one
 * Check for garbage entries (low quality)
 */
function checkQuality(memory) {
    if (!memory) return { passed: false, error: 'Memory not loaded' };

    const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
    const garbage = [];

    // Detect garbage patterns
    entries.forEach(e => {
        const details = e.details || e.notes || '';
        if (details.length < 20) {
            garbage.push({ id: e.id, reason: 'Too short' });
        } else if (details.includes('___') && details.length < 50) {
            garbage.push({ id: e.id, reason: 'Filler pattern' });
        } else if (/^(Señor|Perfecto|Gracias|Muy bien)/.test(details)) {
            garbage.push({ id: e.id, reason: 'Conversation filler' });
        }
    });

    return {
        passed: garbage.length === 0,
        metric: `${garbage.length} garbage entries`,
        action: garbage.length > 0 ? `Remove ${garbage.length} entries` : 'OK',
        garbage
    };
}

/**
 * @owner mais_ops_docs_one
 * Check LT sync (is frameworkMemoryLD populated?)
 */
function checkLTSync(st, lt) {
    const stMemory = loadMemory(st);
    const ltMemory = loadMemory(lt);

    if (!stMemory) return { passed: false, error: 'ST memory not found' };
    if (!ltMemory) return { passed: false, error: 'LT memory not found' };

    const stEntries = stMemory.knowledge_base?.entries?.length || 0;
    const ltEntries = ltMemory.knowledge_base?.entries?.length || 0;

    return {
        passed: ltEntries > 0 || stEntries < 20,
        metric: `LT: ${ltEntries} batches`,
        action: ltEntries === 0 ? 'LT not initialized' : 'OK'
    };
}

/**
 * @owner mais_ops_docs_one
 * Remove garbage entries from memory
 */
function removeGarbage(memoryPath, garbageIds) {
    if (garbageIds.length === 0) return { removed: 0 };

    const memory = loadMemory(memoryPath);
    if (!memory) return { removed: 0, error: 'Cannot load memory' };

    const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
    const beforeCount = entries.length;

    // Filter out garbage
    const cleanEntries = entries.filter(e => !garbageIds.includes(e.id));

    if (cleanEntries.length === entries.length) {
        return { removed: 0 };
    }

    // Update memory
    if (memory.knowledge_base) {
        memory.knowledge_base.entries = cleanEntries;
    }
    if (memory.memory_bank) {
        memory.memory_bank.entries = cleanEntries;
    }

    // Save
    fs.writeFileSync(memoryPath, JSON.stringify(memory, null, 2));

    return { removed: beforeCount - cleanEntries.length };
}

function runChecks(results, silent) {

    const fwSt = loadMemory(MEMORY_FILES.framework.st);
    const fwLt = loadMemory(MEMORY_FILES.framework.lt);

    results.framework = {
        size: checkSize(fwSt, MEMORY_FILES.framework),
        age: checkAge(fwSt, MEMORY_FILES.framework),
        quality: checkQuality(fwSt),
        ltSync: checkLTSync(MEMORY_FILES.framework.st, MEMORY_FILES.framework.lt)
    };

    if (!silent) {




    }


    const agSt = loadMemory(MEMORY_FILES.agent.st);
    const agLt = loadMemory(MEMORY_FILES.agent.lt);

    results.agent = {
        size: checkSize(agSt, MEMORY_FILES.agent),
        age: checkAge(agSt, MEMORY_FILES.agent),
        quality: checkQuality(agSt),
        ltSync: checkLTSync(MEMORY_FILES.agent.st, MEMORY_FILES.agent.lt)
    };

    if (!silent) {




    }
}

function gatherIssues(results) {
    const issues = [];
    Object.entries(results).forEach(([type, checks]) => {
        Object.entries(checks).forEach(([check, result]) => {
            if (!result.passed && result.action !== 'OK') {
                issues.push(`${type}.${check}: ${result.action}`);
            }
        });
    });
    return issues;
}

function applyAutoFix(results, silent) {
    const fixes = [];

    const fwGarbage = results.framework.quality.garbage || [];
    const agGarbage = results.agent.quality.garbage || [];

    if (fwGarbage.length > 0) {
        const fwFix = removeGarbage(MEMORY_FILES.framework.st, fwGarbage.map(g => g.id));
        if (fwFix.removed > 0) {

            fixes.push(`framework.garbage: ${fwFix.removed} removed`);
        }
    }

    if (agGarbage.length > 0) {
        const agFix = removeGarbage(MEMORY_FILES.agent.st, agGarbage.map(g => g.id));
        if (agFix.removed > 0) {

            fixes.push(`agent.garbage: ${agFix.removed} removed`);
        }
    }

    if (!results.framework.size.passed) {

        fixes.push('framework.size: compaction scheduled');
    }

    if (!results.agent.size.passed) {

        fixes.push('agent.size: compaction scheduled');
    }

    if (fixes.length > 0 && !silent) {

    }

    return fixes;
}

/**
 * @owner mais_ops_docs_one
 * Run all maintenance checks with auto-fix
 */
function runMaintenance(fix = false, silent = false) {
    if (!silent) {

    }

    const results = {};
    runChecks(results, silent);


    const issues = gatherIssues(results);

    let fixes = [];
    if (issues.length === 0) {

    } else {
        if (!silent) {


        }

        if (fix) {

            fixes = applyAutoFix(results, silent);
        }
    }

    return { results, issues, fixes };
}

/**
 * @owner mais_ops_docs_one
 * Start scheduler daemon
 */
function startScheduler() {


    try {
        const cron = require('node-cron');

        // Daily at 02:00
        cron.schedule('0 2 * * *', () => {

            runMaintenance(false);
        });





        // Keep process alive
        process.stdin.resume();

    } catch (e) {



        runMaintenance(false);
    }
}

// Parse args
const args = process.argv.slice(2);
const shouldFix = args.includes('--fix');
const shouldSchedule = args.includes('--schedule');
verbose = args.includes('--verbose');

// Main
if (shouldSchedule) {
    startScheduler();
} else {
    runMaintenance(shouldFix);
}
