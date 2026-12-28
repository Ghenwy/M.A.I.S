# Token Audit API Documentation

WebOS API endpoints for Token Audit functionality - Token usage tracking, file age analysis, and audit scheduling.

---

## Overview

The Token Audit API provides endpoints for monitoring token usage trends, analyzing file ages by risk category, and managing audit snapshots. This API is part of the WebOS development server and is available during development.

**Base URL**: `/api/token/`

**CORS**: only for the exact origin of the WebOS server (see `docs/seguridad-api-local.md`)

**Content-Type**: `application/json`

---

## Endpoints

### 1. GET /api/token/usage-trends

Retrieve token usage trends over a specified time period.

**Query Parameters**:
- `period` (optional): Time period - `7d` (default), `30d`, or `90d`

**Request Example**:
```http
GET /api/token/usage-trends?period=30d
```

**Response**:
```json
{
  "ok": true,
  "data": {
    "period": "30d",
    "data": [
      {
        "date": "2026-03-01",
        "tokens": 5000,
        "files": 120
      },
      {
        "date": "2026-03-02",
        "tokens": 5500,
        "files": 125
      }
    ],
    "summary": {
      "total_tokens": 35000,
      "avg_tokens": 5000,
      "trend": "increasing"
    }
  }
}
```

**Trend Values**:
- `increasing`: Token usage is growing (>10% increase)
- `decreasing`: Token usage is declining (>10% decrease)
- `stable`: Token usage is relatively flat (<10% change)

**Error Response**:
```json
{
  "ok": false,
  "error": "Failed to fetch trends"
}
```

---

### 2. GET /api/token/audit-status

Retrieve the current status of the audit scheduler and last run.

**Query Parameters**: None

**Request Example**:
```http
GET /api/token/audit-status
```

**Response**:
```json
{
  "ok": true,
  "data": {
    "scheduler_enabled": true,
    "next_run": "2026-03-16T09:00:00Z",
    "last_run": "2026-03-09T15:00:00Z",
    "last_score": 85,
    "last_grade": "A"
  }
}
```

**Field Descriptions**:
- `scheduler_enabled`: Whether automatic audits are scheduled
- `next_run`: ISO 8601 timestamp of next scheduled audit (null if disabled)
- `last_run`: ISO 8601 timestamp of last completed audit (null if never run)
- `last_score`: Numerical score from last audit (0-100, null if never run)
- `last_grade`: Letter grade from last audit (A-F, null if never run)

---

### 3. POST /api/token/snapshot

Save a token usage snapshot to the trends database.

**Request Body**:
```json
{
  "categories": [
    {
      "category": "cascade",
      "tokens": 45000,
      "files_count": 12
    },
    {
      "category": "rules",
      "tokens": 32000,
      "files_count": 8
    }
  ]
}
```

**Request Example**:
```http
POST /api/token/snapshot
Content-Type: application/json

{
  "categories": [
    {
      "category": "cascade",
      "tokens": 45000,
      "files_count": 12
    }
  ]
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "id": 123
}
```

**Validation Rules**:
- At least one category required
- `category`: string, max 255 chars
- `tokens`: non-negative integer
- `files_count`: non-negative integer

**Error Response**:
```json
{
  "success": false,
  "error": "At least one category required"
}
```

---

### 4. GET /api/token/file-ages

Analyze file ages in a directory and categorize by risk level.

**Query Parameters**:
- `directory` (optional): Directory path to analyze (default: `.claude/`)

**Request Example**:
```http
GET /api/token/file-ages?directory=.claude/
```

**Response**:
```json
{
  "ok": true,
  "data": {
    "total_files": 150,
    "by_risk": {
      "low": 80,
      "medium": 40,
      "high": 20,
      "critical": 10
    },
    "oldest_files": [
      {
        "path": "/.claude/rules/rules.md",
        "age_days": 45,
        "size": "2.5 KB"
      },
      {
        "path": "/.claude/agents/CLAUDE.md",
        "age_days": 38,
        "size": "1.8 KB"
      }
    ]
  }
}
```

**Risk Categories**:
- `low`: < 30 days old
- `medium`: 30-60 days old
- `high`: 60-90 days old
- `critical`: > 90 days old

---

### 5. POST /api/token/schedule/run-now

Trigger an immediate token audit run (bypassing scheduler).

**Request Body**: None (empty JSON object `{}`)

**Request Example**:
```http
POST /api/token/schedule/run-now
Content-Type: application/json

{}
```

