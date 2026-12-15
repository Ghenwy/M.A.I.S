'use strict';
/**
 * @owner mais_ops_docs_one
 * Session Core - MAIS+ Framework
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
    STRUCTURED_KNOWLEDGE_HEURISTICS,
    QUALITY_CONFIG,
} = require('./session-heuristics');

// ============================================================================
// Analyzer Core
// ============================================================================

const globalPatternCache = new Map();
const WORD_CHARACTER = /[\p{L}\p{N}_]/u;

function toGlobalPattern(pattern) {
    const cached = globalPatternCache.get(pattern);
    if (cached) return cached;

    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    const globalPattern = new RegExp(pattern.source, flags);
    globalPatternCache.set(pattern, globalPattern);
    return globalPattern;
}

function isWordCharacter(character) {
    if (!character) return false;
    return WORD_CHARACTER.test(character);
}

/**
 * A match edge that is a word character must not continue into a longer word.
 * An edge that is whitespace or punctuation ("decided ", ".yaml", "GET /") is
 * already a boundary and is accepted as it is.
 */
function isWholeWordMatch(content, matchStart, matchEnd) {
    if (matchEnd === matchStart) return true;

    const firstCharacter = content[matchStart];
    const previousCharacter = content[matchStart - 1];
    const startsInsideWord = isWordCharacter(firstCharacter) && isWordCharacter(previousCharacter);
    if (startsInsideWord) return false;

    const lastCharacter = content[matchEnd - 1];
    const nextCharacter = content[matchEnd];
    const endsInsideWord = isWordCharacter(lastCharacter) && isWordCharacter(nextCharacter);
    return !endsInsideWord;
}

/**
 * @owner mais_ops_docs_one
 * First match of the pattern that is not part of a longer word. The heuristics
 * are written as bare alternations ("no", "ole", "mal"), which matched inside
 * longer words ("another", "console", "normal") and produced false findings.
 * Word characters are Unicode-aware so accented Spanish words count as words.
 * @returns {RegExpMatchArray|null}
 */
function findWholeWordMatch(content, pattern) {
    const globalPattern = toGlobalPattern(pattern);
    for (const match of content.matchAll(globalPattern)) {
        const matchEnd = match.index + match[0].length;
        if (isWholeWordMatch(content, match.index, matchEnd)) return match;
    }
    return null;
}

function matchPatterns(content, type, heuristics, line, lineNumber, parsed) {
    const findings = [];

    for (const heuristic of heuristics) {
        for (const pattern of heuristic.patterns) {
            const match = findWholeWordMatch(content, pattern);
            if (!match) continue;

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
                requires_extraction: heuristic.requires_extraction || false,
                structure_fields: heuristic.structure_fields || null,
            });
        }
    }
    return findings;
}

/**
 * @owner mais_ops_docs_one
 * Check if content matches low-value indicators (narrative fluff)
 */
function isLowValueContent(content) {
    for (const indicator of QUALITY_CONFIG.lowValueIndicators) {
        if (indicator.test(content)) return true;
    }
    return false;
}

/**
 * @owner mais_ops_docs_one
 * Extract structured knowledge from matched content
 * Attempts to parse decision/reason/context from the matched text
 */
function extractStructuredKnowledge(content, heuristic) {
    if (!heuristic.requires_extraction || !heuristic.structure_fields) {
        return null;
    }

    const fields = {};
    const lowerContent = content.toLowerCase();

    // Try to extract decision (what)
    const decisionPatterns = [
        /(?:usar|use|using|implementar|implement|adoptar|adopt)\s+([\w\s\-\.]+)/i,
        /(?:la solución|the solution)\s+(?:es|is)\s+([\w\s\-\.]+)/i,
        /(?:decidí|decided)\s+([\w\s\-\.]+)/i,
    ];

    for (const pattern of decisionPatterns) {
        const match = content.match(pattern);
        if (match) {
            fields.decision = match[1].trim().substring(0, 100);
            break;
        }
    }

    // Try to extract reason (why)
    const reasonPatterns = [
        /(?:porque|because|ya que|since|dado que|given that)\s+([\w\s\-\.]+)/i,
        /(?:para|to|con el fin de|in order to)\s+([\w\s\-\.]+)/i,
        /(?:la razón|the reason)\s+(?:es|is)\s+([\w\s\-\.]+)/i,
    ];

    for (const pattern of reasonPatterns) {
        const match = content.match(pattern);
        if (match) {
            fields.reason = match[1].trim().substring(0, 100);
            break;
        }
    }

    // Try to extract context (when/where)
    const contextPatterns = [
        /(?:cuando|when|en caso de|in case of|si|if)\s+([\w\s\-\.]+)/i,
        /(?:en este|in this|para este|for this)\s+([\w\s\-\.]+)/i,
    ];

    for (const pattern of contextPatterns) {
        const match = content.match(pattern);
        if (match) {
            fields.context = match[1].trim().substring(0, 100);
            break;
        }
    }

    return Object.keys(fields).length > 0 ? fields : null;
}

