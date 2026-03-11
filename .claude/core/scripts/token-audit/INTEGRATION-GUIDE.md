# Integration Guide: Smart .claudeignore Generator

This guide shows how to integrate the Smart .claudeignore Generator into `token-audit.js`.

## Quick Integration (3 Steps)

### Step 1: Import the Integration Module

Add this import at the top of `token-audit.js`:

```javascript
const { generateIgnore } = require('./token-audit-integration');
```

### Step 2: Add Case to Switch Statement

In the `main()` function, add this case:

```javascript
case 'generate-ignore':
  result = generateIgnore(args);
  break;
```

### Step 3: Update Help Text

Add to the `showHelp()` function:

```javascript
Subcommands:
  ...
  generate-ignore Generate .claudeignore with smart patterns
  ...

Options:
  ...
  --preview         Preview .claudeignore without writing (default)
  --apply           Write .claudeignore to file
  --append          Append to existing .claudeignore
  --aggressive      Include low-confidence patterns
  ...
```

## Complete Example

Here's how the integrated code looks:

```javascript
#!/usr/bin/env node
'use strict';

const { parseCliArgs } = require('../shared/arg-parser');
const { getProjectRoot } = require('../shared/project-root');
const { generateIgnore } = require('./token-audit-integration');

// ... other imports and functions ...

function main() {
  const args = parseCliArgs(ARG_DEFS, process.argv.slice(2));
  const subcommand = args._positional[0];

  // ... existing code ...

  try {
    switch (subcommand) {
      // ... existing cases ...

      case 'generate-ignore':
        result = generateIgnore(args);
        break;

      // ... existing cases ...
    }

    output(result, args.output);
  } catch (e) {
    console.error(`Runtime error: ${e.message}`);
    if (args.verbose) {
      console.error(e.stack);
    }
    process.exit(3);
  }
}

if (require.main === module) {
  main();
}
```

## Usage Examples

### Preview Mode (Safe)

```bash
node token-audit.js generate-ignore --preview
```

Output:
```json
{
  "project_root": "/path/to/project",
  "mode": "preview",
  "frameworks": ["nextjs"],
  "patterns_detected": 12,
  "patterns_generated": 45,
  "high_confidence": 8,
  "medium_confidence": 3,
  "low_confidence": 1,
  "preview": "# .claudeignore - MAIS+ Token Optimization\n..."
}
```

### Apply Mode (Write File)

```bash
node token-audit.js generate-ignore --apply
```

Output:
```json
{
  "project_root": "/path/to/project",
  "mode": "apply",
  "success": true,
  "file_path": "/path/to/project/.claudeignore",
  "backup": "/path/to/project/.claudeignore.backup",
  "patterns_generated": 45,
  "recommendations": [
    "Review generated patterns (45 total)",
    "High confidence: 8, Medium: 3",
    "File written successfully"
  ]
}
```

### Append Mode (Add to Existing)

```bash
node token-audit.js generate-ignore --apply --append
```

This preserves existing patterns and adds new ones.

### Aggressive Mode (Include Low Confidence)

```bash
node token-audit.js generate-ignore --apply --aggressive
```

Includes all detected patterns, even low-confidence ones.

## Testing Integration

Test the integration with these commands:

```bash
# Test preview (no writes)
node token-audit.js generate-ignore --preview --output text

# Test apply (writes file)
node token-audit.js generate-ignore --apply

# Test append (adds to existing)
node token-audit.js generate-ignore --apply --append

# Test aggressive (all patterns)
node token-audit.js generate-ignore --apply --aggressive
```

## Error Handling

The integration handles errors gracefully:

```javascript
{
  "project_root": "/path/to/project",
  "error": "Analysis failed: Permission denied",
  "stack": "Error: Permission denied\n    at ..."
}
```

Use `--verbose` to see full stack traces.

## Benefits of Integration

1. **Unified CLI**: Single entry point for all token audit operations
2. **Consistent Output**: Same JSON/text format as other subcommands
3. **Error Handling**: Centralized error handling in main()
4. **Help Integration**: Automatically included in --help output
5. **Testing**: Can be tested alongside other subcommands

## Advanced Usage

### Programmatic Usage

```javascript
const { generateIgnore } = require('./token-audit-integration');

const args = {
  preview: true,
  apply: false,
  append: false,
  aggressive: false,
  verbose: false
};

const result = generateIgnore(args);
console.log(result);
```

### Custom Project Root

```javascript
const { generateIgnore } = require('./token-audit-integration');
const { getProjectRoot } = require('../shared/project-root');

const customRoot = '/custom/path';
process.chdir(customRoot); // Temporarily change working directory

const result = generateIgnore(args);
```

### Batch Processing

```javascript
const projects = ['/path/proj1', '/path/proj2'];

for (const project of projects) {
  process.chdir(project);
  const result = generateIgnore({ apply: true });
  console.log(`Generated for ${project}:`, result.success);
}
```

## Troubleshooting

### Issue: "Cannot find module './token-audit-integration'"

**Solution**: Ensure `token-audit-integration.js` is in the same directory as `token-audit.js`.

### Issue: "generateIgnore is not a function"

**Solution**: Verify the integration module exports the function:
```javascript
module.exports = { generateIgnore };
```

### Issue: Patterns not detected

**Solution**: Check that the project root is correct and the directory structure exists.

### Issue: File write permission denied

**Solution**: Check file permissions on `.claudeignore` and parent directories.

## Next Steps

1. **Add to CI/CD**: Include in build pipeline to ensure .claudeignore is always up-to-date
2. **Schedule Updates**: Run periodically to catch new patterns
3. **Custom Patterns**: Add project-specific patterns to `DIRECTORY_PATTERNS`
4. **Score Tuning**: Adjust confidence weights in `confidence-scorer.js`

## Support

For issues or questions:
- Check: `.claude/core/scripts/token-audit/claudeignore/README.md`
- Tests: `.claude/core/test/hardening/claudeignore-generator.test.js`
- Examples: This file and inline code comments

---

*MAIS+ Framework v10.3.2 | Token Hygiene Optimization*
