#!/usr/bin/env node

/**
 * Write the baseline definition of an installed agent: the same frontmatter
 * with the one-line body "Do the task you are given.", for
 * `benchmark-runner.js --agent <name> --agent-file <out>`.
 *
 * Usage: node baseline-agent.js <agent-name> <output-file>
 * Prints {"agent", "output"} as JSON; exit 1 on bad input.
 */

import { existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { minimalDefinition } from './benchmark-compare.js';

const here = dirname(fileURLToPath(import.meta.url));
const AGENTS_DIR = resolve(here, '..', '.claude', 'agents');
const AGENT_NAME_PATTERN = /^[a-z0-9_]+$/;

function main() {
  const [agentName, outputFile] = process.argv.slice(2);
  if (!agentName || !outputFile || !AGENT_NAME_PATTERN.test(agentName)) {
    process.stderr.write('Usage: node baseline-agent.js <agent-name> <output-file>\n');
    process.exit(1);
  }
  const agentPath = resolve(AGENTS_DIR, `${agentName}.md`);
  if (!existsSync(agentPath)) throw new Error(`agent not found: ${agentPath}`);
  const definitionText = readFileSync(agentPath, 'utf8');
  const baselineText = minimalDefinition(definitionText);
  const outputPath = resolve(outputFile);
  writeFileSync(outputPath, baselineText);
  process.stdout.write(`${JSON.stringify({ agent: agentName, output: outputPath })}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`baseline-agent: ${error.message}\n`);
  process.exit(1);
}
