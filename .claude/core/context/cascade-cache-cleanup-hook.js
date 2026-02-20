#!/usr/bin/env node
/**
 * CASCADE CACHE CLEANUP HOOK - Silent automatic execution
 *
 * This script is called by hooks (SessionEnd)
 * Runs silent auto-cleanup without console output
 *
 * Usage (via hooks, not manual):
 *   SessionEnd: node cascade-cache-cleanup-hook.js --days=7 --silent
 */

const fs = require('fs');
const path = require('path');

// Paths
const PROJECT_ROOT = process.cwd();
const LOG_FILE = path.join(PROJECT_ROOT, '.claude/Framework/temp/logs/cascade-cleanup.log');

// Ensure log directory exists
const logDir = path.dirname(LOG_FILE);
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
}

/**
 * Silent log to file
 */
function log(message) {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${message}\n`;
    fs.appendFileSync(LOG_FILE, logLine);
}

/**
 * Run cleanup in silent mode
 */
function runSilentCleanup(options = {}) {
    const maxAgeDays = options.days || 7;
    const cacheFile = path.join(PROJECT_ROOT, '.claude/Framework/cache/cascade-cache.json');

    if (!fs.existsSync(cacheFile)) {
        log('Cache file not found - nothing to clean');
        return { cleaned: 0, remaining: 0 };
    }

    const cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    const now = Date.now();
    const maxAge = maxAgeDays * 24 * 60 * 60 * 1000;

    const toDelete = [];
    const toKeep = [];

    for (const [key, entry] of Object.entries(cache)) {
        const age = now - (entry.timestamp || 0);
        const hits = entry.hits || 0;

        // Delete if old AND zero/few hits
        if (age > maxAge && hits <= 1) {
            toDelete.push({ key, age: Math.floor(age / 1000 / 60 / 60 / 24), hits });
        } else {
            toKeep.push(key);
        }
    }

    if (toDelete.length > 0) {
        for (const item of toDelete) {
            delete cache[item.key];
        }
        fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
        log(`CLEANUP: Removed ${toDelete.length} stale entries (>${maxAgeDays} days, <=1 hit)`);
        log(`CLEANUP: Remaining ${toKeep.length} entries`);
    } else {
        log(`CLEANUP: No stale entries found`);
    }

    return {
        cleaned: toDelete.length,
        remaining: toKeep.length,
        deleted: toDelete
    };
}

// Main
const args = process.argv.slice(2);
const daysArg = args.find(a => a.startsWith('--days='));
const maxAgeDays = daysArg ? parseInt(daysArg.split('=')[1]) : 7;
const isSilent = args.includes('--silent');

const result = runSilentCleanup({ days: maxAgeDays });

if (!isSilent) {
    console.log(`Cascade cache cleanup: ${result.cleaned} removed, ${result.remaining} remaining`);
}

process.exit(0);
