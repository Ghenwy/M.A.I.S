# Smart Session Archival System

**Version**: 1.0.0
**Owner**: mais_tech_excell
**Status**: Production

## Overview

The Smart Session Archival System provides policy-based archival and restoration of session files for MAIS+ projects. It helps manage token hygiene by archiving old session files while preserving recent context.

## Features

- **Policy-based archival**: Three retention policies (conservative, balanced, aggressive)
- **Preview mode**: See what would be archived before executing
- **Dry-run mode**: Test archival operations without making changes
- **Restore functionality**: Restore archived sessions when needed
- **Archive statistics**: Track archival operations and storage savings
- **Manifest tracking**: Automatic manifest generation for each archive

## Architecture

```
.claude/core/scripts/token-audit/archival/
├── age-categorizer.js      # Categorize sessions by age (FRESH/RECENT/AGED/STALE)
├── retention-policy.js     # Define retention policies (conservative/balanced/aggressive)
├── session-archiver.js     # Main archiver orchestrator
├── restore-manager.js      # Restore archived sessions
└── README.md              # This file
```

## Usage

### Basic Commands

```bash
# Preview what would be archived (recommended first step)
node .claude/core/scripts/token-audit/token-audit.js archive --preview --policy=balanced

# Archive sessions using balanced policy (30+ days)
node .claude/core/scripts/token-audit/token-audit.js archive --policy=balanced

# Archive using conservative policy (90+ days)
node .claude/core/scripts/token-audit/token-audit.js archive --policy=conservative

# Archive using aggressive policy (7+ days)
node .claude/core/scripts/token-audit/token-audit.js archive --policy=aggressive

# Dry-run mode (test without making changes)
node .claude/core/scripts/token-audit/token-audit.js archive --policy=balanced --dry-run

# List all archived sessions
node .claude/core/scripts/token-audit/token-audit.js archive-list

# Get archive statistics
node .claude/core/scripts/token-audit/token-audit.js archive-stats

# Restore a session from archive
node .claude/core/scripts/token-audit/token-audit.js restore <session-id>
```

### Retention Policies

| Policy | Threshold | Risk Level | Use Case |
|--------|-----------|------------|----------|
| **conservative** | 90+ days | LOW | Maximum context retention |
| **balanced** (default) | 30+ days | MEDIUM | Recommended for most projects |
| **aggressive** | 7+ days | HIGH | Minimal context retention |

### Age Categories

| Category | Age Range | Action | Color |
|----------|-----------|--------|-------|
| **FRESH** | < 7 days | Keep | mais-green |
| **RECENT** | 7-30 days | Keep, mark for review | mais-lime |
| **AGED** | 30-90 days | Archive candidate | mais-sky |
| **STALE** | > 90 days | Archive priority | mais-navy |

## Archive Structure

Archives are stored in: `.claude/Framework/archive/sessions-{timestamp}/`

```
.claude/Framework/archive/
└── sessions-20250309-153045/
    ├── manifest.json              # Archive manifest with metadata
    ├── session-agent-1.md         # Archived session files
    ├── session-command-2.json
    └── ...
```

### Manifest Format

```json
{
  "archiveTimestamp": "2025-03-09T15:30:45.123Z",
  "archiveName": "sessions-20250309-153045",
  "policy": "balanced",
  "policyConfig": {
    "name": "balanced",
    "minAgeDays": 30,
    "description": "Archive sessions older than 30 days (recommended)"
  },
  "sessionsArchived": 5,
  "totalSizeBytes": 12345,
  "sessions": [
    {
      "sessionId": "session-20250101-120000",
      "originalPath": "agents/test-agent/session-20250101-120000.md",
      "archivedPath": "session-20250101-120000.md",
      "age_days": 68,
      "category": "STALE",
      "sizeBytes": 2048
    }
  ]
}
```

## API Reference

### age-categorizer.js

```javascript
const ageCategorizer = require('./archival/age-categorizer');

// Categorize a session by age
const category = ageCategorizer.categorize(45); // Returns: 'AGED'

// Get category configuration
const config = ageCategorizer.getCategoryConfig('AGED');

// Get color for UI display
const color = ageCategorizer.getCategoryColor('FRESH'); // Returns: 'mais-green'

// Get action for category
const action = ageCategorizer.getCategoryAction('STALE'); // Returns: 'archive-priority'

// Check if category should be archived
const shouldArchive = ageCategorizer.shouldArchiveCategory('AGED'); // Returns: true

// Get category statistics
const stats = ageCategorizer.getCategoryStats(files);
```

