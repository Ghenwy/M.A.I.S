---
name: mais-shadcn-compact
description: "shadcn/ui integration skill for React, Next.js, and Vite projects with MAIS+ brand enforcement. Use when initializing shadcn, adding components, or implementing accessible forms, dialogs, tables, and navigation patterns. Typical cases: install dialog + form with zod validation, theme shadcn components with MAIS+ tokens. Use by invoking the skill, running the listed CLI commands, and applying references for components and patterns. Capabilities include setup automation, component recipes, Tailwind customization, and Brandbook-aligned theming."
---

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | project (React/Next.js/Vite), domain (product_ui/marketing), components list |
| **Outputs** | Configured shadcn/ui setup with MAIS+ brand tokens applied |
| **Quality Gates** | Brand tokens validated against MAIS-brandbook.md, components.json present |
| **Error Codes** | SHD-001 (init failed -- package.json not found), SHD-002 (component install failed -- dependency conflict), SHD-003 (brand token mismatch -- MAIS+ brandbook violation) |

# shadcn/ui Compact - Production-Ready Component Library

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain` first: `product_ui` for internal tools, `marketing` for public pages.
2. If `marketing`, select one variant: `general`, `developers`, `systems`, or `administration`.
3. Select `mode` (`light` or `dark`) before creating or overriding theme variables.
4. Use only mappings and token values from `../../core/brandBook/MAIS-brandbook.md`.
5. Do not mix Product UI background tokens with Marketing `mkt-*` surface tokens in one component tree.
6. If dark mode is enabled, swap complete token sets, not isolated color values.

## Architecture Overview

```
              +--------------------------+
              |   SHADCN/UI COMPACT     |
              +--------------------------+
                         |
                +-----------+-----------+
                |                       |
            +--+--+              +--+--+
            |INSTALL|              |COMPONENTS|
            |       |              |          |
            | npx   |              | Button   |
            | init   |              | Form     |
            | add    |              | Dialog   |
            +--+--+              | Select   |
               |               | Sheet    |
               |               | Menubar  |
               |               +--+--+
               |                  |
               +---------+---------+
                         |
                   +-----------+
                   | IMPLEMENTATION |
                   +---------------+
```

## Installation Quick Start

```bash
# 1. Initialize new project (recommended)
npx shadcn@latest init

# 2. Install components (individual)
npx shadcn@latest add button input form card dialog select sheet menubar table toast

# 3. Install multiple components
npx shadcn@latest add --all

# 4. Setup configuration (if using v4)
# Configure components.json: "tailwind": {"config": ""}
```

---

## Dynamic Index (Win/Linux/WSL Compatible)

```
shadcn-compact/
+-- Architecture Overview
+-- Installation Quick Start
+-- Core Components
|   +-- Button (variants: default, destructive, outline, ghost, link)
|   +-- Input & Label
|   +-- Form (with React Hook Form + Zod)
|   +-- Card & Dialog
|   +-- Select, Sheet, Menubar
+-- Advanced Components
|   +-- Navigation (Tabs, Accordion, Breadcrumb)
|   +-- Data Display (Table, Badge, Separator)
|   +-- Feedback (Toast, Alert, Progress)
|   +-- Input Controls (Slider, Switch, Checkbox, Radio)
+-- Customization & Theming
|   +-- CVA (Class Variance Authority)
|   +-- cn utility
|   +-- Dark mode (ThemeProvider)
+-- Framework Integration
|   +-- Next.js, React, Vite, Remix, Laravel
|   +-- TanStack Start preset
+-- Best Practices & A11y
|   +-- TypeScript patterns
|   +-- Semantic HTML
|   +-- Accessibility (A11y)
+-- Troubleshooting
|   +-- Common errors
|   +-- Platform-specific fixes
+-- Learning Path
    +-- Basics -> Forms -> Modals -> Advanced -> Customization
    +-- Progressive mastery guide
```

**references/** (Quick Reference):
- `references/quick-reference.md` - CLI commands, installation, troubleshooting
- `references/components.md` - Full component catalog with variants
- `references/patterns.md` - Form, Dialog, Toast, Table, Dark Mode patterns

---

## Core Components

### Button {button}

```bash
npx shadcn@latest add button
```

```tsx
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ButtonDemo() {
  return (
    <div className="flex gap-4">
      <Button variant="default">Default</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
    </div>
  )
}
```

**Variants:** default, destructive, outline, secondary, ghost, link
**Sizes:** default, sm, lg, icon

### Input & Label {input label}

```bash
npx shadcn@latest add input label
```

```tsx
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function InputDemo() {
  return (
    <div className="grid w-full items-center gap-1.5">
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="mail@example.com" />
    </div>
  )
}
```

### Form with Validation {form}

```bash
npx shadcn@latest add form
```

```tsx
"use client"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/use-toast"

const formSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export function LoginForm() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  })
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(console.log)} className="space-y-4">
        <FormField name="email" render={({ field }) => (
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl><Input {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  )
}
```

### Card {card}

```bash
npx shadcn@latest add card
```

```tsx
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export function CardDemo() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card Description</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Card Content</p>
      </CardContent>
      <CardFooter>
        <p>Card Footer</p>
      </CardFooter>
    </Card>
  )
}
```

### Dialog (Modal) {dialog}

```bash
npx shadcn@latest add dialog
```

```tsx
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Open Dialog</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>Make changes to your profile here.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">Name</Label>
            <Input id="name" defaultValue="Pedro Duarte" className="col-span-3" />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit">Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

### Select (Dropdown) {select}

```bash
npx shadcn@latest add select
```

```tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function SelectDemo() {
  return (
    <Select>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="orange">Orange</SelectItem>
      </SelectContent>
    </Select>
  )
}
```