/**
 * @owner mais_ops_docs_one
 * Analyze a single JSON line and extract findings
 * v2.4.0 - Prioritizes STRUCTURED patterns over simple patterns
 */
function analyzeLine(line, lineNumber) {
    const findings = [];
    let parsed;

    try {
        parsed = JSON.parse(line);
    } catch (e) {
        return findings;
    }

    const content = extractContent(parsed);
    if (!content || content.length < 10) return findings;

    // v2.4.0 - Skip low-value narrative content
    if (isLowValueContent(content)) {
        return findings;
    }

    // v2.4.0 - FIRST: Try structured knowledge patterns (higher quality)
    const structuredFindings = matchPatterns(
        content, 'knowledge', STRUCTURED_KNOWLEDGE_HEURISTICS, line, lineNumber, parsed
    );

    // If structured match found, use it (skip simple patterns for this content)
    const hasStructuredKnowledge = structuredFindings.some(f => f.requires_extraction);

    if (hasStructuredKnowledge) {
        // Enhance structured findings with extracted fields
        for (const finding of structuredFindings) {
            if (finding.requires_extraction) {
                const structured = extractStructuredKnowledge(content, { structure_fields: finding.structure_fields });
                if (structured) {
                    finding.structured_data = structured;
                    finding.confidence = Math.min(1.0, finding.confidence + 0.05); // Boost for structured
                }
            }
        }
        findings.push(...structuredFindings);
    }

    // v2.4.0 - SECOND: Memory heuristics (explicit requests - always check)
    const memoryFindings = matchPatterns(content, 'memory', MEMORY_HEURISTICS, line, lineNumber, parsed);
    findings.push(...memoryFindings);

    // v2.4.0 - THIRD: Only use simple knowledge patterns if NO structured match
    if (!hasStructuredKnowledge) {
        const knowledgeFindings = matchPatterns(content, 'knowledge', KNOWLEDGE_HEURISTICS, line, lineNumber, parsed);
        // Reduce confidence for non-structured knowledge (they lack WHY)
        for (const finding of knowledgeFindings) {
            finding.confidence = finding.confidence * 0.85; // Penalty for missing structure
            finding.lacks_structure = true;
        }
        findings.push(...knowledgeFindings);
    }

    // FOURTH: Positive and negative heuristics (behavior patterns)
    const positiveFindings = matchPatterns(content, 'positive', POSITIVE_HEURISTICS, line, lineNumber, parsed);
    const negativeFindings = matchPatterns(content, 'negative', NEGATIVE_HEURISTICS, line, lineNumber, parsed);

    findings.push(...positiveFindings);
    findings.push(...negativeFindings);

    return findings;
}

/**
 * @owner mais_ops_docs_one
 * Text of one content block. A tool result counts only when it is an error: a
 * failed command is a lesson, while ordinary tool output (file dumps, listings)
 * would match the heuristics on words the user never said.
 */
function extractItemText(item) {
    if (!item) return null;
    if (typeof item === 'string') return item;
    if (item.type === 'text') return item.text;
    if (item.type === 'thinking') return item.thinking;
    if (item.type === 'tool_result' && item.is_error) return toolResultText(item.content);
    return null;
}

function toolResultText(content) {
    if (typeof content === 'string') return content;
    if (!Array.isArray(content)) return null;
    const texts = content
        .filter((block) => block.type === 'text' && block.text)
        .map((block) => block.text);
    return texts.join(' ');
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
                const itemText = extractItemText(item);
                if (itemText) parts.push(itemText);
            }
        }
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
    findWholeWordMatch,
    extractContent,
    truncate,
    analyzeLine,
    processFindings,
    countByCategory,
    avgConfidence,
    generateStats,
    generateModelPrompt,
    isLowValueContent,
    extractStructuredKnowledge,
    STRUCTURED_KNOWLEDGE_HEURISTICS,
    QUALITY_CONFIG,
};