**Response**:
```json
{
  "success": true,
  "results": {
    "message": "Audit triggered successfully",
    "timestamp": "2026-03-09T15:30:00Z"
  }
}
```

---

## Client Library

A TypeScript client library is provided for type-safe API consumption:

```typescript
import {
  fetchUsageTrends,
  fetchAuditStatus,
  saveSnapshot,
  fetchFileAges,
  triggerAuditNow,
  formatTokenCount,
  getTrendIndicator
} from '@api/token-client';

// Fetch trends
const trends = await fetchUsageTrends('30d');
console.log(`Total: ${formatTokenCount(trends.summary.total_tokens)}`);

// Check status
const status = await fetchAuditStatus();
console.log(`Scheduler: ${status.scheduler_enabled ? 'Enabled' : 'Disabled'}`);

// Save snapshot
await saveSnapshot([
  { category: 'cascade', tokens: 45000, files_count: 12 }
]);

// Analyze file ages
const ages = await fetchFileAges('.claude/');
console.log(`Critical: ${ages.by_risk.critical}`);

// Run audit now
await triggerAuditNow();
```

---

## Error Handling

All endpoints follow a consistent error response format:

```json
{
  "ok": false,
  "error": "Error message describing what went wrong"
}
```

**HTTP Status Codes**:
- `200`: Success (GET requests)
- `201`: Created (POST requests)
- `400`: Bad Request (validation error)
- `404`: Not Found (invalid endpoint)
- `405`: Method Not Allowed (wrong HTTP method)
- `500`: Internal Server Error (server-side error)

---

## Rate Limiting

Currently no rate limiting is enforced in development mode. Production deployments should implement rate limiting to prevent abuse.

**Recommended Limits**:
- `/api/token/usage-trends`: 60 requests/minute
- `/api/token/file-ages`: 30 requests/minute (expensive operation)
- `/api/token/snapshot`: 10 requests/minute
- `/api/token/schedule/run-now`: 1 request/minute

---

## Dependencies

The Token Audit API depends on the following backend scripts:

1. **trends-store.js**: SQLite database for token usage trends
   - Location: `.claude/core/scripts/token-audit/trends/trends-store.js`
   - Database: `.claude/Framework/data/token-trends.db`

2. **file-age-analyzer.js**: File age analysis with risk categorization
   - Location: `.claude/core/scripts/token-audit/age/file-age-analyzer.js`

3. **token-audit.js**: Main audit orchestration script
   - Location: `.claude/core/scripts/token-audit/token-audit.js`

---

## Integration in the WebOS server

The Token Audit API is a route module of the WebOS server, mounted in
`src/server/server-routes.ts`:

```typescript
import { registerTokenRoutes } from '../api/token-routes.ts';

registerTokenRoutes(app); // app: the server's connect app
```

The routes do no origin or auth check of their own: the API guard
(`src/server/api-guard.ts`) runs in front of them.

---

## Testing

Example unit test for the API client:

```typescript
import { describe, it, expect } from 'vitest';
import { fetchUsageTrends } from './token-client';

describe('Token Audit API', () => {
  it('should fetch usage trends', async () => {
    // Mock fetch response
    const trends = await fetchUsageTrends('7d');
    expect(trends.period).toBe('7d');
    expect(trends.data).toBeInstanceOf(Array);
  });
});
```

---

## Security Considerations

1. **CORS**: only for the exact origin of the WebOS server, decided by the API guard
2. **Input Validation**: All inputs validated using Zod schemas
3. **SQL Injection**: Uses parameterized queries (no SQL concatenation)
4. **Path Traversal**: File paths validated against allowed roots
5. **Rate Limiting**: Should be implemented for production

---

## Future Enhancements

- [ ] WebSocket support for real-time audit progress
- [ ] Authentication/authorization for production deployments
- [ ] Rate limiting middleware
- [ ] Caching for expensive operations (file age analysis)
- [ ] Export trends data as CSV/JSON
- [ ] Historical audit reports with diff views

---

## Changelog

**v1.0.0** (2026-03-09):
- Initial implementation
- 5 endpoints: usage-trends, audit-status, snapshot, file-ages, run-now
- TypeScript client library
- Zod validation schemas
- CORS support

---

## Support

For issues or questions:
1. Check the console for error logs
2. Verify backend scripts exist and are executable
3. Ensure SQLite database is writable
4. Check file permissions for target directories

---

*Token Audit API v1.0.0 | MAIS+ Framework | WebOS Development Server*
