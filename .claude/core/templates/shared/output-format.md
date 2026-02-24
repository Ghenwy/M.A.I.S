# Output Format Template

## Standard Terminal Output Format

```
========================================
MAIS+ {Command} - {Status}
========================================
Duration: {duration}
Output: {output_path}
Status: {status_detail}
========================================
MAIS+ Command completed successfully.
========================================
```

## Placeholder Variables

- `{Command}` - Command name (e.g., "mais_executor", "mais_prd_gen")
- `{Status}` - "COMPLETED", "FAILED", "IN_PROGRESS"
- `{duration}` - Execution time (e.g., "2m 34s")
- `{output_path}` - Path to output artifact
- `{status_detail}` - Brief status description

## Usage

Replace placeholders with actual values when displaying command completion.

```markdown
> See `.claude/core/templates/shared/output-format.md` for standard output format
```

---

*MAIS+ Framework - Shared Template*
