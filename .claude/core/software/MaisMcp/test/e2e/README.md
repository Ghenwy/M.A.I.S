# MaisMcp E2E Tests

## Prerequisites

- MaisMcp server must be startable: `node src/server/server.js`
- RAG index must be configured in `settings.local.json` (for rag-e2e tests)

## Running E2E Tests

```bash
node --test test/e2e/sprint4-rag-e2e.test.js
```

Or run all E2E tests:

```bash
node --test test/e2e/*.test.js
```

## Skip Conditions

The rag-e2e test automatically skips if the server fails to start within 5s.

## Test Architecture

E2E tests spawn a real server instance via subprocess and communicate over stdio (JSON-RPC).
Tests are isolated: each suite starts/stops its own server instance.
