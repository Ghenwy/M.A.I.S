#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * COMPACT FRAMEWORK MEMORY - Manual compaction trigger
 *
 * Compacts oldest entries from frameworkMemory.json and moves them to frameworkMemoryLD.json
 *
 * Usage:
 *   node compact-framework-memory.js              # Dry-run (default)
 *   node compact-framework-memory.js --execute    # Execute compaction
 *   node compact-framework-memory.js --force      # Force regardless of size
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');

// Use process.cwd() to get actual working directory
const PROJECT_ROOT = process.cwd();
const ST_PATH = path.join(PROJECT_ROOT, '.claude/Memory/frameworkMemory.json');
const LT_PATH = path.join(PROJECT_ROOT, '.claude/Memory/frameworkMemoryLD.json');
const BACKUP_DIR = path.join(PROJECT_ROOT, '.claude/Framework/temp/backups');

const CONFIG = {
    maxEntries: 50,
    compactRatio: 0.75,
    dryRun: true
};

/**
 * @owner mais_ops_docs_one
 * Load memory JSON file
 */
function loadMemory(filePath) {
    if (!fs.existsSync(filePath)) {
        return null;
    }
    try {
        return readJson(filePath);
    } catch (e) {
        console.error('ERROR: Failed to parse', filePath);
        return null;
    }
}

/**
 * @owner mais_ops_docs_one
 * Generate summary for compacted entries
 */
function generateSummary(entries) {
    if (!entries || entries.length === 0) return '';

    const byTrigger = {};
    const byDecision = {};

    entries.forEach(e => {
        if (e.trigger) {
            byTrigger[e.trigger] = (byTrigger[e.trigger] || 0) + 1;
        }
        if (e.decision_rule) {
            byDecision[e.decision_rule] = (byDecision[e.decision_rule] || 0) + 1;
        }
    });

    const dateRange = {
        start: entries[0]?.timestamp || '',
        end: entries[entries.length - 1]?.timestamp || ''
    };

    const lines = [];
    lines.push(`KNOWLEDGE BATCH: ${entries.length} entries (${dateRange.start.substring(0, 10)} to ${dateRange.end.substring(0, 10)})`);

    if (Object.keys(byTrigger).length > 0) {
        lines.push(`TRIGGERS [${Object.keys(byTrigger).length}]:`);
        Object.entries(byTrigger).slice(0, 5).forEach(([trigger, count]) => {
            lines.push(`  - ${trigger}: ${count} entries`);
        });
    }

    if (Object.keys(byDecision).length > 0) {
        lines.push(`DECISIONS [${Object.keys(byDecision).length}]:`);
        Object.entries(byDecision).slice(0, 5).forEach(([decision, count]) => {
            lines.push(`  - ${decision.substring(0, 50)}...: ${count} entries`);
        });
    }

    return lines.join('\n');
}

/**
 * @owner mais_ops_docs_one
 * Save backup before compaction
 */
function saveBackup(stPath) {
    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const backupPath = path.join(BACKUP_DIR, `frameworkMemory-${timestamp}-pre-compact.json`);

    fs.copyFileSync(stPath, backupPath);
    console.log(`INFO: Backup created: ${backupPath}`);
}

/**
 * @owner mais_ops_docs_one
 * Main compaction function
 */
function compact(dryRun = true, force = false) {
    console.log('=== COMPACT FRAMEWORK MEMORY ===');
    console.log(`Mode: ${dryRun ? 'DRY-RUN' : 'EXECUTE'}`);

    // Load ST memory
    const stMemory = loadMemory(ST_PATH);
    if (!stMemory) {
        console.error('ERROR: Cannot load frameworkMemory.json');
        return;
    }

    const entries = stMemory.knowledge_base.entries;
    console.log(`Current entries: ${entries.length}`);
    console.log(`Max entries: ${CONFIG.maxEntries}`);
    console.log(`Compact ratio: ${CONFIG.compactRatio}`);

    // Check if compaction needed
    if (!force && entries.length < CONFIG.maxEntries) {
        console.log(`INFO: No compaction needed (${entries.length} < ${CONFIG.maxEntries})`);
        return;
    }

    // Calculate compaction
    const compactCount = Math.floor(entries.length * CONFIG.compactRatio);
    console.log(`Entries to compact: ${compactCount}`);
    console.log(`Entries to keep: ${entries.length - compactCount}`);

    if (dryRun) {
        console.log('\n=== DRY-RUN COMPLETE ===');
        console.log('Use --execute to perform actual compaction');
        return;
    }

    // Save backup
    saveBackup(ST_PATH);

    // Split entries
    const toCompact = entries.slice(0, compactCount);
    const toKeep = entries.slice(compactCount);

    // Load or create LT memory
    let ltMemory = loadMemory(LT_PATH);
    if (!ltMemory) {
        ltMemory = {
            knowledge_base: {
                version: '1.0',
                description: 'Long-term framework knowledge archive (no FIFO limit)',
                total_compactions: 0,
                entries: []
            }
        };
    }

    // Generate batch ID
    const nextNum = (ltMemory.knowledge_base.total_compactions || 0) + 1;
    const compactId = `CMPCT-K-${String(nextNum).padStart(6, '0')}`;

    // Create summary
    const summary = generateSummary(toCompact);
    const timestamp = new Date().toISOString();

    // Create batch entry
    const batchEntry = {
        id: compactId,
        timestamp,
        scope: 'knowledge/compaction',
        details: `Batch compaction #${nextNum}: ${toCompact.length} entries moved to long-term storage`,
        trigger: 'fifo_compaction',
        decision_rule: `When entries exceed ${CONFIG.maxEntries}, compact oldest ${CONFIG.compactRatio * 100}%`,
        evidence: {
            entries_compacted: toCompact.length,
            date_range_start: toCompact[0]?.timestamp || '',
            date_range_end: toCompact[toCompact.length - 1]?.timestamp || '',
            unique_triggers: [...new Set(toCompact.map(e => e.trigger).filter(Boolean))].length,
            unique_decision_rules: [...new Set(toCompact.map(e => e.decision_rule).filter(Boolean))].length
        },
        summary,
        is_compacted: true
    };

    // Add batch to LT
    ltMemory.knowledge_base.entries.push(batchEntry);
    ltMemory.knowledge_base.total_compactions = nextNum;

    // Update ST metadata
    stMemory.knowledge_base.entries = toKeep;
    if (!stMemory.knowledge_base.compact_count) {
        stMemory.knowledge_base.compact_count = 0;
    }
    stMemory.knowledge_base.compact_count++;
    stMemory.knowledge_base.last_compacted = timestamp;

    // Save files
    fs.writeFileSync(LT_PATH, JSON.stringify(ltMemory, null, 2));
    fs.writeFileSync(ST_PATH, JSON.stringify(stMemory, null, 2));

    console.log(`\n=== COMPACTION COMPLETE ===`);
    console.log(`Batch ID: ${compactId}`);
    console.log(`Entries compacted: ${toCompact.length}`);
    console.log(`Entries remaining: ${toKeep.length}`);
    console.log(`Total compactions: ${nextNum}`);
}

// Parse args
const args = process.argv.slice(2);
const execute = args.includes('--execute');
const force = args.includes('--force');

CONFIG.dryRun = !execute;

// Run
compact(CONFIG.dryRun, force);
