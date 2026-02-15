# Changelog Auto-Commit Hook - Windows Notes

## Status

**Bash Hook**: Installed but may not run automatically on Windows CMD/PowerShell.

**Alternative**: Use `pre-push-wrapper.js` which works on all platforms.

## How to Use

### Option 1: Manual Run Before Push

```bash
node .claude/core/scripts/changelog/pre-push-wrapper.js
git push
```

### Option 2: Git Bash (Hook Works)

If using Git Bash terminal, the bash hook should work automatically:

```bash
# From Git Bash
git push
```

### Option 3: NPM Script (Recommended)

Add to `package.json`:

```json
{
  "scripts": {
    "pre-push": "node .claude/core/scripts/changelog/pre-push-wrapper.js"
  }
}
```

Then use: `npm run pre-push` before pushing.

## Why This Happens

Git hooks on Windows require:
1. Bash shell (Git for Windows includes it)
2. Execution from Git Bash terminal
3. Proper file permissions

When running from CMD/PowerShell, hooks may not execute.

## Test Results

| Platform | Hook Status | Wrapper Status |
|----------|-------------|----------------|
| Git Bash | ✅ Works | ✅ Works |
| CMD | ❌ Hook runs but issues | ✅ Works |
| PowerShell | ❌ Hook runs but issues | ✅ Works |

## Files

| File | Purpose |
|------|---------|
| `.git/hooks/pre-push` | Bash hook (may not auto-run on Windows) |
| `pre-push-wrapper.js` | Node.js wrapper (works everywhere) |
| `test-hook.js` | Test suite |
| `diagnose-hook.js` | Diagnostic tool |

## Recommendation

Use `pre-push-wrapper.js` before each push for reliable behavior on Windows.
