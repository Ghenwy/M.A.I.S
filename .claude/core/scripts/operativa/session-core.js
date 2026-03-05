'use strict';
/**
 * @owner mais_ops_docs_one
 * Session Core - MAIS+ Framework v10.3.2
 *
 * Core analysis functions for session processing.
 * Extracted from session-analyzer.js for modular architecture.
 *
 * Exports: extractContent, truncate, analyzeLine, processFindings,
 *          countByCategory, avgConfidence, generateStats, generateModelPrompt
 *
 * @author MAIS+ Framework
 * @version 1.0.0
 */

const {
    CONFIG,
    KNOWLEDGE_HEURISTICS,
    POSITIVE_HEURISTICS,
    NEGATIVE_HEURISTICS,
    MEMORY_HEURISTICS,
} = require('./session-heuristics');

// ============================================================================
// Analyzer Core
// ============================================================================

/**
 * @owner mais_ops_docs_one
 * Analyze a single JSON line and extract findings
 */
function analyzeLine(line, lineNumber) {
    const findings = [];
    let parsed;

    try {
        parsed = JSON.parse(line);
    } catch (e) {
        return findings; // Skip invalid JSON lines
    }

    // Extract relevant content
    const content = extractContent(parsed);
    if (!content || content.length < 10) return findings;

    // Apply all heuristic categories
    const allHeuristics = [
        { type: 'knowledge', heuristics: KNOWLEDGE_HEURISTICS },
        { type: 'positive', heuristics: POSITIVE_HEURISTICS },
        { type: 'negative', heuristics: NEGATIVE_HEURISTICS },
        { type: 'memory', heuristics: MEMORY_HEURISTICS },
    ];

    for (const { type, heuristics } of allHeuristics) {
        for (const heuristic of heuristics) {
            for (const pattern of heuristic.patterns) {
                const match = content.match(pattern);
                if (match) {
                    // Calculate position in line
                    const matchStart = match.index;
                    const matchEnd = matchStart + match[0].length;
                    const charStart = line.indexOf(content.substring(
                        Math.max(0, content.indexOf(match[0]) - 50),
                        content.indexOf(match[0]) + 50
                    ));

                    findings.push({
                        line: lineNumber,
                        column_start: Math.max(1, charStart + matchStart),
                        column_end: charStart + matchEnd,
                        type: type,
                        heuristic: heuristic.name,
                        category: heuristic.category,
                        confidence: heuristic.weight,
                        matched_text: match[0],
                        content_preview: truncate(content, CONFIG.maxContentPreview),
                        timestamp: parsed.timestamp || null,
                        message_type: parsed.type || 'unknown',
                        uuid: parsed.uuid || null,
                    });
                }
            }
        }
    }

    return findings;
}

/**
 * @owner mais_ops_docs_one
 * Extract relevant text content from parsed JSON object
 */
