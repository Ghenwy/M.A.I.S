// query.cjs -- looks a question up in a registered RAG index without an MCP client.
// It runs the same adapter the MCP tool mais_rag_query uses, so both give the same answer.
//
// Usage: node query.cjs "<question>" [--rag <name>] [--settings <path>]
// Stdout: { status, ragName, findings: [{ file, lines, summary, importance, domain, score }], meta }
// Exit: 0 answered (findings may be empty) | 1 no RAG registered, unknown RAG or adapter error | 2 bad usage.
'use strict';

const path = require('path');

const ADAPTER_PATH = path.join(
  __dirname, '..', '..', '..', 'core', 'software', 'MaisMcp', 'src', 'adapters', 'rag', 'rag-adapter.js'
);
const VALUE_FLAGS = { '--rag': 'ragName', '--settings': 'settingsPath' };

function parseArgs(argv) {
  const options = { question: '' };
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    const optionKey = VALUE_FLAGS[argument];
    if (optionKey) {
      options[optionKey] = argv[i + 1];
      i++;
      continue;
    }
    if (!options.question) {
      options.question = argument;
    }
  }
  return options;
}

async function main() {
  const cliArgs = process.argv.slice(2);
  const options = parseArgs(cliArgs);
  if (!options.question) {
    process.stderr.write('Usage: node query.cjs "<question>" [--rag <name>] [--settings <path>]\n');
    return 2;
  }

  const { RagAdapter } = require(ADAPTER_PATH);
  const adapterOptions = options.settingsPath ? { settingsPath: path.resolve(options.settingsPath) } : undefined;
  const adapter = new RagAdapter(adapterOptions);
  const result = await adapter.query(options.question, options.ragName);
  const payload = JSON.stringify(result);
  process.stdout.write(payload + '\n');
  return result.status === 'OK' ? 0 : 1;
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error) => {
    const failure = JSON.stringify({ status: 'ERROR', error: error.message });
    process.stderr.write(failure + '\n');
    process.exitCode = 1;
  });
