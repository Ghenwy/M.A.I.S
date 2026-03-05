#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MEMORY MAINTENANCE HOOK - Automatic execution
 *
 * This script is called by hooks (SessionEnd, SubagentStop)
 * Runs silent auto-fix without console output
 *
 * Usage (via hooks, not manual):
 *   SessionEnd: node .claude/core/scripts/operativa/memory-maintenance-hook.js session-end
 *   SubagentStop: node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop
 */

const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

// Paths
const PROJECT_ROOT = process.cwd();
const LOG_FILE = path.join(PROJECT_ROOT, '.claude/Framework/temp/logs/memory-maintenance.log');

// Ensure log directory exists
const logDir = path.dirname(LOG_FILE);
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

/**
 * @owner mais_ops_docs_one
 * Silent log to file
 */
function log(message) {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${message}\n`;
    fs.appendFileSync(LOG_FILE, logLine);
}

/**
 * @owner mais_ops_docs_one
 * Run maintenance in silent mode
 */
function runSilentMaintenance(trigger) {
    log(`Memory maintenance triggered: ${trigger}`);

    // Import the runMaintenance function from memory-maintenance.js
    // We'll inline a simplified version for hook execution
    const MEMORY_FILES = {
        framework: {
            st: path.join(PROJECT_ROOT, '.claude/Memory/frameworkMemory.json'),
            lt: path.join(PROJECT_ROOT, '.claude/Memory/frameworkMemoryLD.json'),
            maxEntries: 50,
            maxAgeDays: 30
        },
        agent: {
            st: path.join(PROJECT_ROOT, '.claude/Memory/agentMemory.json'),
            lt: path.join(PROJECT_ROOT, '.claude/Memory/agentMemoryLD.json'),
            maxEntries: 50,
            maxAgeDays: 30
        }
    };

    function loadMemory(filePath) {
        if (!fs.existsSync(filePath)) return null;
        try {
            return readJson(filePath);
        } catch (e) {
            log(`ERROR: Failed to load ${filePath}`);
            return null;
        }
    }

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

    function checkQuality(memory) {
        if (!memory) return { passed: false, error: 'Memory not loaded' };
        const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
        const garbage = [];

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

    function removeGarbage(memoryPath, garbageIds) {
        if (garbageIds.length === 0) return { removed: 0 };
        const memory = loadMemory(memoryPath);
        if (!memory) return { removed: 0, error: 'Cannot load memory' };

        const entries = memory.knowledge_base?.entries || memory.memory_bank?.entries || [];
        const beforeCount = entries.length;
        const cleanEntries = entries.filter(e => !garbageIds.includes(e.id));

        if (cleanEntries.length === entries.length) return { removed: 0 };

        if (memory.knowledge_base) {
            memory.knowledge_base.entries = cleanEntries;
        }
        if (memory.memory_bank) {
            memory.memory_bank.entries = cleanEntries;
        }

        fs.writeFileSync(memoryPath, JSON.stringify(memory, null, 2));
        return { removed: beforeCount - cleanEntries.length };
    }

    // Run checks
    const results = {};
    const fixes = [];

    // Framework
    const fwSt = loadMemory(MEMORY_FILES.framework.st);
    results.framework = {
        size: checkSize(fwSt, MEMORY_FILES.framework),
        quality: checkQuality(fwSt)
    };

    // Agent
    const agSt = loadMemory(MEMORY_FILES.agent.st);
    results.agent = {
        size: checkSize(agSt, MEMORY_FILES.agent),
        quality: checkQuality(agSt)
    };

    // Auto-fix
    const fwGarbage = results.framework.quality.garbage || [];
    const agGarbage = results.agent.quality.garbage || [];

    if (fwGarbage.length > 0) {
        const fwFix = removeGarbage(MEMORY_FILES.framework.st, fwGarbage.map(g => g.id));
        if (fwFix.removed > 0) {
            log(`AUTO-FIX: Removed ${fwFix.removed} garbage entries from frameworkMemory`);
            fixes.push(`framework.garbage: ${fwFix.removed} removed`);
        }
    }

    if (agGarbage.length > 0) {
        const agFix = removeGarbage(MEMORY_FILES.agent.st, agGarbage.map(g => g.id));
        if (agFix.removed > 0) {
            log(`AUTO-FIX: Removed ${agFix.removed} garbage entries from agentMemory`);
            fixes.push(`agent.garbage: ${agFix.removed} removed`);
        }
    }

    if (fixes.length > 0) {
        log(`AUTO-FIX COMPLETE: ${fixes.length} actions taken`);
    } else {
        log(`MAINTENANCE: No issues found`);
    }

    return { results, fixes };
}

// Main
const trigger = process.argv[2] || 'unknown';
runSilentMaintenance(trigger);
