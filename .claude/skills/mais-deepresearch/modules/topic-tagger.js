'use strict';
/**
 * @owner mais-deepresearch
 * Topic Tagger - GEM-6 Feature
 *
 * Extracts and normalizes technology topics from research text.
 * No external APIs - pure regex + pattern matching.
 *
 * @version 1.0.0
 */

// ============================================================================
// Technology Patterns Database
// ============================================================================

const TECH_PATTERNS = {
    // Frontend Frameworks
    frameworks: {
        'react': { canonical: 'React', category: 'frontend', aliases: ['reactjs', 'react.js'] },
        'vue': { canonical: 'Vue.js', category: 'frontend', aliases: ['vuejs', 'vue.js', 'vue3'] },
        'angular': { canonical: 'Angular', category: 'frontend', aliases: ['angular2', 'angular18'] },
        'svelte': { canonical: 'Svelte', category: 'frontend', aliases: ['sveltekit', 'svelte5'] },
        'nextjs': { canonical: 'Next.js', category: 'frontend', aliases: ['next.js', 'nextjs14', 'nextjs15', 'next js'] },
        'nuxt': { canonical: 'Nuxt', category: 'frontend', aliases: ['nuxtjs', 'nuxt3'] },
        'remix': { canonical: 'Remix', category: 'frontend', aliases: ['remix run'] },
        'astro': { canonical: 'Astro', category: 'frontend', aliases: ['astrojs'] },
        'solid': { canonical: 'SolidJS', category: 'frontend', aliases: ['solidjs', 'solid-js'] },
        'qwik': { canonical: 'Qwik', category: 'frontend', aliases: ['qwikcity'] }
    },
    // Backend Frameworks
    backend: {
        'express': { canonical: 'Express.js', category: 'backend', aliases: ['expressjs', 'express.js'] },
        'fastify': { canonical: 'Fastify', category: 'backend', aliases: [] },
        'nestjs': { canonical: 'NestJS', category: 'backend', aliases: ['nest.js', 'nest js'] },
        'django': { canonical: 'Django', category: 'backend', aliases: ['django5'] },
        'flask': { canonical: 'Flask', category: 'backend', aliases: [] },
        'fastapi': { canonical: 'FastAPI', category: 'backend', aliases: ['fast api'] },
        'spring': { canonical: 'Spring Boot', category: 'backend', aliases: ['springboot', 'spring-boot'] },
        'rails': { canonical: 'Rails', category: 'backend', aliases: ['ruby on rails', 'ror'] },
        'laravel': { canonical: 'Laravel', category: 'backend', aliases: [] },
        'gin': { canonical: 'Gin', category: 'backend', aliases: ['gin-gonic'] }
    },
    // Languages
    languages: {
        'typescript': { canonical: 'TypeScript', category: 'language', aliases: ['ts'] },
        'javascript': { canonical: 'JavaScript', category: 'language', aliases: ['js', 'ecmascript'] },
        'python': { canonical: 'Python', category: 'language', aliases: ['py'] },
        'rust': { canonical: 'Rust', category: 'language', aliases: [] },
        'go': { canonical: 'Go', category: 'language', aliases: ['golang'] },
        'java': { canonical: 'Java', category: 'language', aliases: [] },
        'kotlin': { canonical: 'Kotlin', category: 'language', aliases: [] },
        'csharp': { canonical: 'C#', category: 'language', aliases: ['c#', 'dotnet', '.net'] },
        'ruby': { canonical: 'Ruby', category: 'language', aliases: ['rb'] },
        'php': { canonical: 'PHP', category: 'language', aliases: [] }
    },
    // Databases
    databases: {
        'postgresql': { canonical: 'PostgreSQL', category: 'database', aliases: ['postgres', 'psql'] },
        'mysql': { canonical: 'MySQL', category: 'database', aliases: [] },
        'mongodb': { canonical: 'MongoDB', category: 'database', aliases: ['mongo'] },
        'redis': { canonical: 'Redis', category: 'database', aliases: [] },
        'sqlite': { canonical: 'SQLite', category: 'database', aliases: [] },
        'dynamodb': { canonical: 'DynamoDB', category: 'database', aliases: ['dynamo'] },
        'supabase': { canonical: 'Supabase', category: 'database', aliases: [] },
        'planetscale': { canonical: 'PlanetScale', category: 'database', aliases: [] }
    },
    // Cloud/Infrastructure
    infrastructure: {
        'aws': { canonical: 'AWS', category: 'infrastructure', aliases: ['amazon web services'] },
        'azure': { canonical: 'Azure', category: 'infrastructure', aliases: ['microsoft azure'] },
        'gcp': { canonical: 'GCP', category: 'infrastructure', aliases: ['google cloud', 'google cloud platform'] },
        'vercel': { canonical: 'Vercel', category: 'infrastructure', aliases: [] },
        'netlify': { canonical: 'Netlify', category: 'infrastructure', aliases: [] },
        'docker': { canonical: 'Docker', category: 'infrastructure', aliases: [] },
        'kubernetes': { canonical: 'Kubernetes', category: 'infrastructure', aliases: ['k8s'] },
        'terraform': { canonical: 'Terraform', category: 'infrastructure', aliases: [] }
    },
    // Build Tools
    tools: {
        'vite': { canonical: 'Vite', category: 'tool', aliases: [] },
        'webpack': { canonical: 'Webpack', category: 'tool', aliases: [] },
        'esbuild': { canonical: 'esbuild', category: 'tool', aliases: [] },
        'rollup': { canonical: 'Rollup', category: 'tool', aliases: [] },
        'parcel': { canonical: 'Parcel', category: 'tool', aliases: [] },
        'turbo': { canonical: 'Turborepo', category: 'tool', aliases: ['turborepo'] },
        'pnpm': { canonical: 'pnpm', category: 'tool', aliases: [] },
        'bun': { canonical: 'Bun', category: 'tool', aliases: [] }
    },
    // Concepts/Patterns
    concepts: {
        'ssr': { canonical: 'SSR', category: 'concept', aliases: ['server-side rendering', 'server side rendering'] },
        'ssg': { canonical: 'SSG', category: 'concept', aliases: ['static site generation', 'static site generator'] },
        'isr': { canonical: 'ISR', category: 'concept', aliases: ['incremental static regeneration'] },
        'spa': { canonical: 'SPA', category: 'concept', aliases: ['single page application'] },
        'api': { canonical: 'API', category: 'concept', aliases: [] },
        'graphql': { canonical: 'GraphQL', category: 'concept', aliases: ['gql'] },
        'rest': { canonical: 'REST', category: 'concept', aliases: ['restful'] },
        'jwt': { canonical: 'JWT', category: 'concept', aliases: ['json web token'] },
        'oauth': { canonical: 'OAuth', category: 'concept', aliases: ['oauth2', 'oauth 2.0'] },
        'ci/cd': { canonical: 'CI/CD', category: 'concept', aliases: ['cicd', 'ci cd', 'continuous integration'] }
    }
};

