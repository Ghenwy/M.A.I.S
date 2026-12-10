#!/usr/bin/env node
/**
 * Stand-in for the `claude` CLI used by the adapter tests.
 * FAKE_CLAUDE_MODE picks what it does; it never calls a model.
 * The result messages copy the field names of a real `--output-format json` run.
 */

import { cpSync } from 'fs';

const mode = process.env.FAKE_CLAUDE_MODE || 'ok';
const args = process.argv.slice(2);
const formatIndex = args.indexOf('--output-format');
const outputFormat = formatIndex >= 0 ? args[formatIndex + 1] : 'text';

function resultMessage(fields) {
  return { type: 'result', subtype: 'success', is_error: false, num_turns: 1, total_cost_usd: 0.0042, session_id: 'fake-session', ...fields };
}

function emit(message) {
  if (outputFormat === 'stream-json') {
    const assistant = { type: 'assistant', message: { content: [{ type: 'text', text: 'working' }] } };
    process.stdout.write(`${JSON.stringify(assistant)}\n`);
  }
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

const modes = {
  ok: () => emit(resultMessage({ result: 'const answer = 42;' })),
  not_signed_in: () => emit(resultMessage({ is_error: true, terminal_reason: 'api_error', total_cost_usd: 0, result: 'Authentication error' })),
  over_budget: () => emit(resultMessage({ subtype: 'error_max_budget_usd', is_error: true, result: '' })),
  empty: () => emit(resultMessage({ result: '   ' })),
  plain_text: () => process.stdout.write('this is not json\n'),
  exit_2: () => {
    process.stderr.write('unknown option\n');
    process.exitCode = 2;
  },
  echo_args: () => emit(resultMessage({ result: JSON.stringify(args.slice(2)) })),
  // Acts like an agent that did the work: copies FAKE_CLAUDE_WRITE_FROM over the working folder.
  apply_solution: () => {
    cpSync(process.env.FAKE_CLAUDE_WRITE_FROM, process.cwd(), { recursive: true });
    emit(resultMessage({ result: 'Fixed the file.' }));
  },
  hang: () => setTimeout(() => {}, 60_000),
};

const run = modes[mode];
if (!run) {
  process.stderr.write(`fake-claude: unknown mode ${mode}\n`);
  process.exitCode = 64;
} else {
  run();
}
