# Components Catalog - shadcn/ui

Complete component index with variants and usage patterns.

## Layout Components

| Component | Variants | Key Props |
|------------|------------|------------|
| Card | default | title, description |
| Separator | horizontal/vertical | decorative, orientation |
| Tabs | default | defaultValue, onValueChange |
| Resizable | default, horizontal, vertical | defaultSize, minSize, maxSize |
| ScrollArea | default | scrollHideDelay |

## Form Components

| Component | Variants | Key Props |
|------------|------------|------------|
| Input | default | type, placeholder, disabled |
| Label | default | htmlFor |
| Form | default | useForm, zodResolver |
| Checkbox | default, destructive | checked, onCheckedChange |
| RadioGroup | default | value, onValueChange |
| Select | default | open, onOpenChange, value |
| Switch | default | checked, onCheckedChange |
| Slider | default | value, onValueChange, min, max, step |

## Feedback Components

| Component | Variants | Key Props |
|------------|------------|------------|
| Alert | default, destructive | variant, title |
| Toast | default | title, description |
| Progress | default | value, max |
| Skeleton | default | className |
| Badge | default, destructive, outline | variant |

## Navigation Components

| Component | Variants | Key Props |
|------------|------------|------------|
| Dialog | default | open, onOpenChange |
| Sheet | side, top, bottom, left, right | open, onOpenChange |
| DropdownMenu | default | trigger |
| Menubar | default | trigger |
| NavigationMenu | default | trigger |
| Breadcrumb | default | items |

## Display Components

| Component | Variants | Key Props |
|------------|------------|------------|
| Table | default | data, columns |
| Accordion | default | items, collapsible |
| Collapsible | default | open, onOpenChange |
| Popover | default | open, onOpenChange |
| Tooltip | default | content, delayDuration |

## Installation Commands

```bash
# Layout
npx shadcn@latest add card separator tabs resizable scroll-area

# Forms
npx shadcn@latest add input label form checkbox radio-group select switch slider

# Feedback
npx shadcn@latest add alert toast progress skeleton badge

# Navigation
npx shadcn@latest add dialog sheet dropdown-menu menubar navigation-menu breadcrumb

# Display
npx shadcn@latest add table accordion collapsible popover tooltip

# All at once
npx shadcn@latest add --all
```