// Flatten patterns for fast lookup
const ALL_PATTERNS = {};
for (const group of Object.values(TECH_PATTERNS)) {
    for (const [key, value] of Object.entries(group)) {
        ALL_PATTERNS[key.toLowerCase()] = value;
        for (const alias of value.aliases) {
            ALL_PATTERNS[alias.toLowerCase()] = value;
        }
    }
}

// ============================================================================
// Extraction Functions
// ============================================================================

/**
 * Normalize text for matching
 * @param {string} text
 * @returns {string}
 */
function normalizeText(text) {
    if (!text) return '';
    return text
        .toLowerCase()
        .replace(/['']/g, "'")
        .replace(/[""]/g, '"')
        .replace(/[–—]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Extract potential tech terms from text using patterns
 * @param {string} text
 * @returns {string[]}
 */
function extractCandidates(text) {
    const normalized = normalizeText(text);
    const candidates = new Set();

    // Direct pattern matches
    for (const pattern of Object.keys(ALL_PATTERNS)) {
        const regex = new RegExp(`\\b${escapeRegex(pattern)}\\b`, 'gi');
        if (regex.test(normalized)) {
            candidates.add(pattern);
        }
    }

    // Version patterns (e.g., "Next.js 14", "React 18")
    const versionPattern = /(\w+(?:\.js)?)\s+(\d+(?:\.\d+)?)/gi;
    let match;
    while ((match = versionPattern.exec(normalized)) !== null) {
        candidates.add(match[1].toLowerCase());
    }

    // Capitalized tech names (e.g., "TypeScript", "PostgreSQL")
    const capsPattern = /\b([A-Z][a-z]+(?:[A-Z][a-z]+)*(?:\.js|\.ts)?)\b/g;
    while ((match = capsPattern.exec(text)) !== null) {
        const lowered = match[1].toLowerCase();
        if (ALL_PATTERNS[lowered]) {
            candidates.add(lowered);
        }
    }

    return Array.from(candidates);
}

/**
 * Escape regex special characters
 * @param {string} str
 * @returns {string}
 */
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract topics from research text
 * @param {string} text - Research text (summary, findings, etc.)
 * @param {object} options - { minConfidence: number }
 * @returns {{topics: Array, stats: object}}
 */
function extractTopics(text, options = {}) {
    const minConfidence = options.minConfidence || 0.5;
    const candidates = extractCandidates(text);
    const topics = [];
    const seen = new Set();

    for (const candidate of candidates) {
        const pattern = ALL_PATTERNS[candidate];
        if (!pattern) continue;

        const canonicalKey = pattern.canonical.toLowerCase();
        if (seen.has(canonicalKey)) continue;
        seen.add(canonicalKey);

        // Confidence based on how it was found
        let confidence = 0.8;
        if (candidate === canonicalKey) confidence = 1.0;
        else if (pattern.aliases.includes(candidate)) confidence = 0.9;

        if (confidence >= minConfidence) {
            topics.push({
                canonical: pattern.canonical,
                matched_as: candidate,
                category: pattern.category,
                confidence
            });
        }
    }

    // Sort by confidence
    topics.sort((a, b) => b.confidence - a.confidence);

    return {
        topics,
        stats: {
            total_candidates: candidates.length,
            unique_topics: topics.length,
            categories: [...new Set(topics.map(t => t.category))]
        }
    };
}

/**
 * Get canonical form of a topic
 * @param {string} term
 * @returns {string|null}
 */
function getCanonical(term) {
    const normalized = term.toLowerCase();
    const pattern = ALL_PATTERNS[normalized];
    return pattern ? pattern.canonical : null;
}

/**
 * Get all known topics by category
 * @param {string} category
 * @returns {string[]}
 */
function getTopicsByCategory(category) {
    const topics = [];
    const group = TECH_PATTERNS[category];
    if (!group) return [];

    for (const pattern of Object.values(group)) {
        topics.push(pattern.canonical);
    }
    return topics;
}

/**
 * Get all categories
 * @returns {string[]}
 */
function getCategories() {
    return Object.keys(TECH_PATTERNS);
}

// ============================================================================
// Exports
// ============================================================================

module.exports = {
    extractTopics,
    extractCandidates,
    getCanonical,
    getTopicsByCategory,
    getCategories,
    normalizeText,
    TECH_PATTERNS,
    ALL_PATTERNS
};
