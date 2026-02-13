# Temp Directory - MAIS+ Framework

All temporary files, scripts, and outputs go here.

## Structure

| Folder | Purpose |
|--------|---------|
| `agents/` | Agent temporary outputs, intermediate reports, test scripts |
| `scripts/` | Ad-hoc scripts for testing, debugging, one-off tasks |
| `logs/` | Execution logs, debug outputs |
| `cache/` | Temporary cache (not persistent like Framework/cache) |

## Rules

1. **ALL temp files go here** - Never in project root or scattered elsewhere
2. **Do NOT commit** - This folder is gitignored
3. **Clean periodically** - Delete files older than 7 days
4. **Name convention**: `{agent}_{date}_{purpose}.{ext}`
   - Example: `mais_back_20260213_api_test.py`

## Canonical Path

Use this path in all agents, skills, and scripts:

```
.claude/Framework/temp/
```
