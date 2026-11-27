# Token Usage Trends System

SQLite-based time-series database for tracking token usage patterns in MAIS+ Framework.

## Overview

The Token Usage Trends System provides persistent storage and trend analysis for token consumption across different categories (cascade, memory, sessions, etc.). It enables historical tracking, anomaly detection, and usage pattern visualization.

## Components

### 1. trends-store.js (~370 LOC)

SQLite repository for token usage history.

**Key Functions:**
- `init()` - Initialize database and create schema
- `saveSnapshot(data)` - Save a token usage snapshot
- `getTrends(period, category)` - Retrieve trends by period (7d/30d/90d/all)
- `getLatest()` - Get latest snapshot per category
- `getStatsByCategory(period)` - Get aggregated statistics
- `cleanup(days)` - Delete old snapshots

**Database Schema:**
```sql
CREATE TABLE token_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  category TEXT NOT NULL,
  tokens INTEGER NOT NULL,
  files_count INTEGER,
  metadata JSON
);

CREATE INDEX idx_token_usage_timestamp ON token_usage(timestamp);
CREATE INDEX idx_token_usage_category ON token_usage(category);
```

**Database Location:** `.claude/Framework/data/token-trends.db`

**Supported Drivers:**
- `better-sqlite3` (recommended, synchronous API)
- `sqlite3` (fallback, async API)

### 2. trends-aggregator.js (~330 LOC)

Trend calculation and data aggregation utilities.

**Key Functions:**
- `aggregate(results)` - Aggregate audit results into snapshots
- `calculateTrends(historical)` - Calculate trend direction and predictions
- `categorizeUsage(tokens, limit)` - Categorize by severity (low/medium/high/critical)
- `calculateDelta(current, previous)` - Calculate percentage change
- `generateSummary(snapshots)` - Generate summary statistics
- `detectAnomalies(snapshots, threshold)` - Detect spikes and drops

**Severity Categories:**
- `critical` (>=100%): Immediate cleanup required
- `high` (>=90%): Cleanup recommended
- `medium` (>=75%): Monitor closely
- `moderate` (>=50%): Normal
- `low` (<50%): Healthy

**Trend Predictions:**
- `strong_growth`: >10% increase rate
- `moderate_growth`: 3-10% increase rate
- `stable`: -3% to +3% rate
- `moderate_decline`: -3% to -10% rate
- `strong_decline`: <-10% rate

### 3. trends-api.js (~300 LOC)

Express routes for HTTP API integration.

**Endpoints:**

- `GET /api/token/trends?period=7d&category=cascade`
  - Retrieve trend data with calculations

- `GET /api/token/stats?period=30d`
  - Get aggregated statistics by category

- `GET /api/token/latest`
  - Get latest snapshot per category with severity

- `GET /api/token/health`
  - System health check

- `POST /api/token/snapshot`
  - Save a new snapshot
  - Body: `{ category, tokens, files_count?, metadata? }`

- `POST /api/token/aggregate`
  - Aggregate and save audit results
  - Body: Audit results from token-audit.js

- `DELETE /api/token/cleanup?days=90`
  - Delete old snapshots

**Usage:**
```javascript
const express = require('express');
const { createRouter } = require('./trends-api');

const app = express();
app.use(express.json());
app.use('/api/token', await createRouter({ autoInit: true }));

app.listen(3334);
```

**Standalone Server:**
```javascript
const { createServer } = require('./trends-api');
const server = await createServer({ port: 3334 });
server.start();
```

## Usage Examples

### Saving Snapshots

```javascript
const { saveSnapshot } = require('./trends-store');

await saveSnapshot({
  category: 'cascade',
  tokens: 45000,
  files_count: 12,
  metadata: { healthy: true }
});
```

### Retrieving Trends

```javascript
const { getTrends, calculateTrends } = require('./trends-store');
const { calculateTrends } = require('./trends-aggregator');

// Get last 7 days of data
const snapshots = await getTrends('7d');

// Calculate trends
const trends = calculateTrends(snapshots);

// Output:
// {
//   cascade: {
//     category: 'cascade',
//     current: 47000,
//     previous: 45000,
//     delta_percent: 4.4,
//     direction: 'increasing',
//     trend: 'moderate_growth'
//   }
// }
```

### Detecting Anomalies

```javascript
const { detectAnomalies } = require('./trends-aggregator');

const anomalies = detectAnomalies(snapshots, 50); // 50% threshold

// Output:
// [
//   {
//     timestamp: '2026-03-02T10:00:00Z',
//     category: 'cascade',
//     current: 80000,
//     previous: 40000,
//     delta_percent: 100,
//     type: 'spike'
//   }
// ]
```

### Aggregating Audit Results

```javascript
const { aggregate } = require('./trends-aggregator');
const { saveSnapshot } = require('./trends-store');

const auditResults = {
  cascade: { total_tokens: 45000, files: [...], healthy: true },
  memory: { tokens: 15000, files_count: 3, over_limit: false }
};

const aggregated = aggregate(auditResults);

for (const [category, data] of Object.entries(aggregated)) {
  await saveSnapshot(data);
}
```

## Testing

Run the test suite:

```bash
node .claude/core/test/hardening/trends-store.test.js
```

Or via the test runner:

```bash
node .claude/core/test/runner.js --suite=trends-store --verbose
```

**Test Coverage:**
- SQLite operations (init, save, retrieve, cleanup)
- Trend calculations (direction, prediction, delta)
- Aggregation and categorization
- Anomaly detection
- API handlers

## Performance

- **Database:** SQLite with WAL mode for concurrent reads
- **Indexes:** Timestamp and category indexes for fast queries
- **Connection:** Synchronous API (better-sqlite3) for simplicity
- **Retention:** 90 days default, configurable via cleanup()

## Integration with WebOS

The trends API can be integrated into WebOS for real-time monitoring:

```javascript
// In WebOS server
const { createRouter } = require('./trends-api');
app.use('/api/token', await createRouter());

// Frontend can fetch trends
fetch('/api/token/trends?period=7d')
  .then(r => r.json())
  .then(data => renderTrendChart(data.trends));
```

## Maintenance

### Backup Database

```bash
cp .claude/Framework/data/token-trends.db .claude/Framework/data/token-trends.db.backup
```

### View Raw Data

```bash
sqlite3 .claude/Framework/data/token-trends.db "SELECT * FROM token_usage ORDER BY timestamp DESC LIMIT 10"
```

### Manual Cleanup

```javascript
const { cleanup } = require('./trends-store');
await cleanup(90); // Delete data older than 90 days
```

### Database Size Monitoring

```bash
ls -lh .claude/Framework/data/token-trends.db
```

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `TRENDS-NO-DRIVER` | No SQLite driver found | Install: `npm install better-sqlite3` |
| `TRENDS-INVALID-INPUT` | Missing required fields | Provide category and tokens |
| `TRENDS-API_ERROR` | Database operation failed | Check database permissions |

## Dependencies

- `better-sqlite3` (recommended) or `sqlite3` (fallback)
- `express` (optional, for API routes)

## License

MIT

## Version

1.0.0 - Initial implementation with SQLite storage, trend calculation, and HTTP API.
