# Token Audit API - Quick Start Guide

Get up and running with the Token Audit API in 5 minutes.

---

## What Was Implemented

A complete REST API for WebOS Token Audit functionality with 5 endpoints, TypeScript client library, and comprehensive documentation.

**Total Lines of Code**: 1,633 LOC
- 410 LOC - API Routes (server-side Vite plugin)
- 283 LOC - Client Library (browser-side)
- 243 LOC - Usage Examples
- 412 LOC - API Documentation
- 285 LOC - Implementation Summary

---

## Quick Start

### 1. Start the Dev Server

```bash
cd /home/eco-user/projects/M.A.I.S/webos
npm run dev
```

Server starts at `http://localhost:5173`

### 2. Test the API

```bash
# Option A: Use the verification script
./src/api/verify-token-api.sh

# Option B: Manual curl test
curl http://localhost:5173/api/token/usage-trends?period=7d
```

### 3. Use from Svelte Component

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { fetchUsageTrends, formatTokenCount } from '@api/token-client';

  let trends;
  let loading = true;

  onMount(async () => {
    try {
      trends = await fetchUsageTrends('7d');
    } finally {
      loading = false;
    }
  });
</script>

{#if loading}
  <p>Loading...</p>
{:else if trends}
  <h2>Token Usage (7 days)</h2>
  <p>Total: {formatTokenCount(trends.summary.total_tokens)}</p>
  <p>Trend: {trends.summary.trend}</p>
{/if}
```

---

## API Endpoints Reference

| Endpoint | Method | Description | Example |
|----------|--------|-------------|---------|
| `/api/token/usage-trends` | GET | Token usage over time | `?period=7d` |
| `/api/token/audit-status` | GET | Scheduler status | - |
| `/api/token/snapshot` | POST | Save usage snapshot | `{categories: [...]}` |
| `/api/token/file-ages` | GET | File age analysis | `?directory=.claude/` |
| `/api/token/schedule/run-now` | POST | Trigger audit now | `{}` |

---

## Files Created

```
webos/src/api/
├── token-routes.ts              # Vite plugin (410 LOC)
├── token-client.ts              # Browser client (283 LOC)
├── token-usage-example.ts       # Usage examples (243 LOC)
├── TOKEN_API_README.md          # Full documentation (412 LOC)
├── IMPLEMENTATION_SUMMARY.md    # Implementation details (285 LOC)
├── TOKEN_API_QUICKSTART.md      # This file
└── verify-token-api.sh          # Test script
```

---

## Key Features

### Type Safety
- Full TypeScript support
- Zod validation for all inputs
- Type-safe client library

### Security
- Input validation on all endpoints
- SQL injection protection
- Path traversal protection
- CORS headers

### Developer Experience
- Clean, documented API
- Utility functions for formatting
- Complete error handling
- Usage examples included

---

## Common Use Cases

### 1. Display Token Trends Dashboard

```typescript
import { fetchUsageTrends, formatTokenCount } from '@api/token-client';

const trends = await fetchUsageTrends('30d');
console.log(`Total tokens: ${formatTokenCount(trends.summary.total_tokens)}`);
// Output: "Total tokens: 1.5M"
```

### 2. Check Audit Scheduler Status

```typescript
import { fetchAuditStatus } from '@api/token-client';

const status = await fetchAuditStatus();
if (status.scheduler_enabled) {
  console.log(`Next run: ${status.next_run}`);
}
```

### 3. Save Session Snapshot

```typescript
import { saveSnapshot } from '@api/token-client';

await saveSnapshot([
  { category: 'cascade', tokens: 45000, files_count: 12 },
  { category: 'rules', tokens: 32000, files_count: 8 }
]);
```

### 4. Analyze File Age Risk

```typescript
import { fetchFileAges } from '@api/token-client';

const ages = await fetchFileAges('.claude/');
console.log(`Critical files: ${ages.by_risk.critical}`);
```

---

## Testing

Run the verification script:

```bash
cd /home/eco-user/projects/M.A.I.S/webos
./src/api/verify-token-api.sh
```

Expected output:
```
=== Token Audit API Verification ===

Checking if dev server is running... YES

Running endpoint tests...
------------------------

Testing Usage Trends (7d)... PASS (HTTP 200)
Testing Audit Status... PASS (HTTP 200)
Testing Snapshot (valid)... PASS (HTTP 201)
Testing File Ages (default)... PASS (HTTP 200)
Testing Run Now... PASS (HTTP 200)

========================
Test Summary
========================
Total:   9
Passed:  9
Failed:  0

All tests passed!
```

---

## Documentation

- **Full API Reference**: `TOKEN_API_README.md`
- **Implementation Details**: `IMPLEMENTATION_SUMMARY.md`
- **Usage Examples**: `token-usage-example.ts`

---

## Integration Checklist

- [x] Vite plugin created
- [x] Added to vite.config.ts
- [x] Client library available
- [x] All 5 endpoints implemented
- [x] Zod validation schemas
- [x] Error handling
- [x] CORS headers
- [x] Documentation complete
- [x] Verification script ready

---

## Next Steps

1. **Start the server**: `npm run dev`
2. **Run verification**: `./src/api/verify-token-api.sh`
3. **Build UI components**: Use the client library in Svelte apps
4. **Add authentication**: For production deployments
5. **Implement rate limiting**: For production deployments

---

## Support

For issues:
1. Check the console for error logs
2. Verify backend scripts exist in `.claude/core/scripts/token-audit/`
3. Ensure SQLite database is writable
4. Check file permissions

---

## Version

**v1.0.0** - 2026-03-09

Initial release with complete REST API, client library, and documentation.

---

*Token Audit API | MAIS+ Framework v10.3.2 | WebOS Development Server*