function extractContent(parsed) {
    const parts = [];

    // User/assistant message content
    if (parsed.message?.content) {
        const content = parsed.message.content;
        if (typeof content === 'string') {
            parts.push(content);
        } else if (Array.isArray(content)) {
            for (const item of content) {
                if (item.type === 'text' && item.text) {
                    parts.push(item.text);
                } else if (item.type === 'thinking' && item.thinking) {
                    parts.push(item.thinking);
                } else if (typeof item === 'string') {
                    parts.push(item);
                }
            }
        }
    }

    // Tool results
    if (parsed.message?.tool_use_id && parsed.message?.content) {
        parts.push(String(parsed.message.content));
    }

    // Notes field
    if (parsed.notes) {
        parts.push(parsed.notes);
    }

    return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * @owner mais_ops_docs_one
 * Truncate text to max length
 */
function truncate(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}

/**
 * @owner mais_ops_docs_one
 * Deduplicate and rank findings
 */
function processFindings(findings) {
    // Group by line+heuristic to dedupe
    const seen = new Map();

    for (const finding of findings) {
        const key = `${finding.line}:${finding.heuristic}`;
        if (!seen.has(key) || seen.get(key).confidence < finding.confidence) {
            seen.set(key, finding);
        }
    }

    // Convert to array and sort by confidence
    const result = Array.from(seen.values());
    result.sort((a, b) => b.confidence - a.confidence);

    // Limit per category
    const limited = { knowledge: [], positive: [], negative: [], memory: [] };
    const counts = { knowledge: 0, positive: 0, negative: 0, memory: 0 };

    for (const finding of result) {
        if (counts[finding.type] < CONFIG.maxFindings) {
            limited[finding.type].push(finding);
            counts[finding.type]++;
        }
    }

    return limited;
}

/**
 * @owner mais_ops_docs_one
 * Generate summary statistics
 */
function generateStats(findings) {
    return {
        total: findings.knowledge.length + findings.positive.length + findings.negative.length + findings.memory.length,
        by_type: {
            knowledge: findings.knowledge.length,
            positive: findings.positive.length,
            negative: findings.negative.length,
            memory: findings.memory.length,
        },
        by_category: {
            knowledge: countByCategory(findings.knowledge),
            positive: countByCategory(findings.positive),
            negative: countByCategory(findings.negative),
            memory: countByCategory(findings.memory),
        },
        confidence_avg: {
            knowledge: avgConfidence(findings.knowledge),
            positive: avgConfidence(findings.positive),
            negative: avgConfidence(findings.negative),
            memory: avgConfidence(findings.memory),
        },
    };
}

function countByCategory(findings) {
    const counts = {};
    for (const f of findings) {
        counts[f.category] = (counts[f.category] || 0) + 1;
    }
    return counts;
}

function avgConfidence(findings) {
    if (findings.length === 0) return 0;
    return findings.reduce((sum, f) => sum + f.confidence, 0) / findings.length;
}

/**
 * @owner mais_ops_docs_one
 * Generate prompt for model categorization
 */
function generateModelPrompt(findings, stats) {
    return {
        instruction: 'Review the findings below and categorize each into the appropriate memory type.',
        categories: {
            frameworkMemory: {
                prefix: 'K-XXXXXX',
                description: 'Knowledge entries: architectural decisions, patterns discovered, solutions, configurations',
                criteria: 'High confidence (>0.7), actionable knowledge, reusable patterns',
            },
            maisMemory_positive: {
                prefix: 'P-XXXXXX',
                description: 'Positive behavior patterns: successful approaches, user approvals, elegant solutions',
                criteria: 'User satisfaction indicators, successful implementations, quality patterns',
            },
            maisMemory_negative: {
                prefix: 'N-XXXXXX',
                description: 'Negative behavior patterns: errors, corrections needed, failed approaches',
                criteria: 'Error patterns, user corrections, inefficiencies to avoid',
            },
            explicitMemory: {
                prefix: 'M-XXXXXX',
                description: 'Explicit memory requests: user directly asks to remember/memorize something',
                criteria: 'User says "recuerda", "graba a fuego", "memoriza", "no olvides", etc.',
            },
        },
        suggested_actions: {
            high_confidence_knowledge: findings.knowledge
                .filter(f => f.confidence >= 0.8)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'Consider for frameworkMemory entry',
                })),
            critical_negative: findings.negative
                .filter(f => f.confidence >= 0.8)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'Consider for maisMemory negative pattern',
                })),
            explicit_memory_requests: findings.memory
                .filter(f => f.confidence >= 0.9)
                .slice(0, 5)
                .map(f => ({
                    line: f.line,
                    heuristic: f.heuristic,
                    preview: f.content_preview?.substring(0, 100),
                    suggestion: 'PRIORITY: User explicitly requested to remember this',
                })),
        },
    };
}

module.exports = {
    extractContent,
    truncate,
    analyzeLine,
    processFindings,
    countByCategory,
    avgConfidence,
    generateStats,
    generateModelPrompt,
};
