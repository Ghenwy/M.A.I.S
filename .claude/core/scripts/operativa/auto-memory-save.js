#!/usr/bin/env node
/**
 * AUTO MEMORY SAVE - Automatic Memory Bank Writer for SubagentStop Hook
 * v1.0.0 - MAIS+ Framework
 *
 * This script is called automatically when a subagent stops.
 * It extracts agent info from the session and writes to memory-bank.
 *
 * Usage: node auto-memory-save.js
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

// Paths
const PROJECT_ROOT = process.cwd();
const MEMORY_FILE = path.join(PROJECT_ROOT, '.claude', 'Memory', 'agentMemory.json');
const FRAMEWORK_TEMP = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'agents');

// Ensure directories exist
function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

// Generate memory ID
function generateMemoryId() {
    return 'MB-' + Math.random().toString(36).substring(2, 9).toUpperCase();
}

// Find most recent session JSONL
function findLatestSession() {
    const projectSlug = PROJECT_ROOT.split(path.sep).pop().toLowerCase().replace(/[^a-z0-9]/g, '-');
    const sessionsDir = path.join(os.homedir(), '.claude', 'projects', projectSlug.replace(/\\/g, '-'));

    if (!fs.existsSync(sessionsDir)) {
        return null;
    }

    const files = fs.readdirSync(sessionsDir)
        .filter(f => f.endsWith('.jsonl'))
        .map(f => ({
            name: f,
            path: path.join(sessionsDir, f),
            mtime: fs.statSync(path.join(sessionsDir, f)).mtime.getTime()
        }))
        .sort((a, b) => b.mtime - a.mtime);

    return files.length > 0 ? files[0].path : null;
}

// Extract agent info from session
function extractAgentInfo(sessionPath) {
    if (!sessionPath || !fs.existsSync(sessionPath)) {
        return null;
    }

    try {
        const content = fs.readFileSync(sessionPath, 'utf8');
        const lines = content.trim().split('\n');

        // Look for agent-related patterns in recent lines
        const recentLines = lines.slice(-100);

        let agentName = 'unknown_agent';
        let scope = 'unknown';
        let status = 'ok';
        let refs = [];
        let notes = 'Auto-captured from session';

        for (const line of recentLines.reverse()) {
            try {
                const entry = JSON.parse(line);

                // Check for agent invocation
                if (entry.type === 'subagent_start' || entry.subagent) {
                    if (entry.agent_name) agentName = entry.agent_name;
                    if (entry.subagent?.name) agentName = entry.subagent.name;
                }

                // Check for task description
                if (entry.message?.content) {
                    const content = entry.message.content;
                    if (typeof content === 'string' && content.length > 10 && content.length < 200) {
                        scope = content.substring(0, 50).toLowerCase().replace(/[^a-z0-9]/g, '-');
                    }
                }

                // Check for file references
                if (entry.tool_name === 'Write' || entry.tool_name === 'Edit') {
                    if (entry.tool_input?.file_path) {
                        refs.push(path.basename(entry.tool_input.file_path));
                    }
                }

                // Check for errors
                if (entry.error || entry.status === 'error') {
                    status = 'warn';
                }

            } catch (e) {
                // Skip malformed lines
            }
        }

        // Dedupe refs and limit
        refs = [...new Set(refs)].slice(0, 10);

        return { agentName, scope, status, refs, notes };

    } catch (e) {
        console.error('Error reading session:', e.message);
        return null;
    }
}

// Read current memory
function readMemory() {
    if (fs.existsSync(MEMORY_FILE)) {
        try {
            return JSON.parse(fs.readFileSync(MEMORY_FILE, 'utf8'));
        } catch (e) {
            return { memory_bank: { version: '1.0', entries: [] } };
        }
    }
    return { memory_bank: { version: '1.0', entries: [] } };
}

// Write to memory
function writeMemory(memory) {
    ensureDir(path.dirname(MEMORY_FILE));
    fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 4));
}

// Main
function main() {
    console.log('=== AUTO MEMORY SAVE ===');

    // Find session
    const sessionPath = findLatestSession();
    if (!sessionPath) {
        console.log('No session found - skipping auto memory save');
        return;
    }

    console.log('Session:', path.basename(sessionPath));

    // Extract info
    const info = extractAgentInfo(sessionPath);
    if (!info) {
        console.log('Could not extract agent info - skipping');
        return;
    }

    console.log('Agent:', info.agentName);
    console.log('Scope:', info.scope);
    console.log('Status:', info.status);
    console.log('Refs:', info.refs.length > 0 ? info.refs.join(', ') : 'none');

    // Read current memory
    const memory = readMemory();

    // Create entry
    const entry = {
        id: generateMemoryId(),
        timestamp: new Date().toISOString(),
        agent: info.agentName,
        scope: info.scope,
        metrics: {
            status: info.status,
            severity: info.status === 'ok' ? 'info' : 'warning'
        },
        refs: info.refs,
        refs_missing: info.refs.length === 0,
        notes: info.notes,
        entry_hash: crypto.createHash('sha256').update(JSON.stringify(info)).digest('hex'),
        content_hash: crypto.createHash('sha256').update(info.agentName + info.scope).digest('hex').substring(0, 16)
    };

    // Add entry
    memory.memory_bank.entries.push(entry);
    memory.memory_bank.compact_count = (memory.memory_bank.compact_count || 0) + 1;

    // Update top-level fields
    memory.id = entry.id;
    memory.timestamp = entry.timestamp;
    memory.agent = entry.agent;
    memory.scope = entry.scope;
    memory.metrics = entry.metrics;
    memory.refs = entry.refs;
    memory.refs_missing = entry.refs_missing;
    memory.notes = entry.notes;
    memory.entry_hash = entry.entry_hash;
    memory.content_hash = entry.content_hash;

    // Write
    writeMemory(memory);

    console.log('Memory Saved:', entry.id);
    console.log('=== END AUTO MEMORY SAVE ===');
}

main();
