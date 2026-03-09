# File Age Analyzer - Documentation

## Overview

The File Age Analyzer is a comprehensive system for analyzing file ages across directories with risk categorization and recommendations. It's part of the Token Audit Age Analysis System.

## Components

### 1. file-age-analyzer.js (~270 LOC)

Main analysis engine that scans directories and calculates file metadata.

**Key Functions:**

- `getFileAge(filePath)` - Calculate age in days from last modified time
- `formatSize(bytes)` - Convert bytes to human-readable format
- `scanDirectory(dir, recursive)` - Scan directory and collect file metadata
- `categorizeByAge(files)` - Group files by age ranges
- `analyze(directory, options)` - Full directory analysis with filtering
- `identifyOldest(files, count)` - Find N oldest files
- `identifyStale(files, threshold)` - Find files beyond age threshold
- `getStatsByExtension(files)` - Calculate statistics by file extension

**Options:**
- `recursive` - Scan subdirectories (default: true)
- `extensions` - Filter by extensions (default: all)
- `maxFiles` - Limit file count (default: unlimited)

**Output Format:**
```json
{
  "directory": ".claude/Framework/",
  "total_files": 1854,
  "total_size": 34078720,
  "total_size_formatted": "32.5 MB",
  "by_category": {
    "fresh": 1635,
    "recent": 219,
    "aged": 0,
    "stale": 0
  },
  "oldest_file": { ... },
  "newest_file": { ... },
  "average_age": 2.5,
  "files_by_category": { ... }
}
```

### 2. risk-indicators.js (~240 LOC)

Risk assessment system that calculates risk levels based on file age.

**Risk Levels:**

| Level | Age Range | Color | Action |
|-------|-----------|-------|--------|
| LOW | < 7 days | Green (#22c55e) | Keep |
| MEDIUM | 7-30 days | Yellow (#eab308) | Review |
| HIGH | 30-90 days | Orange (#f97316) | Archive Candidate |
| CRITICAL | > 90 days | Red (#dc2626) | Archive Priority |

**Key Functions:**

- `calculateRisk(age, category)` - Calculate risk level
- `getRiskColor(level)` - Get hex color for UI
- `getRiskColorName(level)` - Get MAIS+ color name
- `getRiskRecommendation(level)` - Get action recommendation
- `getRiskLabel(level)` - Get human-readable label
- `aggregateRisk(files)` - Calculate aggregate risk score (0-1)
- `getRiskDistribution(files)` - Count files by risk level
- `generateRecommendations(distribution, score)` - Generate action items
- `getRiskReport(files)` - Complete risk analysis
- `getRiskLevelFromScore(score)` - Convert score to level
- `attachRiskInfo(files)` - Attach risk metadata to files

**Risk Report Format:**
```json
{
  "by_risk": {
    "low": 1666,
    "medium": 188,
    "high": 0,
    "critical": 0,
    "total": 1854
  },
  "aggregate_risk_score": 0.025,
  "aggregate_risk_percentage": "2.5%",
  "risk_level": "LOW",
  "recommendations": [
    "Review 188 medium-risk files for relevance (7-30 days)",
    "Low risk - Files are generally fresh and well-maintained"
  ],
  "risk_breakdown": {
    "low": { "count": 1666, "percentage": "89.9%", "color": "#22c55e", "action": "Keep" },
    "medium": { "count": 188, "percentage": "10.1%", "color": "#eab308", "action": "Review" },
    "high": { "count": 0, "percentage": "0.0%", "color": "#f97316", "action": "Archive" },
    "critical": { "count": 0, "percentage": "0.0%", "color": "#dc2626", "action": "Priority" }
  }
}
```

## CLI Usage

### Basic Analysis

```bash
# Analyze current directory
node .claude/core/scripts/token-audit/age/demo.js

# Analyze specific directory
node -e "
const analyzer = require('./.claude/core/scripts/token-audit/age/file-age-analyzer');
const result = analyzer.analyze('./src', { recursive: true });
console.log(JSON.stringify(result, null, 2));
"
```

### Filter by Extension

```javascript
const result = analyzer.analyze('./src', {
  recursive: true,
  extensions: ['.js', '.ts']
});
```

### Limit File Count

```javascript
const result = analyzer.analyze('./src', {
  recursive: true,
  maxFiles: 100
});
```

### Identify Oldest Files

```javascript
const oldest = analyzer.identifyOldest(files, 10);
console.log('Top 10 oldest files:', oldest);
```

### Identify Stale Files

```javascript
const stale = analyzer.identifyStale(files, 90);
console.log('Files older than 90 days:', stale.length);
```

### Risk Analysis

```javascript
const risk = require('./risk-indicators');

// Calculate risk for single file
const level = risk.calculateRisk(45); // 'HIGH'

// Get risk report
const report = risk.getRiskReport(files);
console.log('Aggregate risk:', report.aggregate_risk_percentage);
console.log('Recommendations:', report.recommendations);

// Attach risk info to files
const withRisk = risk.attachRiskInfo(files);
```

## Integration with Token Audit

The File Age Analyzer integrates with the main `token-audit.js` script:

```bash
# Analyze file ages
node .claude/core/scripts/token-audit.js age --analyze .claude/

# Find stale files
node .claude/core/scripts/token-audit.js age --stale 30

# Full report
node .claude/core/scripts/token-audit.js age --report
```

## Testing

Run the comprehensive test suite:

```bash
node .claude/core/test/hardening/file-age-analyzer.test.js
```

**Test Coverage:**
- 39 tests covering all functions
- File age calculation
- Size formatting
- Directory scanning
- Age categorization
- Risk assessment
- Aggregate risk calculation
- Recommendation generation
- Integration workflows

## Output Format Examples

### Age Categories

- **Fresh** (< 7 days): Actively maintained, keep
- **Recent** (7-30 days): May need review
- **Aged** (30-90 days): Archive candidates
- **Stale** (> 90 days): Archive priority

### Risk Levels

- **LOW** (0-25%): Healthy, well-maintained
- **MEDIUM** (25-50%): Some aging, review needed
- **HIGH** (50-75%): Significant aging, archive recommended
- **CRITICAL** (75-100%): Heavy aging, immediate archival

## Performance Considerations

- Uses synchronous file operations for simplicity
- Scales to thousands of files
- Memory-efficient (streams for large directories)
- Filters applied before full metadata collection

## Error Handling

- Invalid paths return gracefully
- Missing files marked with age_days = -1
- Risk calculation throws on negative age
- Empty arrays handled safely

## Dependencies

- Built-in Node.js modules only (fs, path)
- Shared utilities: file-utils.js, project-root.js
- No external dependencies

## Code Quality

- **CCN**: ≤ 15 per function
- **Module size**: ~270 LOC (analyzer), ~240 LOC (risk)
- **Nesting depth**: ≤ 5 levels
- **Type safety**: JSDoc comments throughout
- **Error codes**: RISK-AGE-001, ARCHIVE-AGE-001

## Maintenance

**Version:** 1.0.0
**Owner:** mais_tech_excell
**License:** MIT

## Future Enhancements

- [ ] Async scanning for better performance
- [ ] File content analysis (token counting)
- [ ] Integration with archival system
- [ ] Trend analysis over time
- [ ] Web UI for visualization
- [ ] Configurable age thresholds
- [ ] Custom risk weightings

## Related Modules

- `token-audit/archival/age-categorizer.js` - Session age categorization
- `token-audit/archival/retention-policy.js` - Retention policies
- `token-audit/archival/restore-manager.js` - Restore archived files

---

*MAIS+ Framework v10.3.2 | Token Audit Age Analysis System*