### retention-policy.js

```javascript
const retentionPolicy = require('./archival/retention-policy');

// Check if file should be archived
const archive = retentionPolicy.shouldArchive({ age_days: 45 }, 'balanced'); // Returns: true

// Get policy configuration
const config = retentionPolicy.getPolicyConfig('aggressive');

// Filter files for archival
const toArchive = retentionPolicy.filterFilesForArchive(files, 'conservative');

// Calculate archival statistics
const stats = retentionPolicy.calculateArchiveStats(files, 'balanced');

// Get available policies
const policies = retentionPolicy.getAvailablePolicies(); // Returns: ['conservative', 'balanced', 'aggressive']
```

### session-archiver.js

```javascript
const sessionArchiver = require('./archival/session-archiver');

// Preview archival operation
const preview = sessionArchiver.preview('balanced');

// Execute archival operation
const result = sessionArchiver.archive('balanced', false); // Use true for dry-run

// Get archival report
const report = sessionArchiver.getArchiveReport();

// Scan session files
const sessions = sessionArchiver.scanSessionFiles();
```

### restore-manager.js

```javascript
const restoreManager = require('./archival/restore-manager');

// List all archived sessions
const archived = restoreManager.listArchived();

// Find a specific session
const session = restoreManager.findSession('session-20250101-120000');

// Restore a session
const result = restoreManager.restore('session-20250101-120000', false); // Use true for dry-run

// Get archive statistics
const stats = restoreManager.getArchiveStats();

// Get archive directories
const archives = restoreManager.getArchiveDirectories();
```

## Testing

Run the test suite:

```bash
node .claude/core/test/hardening/session-archival.test.js
```

Test coverage:
- Age categorizer (Happy/Crappy/Rainy paths)
- Retention policies (conservative/balanced/aggressive)
- Session archiver (preview/archive/manifest)
- Restore manager (list/find/restore)
- Integration tests (full workflow)

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `ARCHIVE-AGE-001` | Age cannot be negative | Provide valid age |
| `ARCHIVE-POLICY-001` | Invalid policy name | Use conservative/balanced/aggressive |
| `ARCHIVE-POLICY-002` | File missing age_days property | Include age_days in file object |
| `ARCHIVE-POLICY-003` | Files must be an array | Provide array of file objects |
| `ARCHIVE-POLICY-004` | Invalid files parameter | Provide valid array |
| `ARCHIVE-002` | Invalid session file object | Check file object structure |
| `ARCHIVE-003` | Failed to archive file | Check file permissions |
| `ARCHIVE-RESTORE-001` | Session not found | Verify session ID |
| `ARCHIVE-RESTORE-002` | Incomplete archive information | Check archive manifest |
| `ARCHIVE-RESTORE-003` | Archived file not found | Verify archive integrity |
| `ARCHIVE-RESTORE-004` | Target file already exists | Remove or rename target file |
| `ARCHIVE-RESTORE-005` | Failed to restore | Check file permissions |

## Best Practices

1. **Always preview first**: Use `--preview` before actual archival
2. **Start with balanced policy**: Balanced (30 days) is recommended for most projects
3. **Test with dry-run**: Use `--dry-run` to test without making changes
4. **Regular archival**: Schedule regular archival (e.g., monthly) to prevent accumulation
5. **Monitor statistics**: Check `archive-stats` to track storage savings
6. **Backup before restore**: Ensure you have a backup before restoring sessions

## CleanCode Gates

All modules comply with MAIS+ CleanCode gates:
- **CCN <= 15**: Cyclomatic complexity within limits
- **Function size <= 125 LOC**: Non-blank lines per function
- **Module size <= 650 LOC**: Non-blank lines per module
- **Nesting depth <= 5**: Maximum indentation levels

## Integration

The archival system integrates with `token-audit.js` via the following subcommands:
- `archive` - Execute archival operation
- `restore` - Restore archived session
- `archive-list` - List archived sessions
- `archive-stats` - Get archive statistics

## Version History

- **v1.0.0** (2025-03-09) - Initial implementation
  - Age categorizer with 4 categories
  - 3 retention policies (conservative/balanced/aggressive)
  - Session archiver with preview and dry-run modes
  - Restore manager with manifest tracking
  - Full test suite (400 LOC, Three Ways Pattern)

## License

Apache-2.0 - MAIS+ Framework (see the LICENSE file at the repository root)

## Support

For issues or questions, contact: mais_tech_excell
