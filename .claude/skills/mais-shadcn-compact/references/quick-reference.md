# Quick Reference - shadcn/ui

CLI Commands for initialization, installation, and troubleshooting.

## Initialization

```bash
# New project (recommended)
npx shadcn@latest init

# TanStack Start preset
npm create @tanstack/start@latest --tailwind --add-ons shadcn
```

## Component Installation

```bash
# Single component
npx shadcn@latest add button

# Multiple components
npx shadcn@latest add button input label form card dialog

# Install all components
npx shadcn@latest add --all

# Update existing component
npx shadcn@latest add button --overwrite
```

## Manual Dependencies

When CLI fails, install Radix primitives directly:

```bash
# Core primitives
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install @radix-ui/react-select @radix-ui/react-tabs
npm install @radix-ui/react-toast @radix-ui/react-tooltip

# Required utilities
npm install class-variance-authority clsx tailwind-merge
```

## Troubleshooting

| Issue | Solution |
|--------|----------|
| "command not found" | Use npx prefix: `npx shadcn@latest ...` |
| Component not found | Check components.json paths are correct |
| Styles not applying | Verify @import in globals.css |
| TypeScript errors | Run `npx shadcn@latest add --overwrite` |
| WSL permission error | Run with `--yes` flag or use `sudo -E` |

## Framework Integration

| Framework | Init Command |
|-----------|---------------|
| Next.js | `npx create-next-app@latest` then `npx shadcn@latest init` |
| Vite | `npm create vite@latest` then `npx shadcn@latest init` |
| Remix | `npx create-remix@latest` then `npx shadcn@latest init` |
| TanStack | `npm create @tanstack/start@latest --tailwind --add-ons shadcn` |