### Sheet (Side-drawer) {sheet}

```bash
npx shadcn@latest add sheet
```

```tsx
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

export function SheetDemo() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Open Sheet</Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Edit Profile</SheetTitle>
          <SheetDescription>Make changes to your profile here.</SheetDescription>
        </SheetHeader>
        <div className="grid gap-4 py-4">
          <Label htmlFor="username" className="text-right">Username</Label>
          <Input id="username" defaultValue="@peduarte" />
        </div>
      </SheetContent>
    </Sheet>
  )
}
```

### Menubar & Navigation {menubar}

```bash
npx shadcn@latest add menubar
```

```tsx
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarShortcut, MenubarSub, MenubarSubContent, MenubarSubTrigger, MenubarTrigger } from "@/components/ui/menubar"

export function MenubarDemo() {
  return (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>New Tab <MenubarShortcut>Cmd+T</MenubarShortcut></MenubarItem>
          <MenubarItem>New Window <MenubarShortcut>Cmd+N</MenubarShortcut></MenubarItem>
          <MenubarSeparator />
          <MenubarItem>Share</MenubarItem>
          <MenubarSeparator />
          <MenubarSub>
            <MenubarSubTrigger>Find</MenubarSubTrigger>
            <MenubarSubContent>
              <MenubarItem>Search Web</MenubarItem>
              <MenubarItem>Search...</MenubarItem>
            </MenubarSubContent>
          </MenubarSub>
        </MenubarMenu>
      </MenubarContent>
    </Menubar>
  </Menubar>
)
```

### Table {table}

```bash
npx shadcn@latest add table
```

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function TableDemo() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Pedro Duarte</TableCell>
          <TableCell>pedro@example.com</TableCell>
          <TableCell>Active</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}
```

### Toast Notifications {toast}

```bash
npx shadcn@latest add toast
```

```tsx
"use client"
import { useToast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"

export function ToastDemo() {
  const { toast } = useToast()

  return (
    <Button onClick={() => toast({ title: "Scheduled: Catch up" })}>
      Show Toast
    </Button>
  )
}
```

---

## Advanced Components

### Tabs {tabs}

```bash
npx shadcn@latest add tabs
```

### Accordion {accordion}

```bash
npx shadcn@latest add accordion
```

### Slider {slider}

```bash
npx shadcn@latest add slider
```

### Switch {switch}

```bash
npx shadcn@latest add switch
```

### Checkbox & Radio Group {checkbox radio-group}

```bash
npx shadcn@latest add checkbox radio-group
```

---

## Customization

### Theme Provider

```tsx
import { ThemeProvider } from "@/components/theme-provider"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      {children}
    </ThemeProvider>
  )
}
```

### CSS Variables (globals.css)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;                  /* #FFFFFF - mais-white */
    --foreground: 0 0% 20%;                   /* #333333 - mais-ink */
    --card: 0 0% 100%;                        /* #FFFFFF - mais-white */
    --card-foreground: 0 0% 20%;              /* #333333 - mais-ink */
    --primary: 209 100% 56%;                  /* #1E90FF - mais-blue */
    --primary-foreground: 0 0% 100%;          /* #FFFFFF - mais-white */
    --border: 197 71% 73%;                    /* #87CEEB - mais-sky */
    --radius: 0.5rem;
  }

  .dark {
    --background: 240 73% 16%;                /* #0B0B45 - mais-navy */
    --foreground: 0 0% 100%;                  /* #FFFFFF - mais-white */
    --card: 240 62% 22%;                      /* #15155C - product surface */
    --card-foreground: 0 0% 100%;             /* #FFFFFF - mais-white */
    --primary: 209 100% 56%;                  /* #1E90FF - mais-blue */
    --primary-foreground: 0 0% 100%;          /* #FFFFFF - mais-white */
    --border: 195 100% 50%;                   /* #00BFFF - mais-cyan */
  }
}

@layer base {
  * { @apply border-border; }
  body { @apply bg-background text-foreground; }
}
```

Brandbook source: `../../core/brandBook/MAIS-brandbook.md`.

### Variants (CVA)

```tsx
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva({
  base: "inline-flex items-center justify-center rounded-md font-medium transition-colors",
  variants: {
    variant: {
      default: "bg-primary text-primary hover:bg-primary/90",
      destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
    },
  },
})
```

---

## Framework Integration

### Next.js

```tsx
import type { Metadata } from "next"
import { DM_Sans } from "next/font/google"
import "./globals.css"

export const metadata: Metadata = {
  title: "My App",
}

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "700"] })

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={dmSans.className}>
        {children}
      </body>
    </html>
  )
}
```

### Vite

```ts
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [tailwindcss()],
})
```

### Remix

```bash
npx shadcn@latest init --remix
```

---

## Best Practices

### Accessibility (A11y)

```tsx
// Always include ARIA
<button aria-label="Close dialog">X</button>
<div role="region" aria-labelledby="heading">Content</div>
```

### TypeScript

```tsx
// Proper typing
import type { ButtonProps } from "@/components/ui/button"

export function Button({ variant, ...props }: ButtonProps) {
  return <button className={cn(variant, props.className)} {...props} />
}
```

### Performance

```tsx
"use client" // For interactive components
import { useState } from "react"
```

---

## Troubleshooting

| Issue | Solution |
|--------|----------|
| Component not found | Run `npx shadcn@latest add <component>` |
| Styles not applying | Check @layer base comes after @import |
| Dark mode not working | Wrap app in ThemeProvider |
| TypeScript errors | Run `npx shadcn@latest add --types` |

---

---

## External Reference

Official docs: https://ui.shadcn.com/docs

---

*shadcn-compact v1.0 | Optimized from 1678 lines | Maintains critical components + references*
