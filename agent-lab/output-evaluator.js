import { execSync } from 'child_process';
import { writeFileSync, unlinkSync, existsSync } from 'fs';
import { resolve } from 'path';
import os from 'os';

/**
 * Test if a pattern matches text.
 * Tries as regex first, falls back to case-insensitive substring match.
 *
 * @param {string} text - Text to search
 * @param {string} pattern - Regex or substring
 * @returns {boolean}
 */
function matchPattern(text, pattern) {
  try {
    return new RegExp(pattern, 'i').test(text);
  } catch {
    return text.toLowerCase().includes(pattern.toLowerCase());
  }
}

/**
 * Extract all code blocks from markdown text.
 * Joins multiple blocks with newline separator.
 *
 * @param {string} text - Markdown text
 * @returns {string}
 */
function extractCodeBlocks(text) {
  const blocks = [];
  const re = /```(?:\w+)?\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    blocks.push(m[1]);
  }
  return blocks.join('\n');
}

/**
 * Evaluate agent output against expected patterns.
 * Scores: base 30 + pattern match (0-70) - anti-pattern penalty (15 each).
 *
 * @param {string} output - Agent output text
 * @param {object} scenario - Scenario with expected/anti patterns
 * @returns {{task_score: number, patterns_hit: string[], patterns_missed: string[], anti_found: string[], evidence: string, eslint_result: object|null}}
 */
export function evaluate(output, scenario) {
  const { expected_patterns = [], anti_patterns = [] } = scenario;
  const total = expected_patterns.length;

  const patterns_hit = expected_patterns.filter(p => matchPattern(output, p));
  const patterns_missed = expected_patterns.filter(p => !matchPattern(output, p));
  const anti_found = anti_patterns.filter(p => matchPattern(output, p));

  // Scoring formula: base 30 + pattern match (0-70) - anti-pattern penalty (15 each)
  const raw = total > 0
    ? (patterns_hit.length / total) * 70 - anti_found.length * 15 + 30
    : 30;

  const task_score = Math.round(Math.max(0, Math.min(100, raw)));

  // Build evidence string — 1000 chars so RSI has enough context to reason about the code
  const preview = output.length > 1000 ? output.slice(0, 997) + '...' : output;
  const evidence = `[${patterns_hit.length}/${total}]${anti_found.length ? ' [ANTI:' + anti_found.join(',') + ']' : ''} | ${preview}`;

  // Optional ESLint validation (silent fail if unavailable)
  let eslint_result = null;
  const code = extractCodeBlocks(output);
  if (code.length > 0) {
    const tmp = resolve(os.tmpdir(), `mais-eval-${Date.now()}.js`);
    try {
      writeFileSync(tmp, code, 'utf8');
      execSync(`eslint --no-eslintrc --rule '{"no-eval":"error"}' ${tmp}`, {
        encoding: 'utf8',
        timeout: 10_000
      });
      eslint_result = { passed: true, errors: [] };
    } catch (e) {
      eslint_result = { passed: false, errors: [e.stdout || e.message] };
    } finally {
      try {
        if (existsSync(tmp)) unlinkSync(tmp);
      } catch {
        // Non-fatal cleanup error
      }
    }
  }

  return {
    task_score,
    patterns_hit,
    patterns_missed,
    anti_found,
    evidence,
    eslint_result
  };
}
