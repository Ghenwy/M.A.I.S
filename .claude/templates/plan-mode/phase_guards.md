# MAIS+ Plan Mode Phase Guards

## Phase 1: Understanding (Read-Only)
- **Allowed**: Read, Glob, Grep, Task(Explore), AskUserQuestion
- **Forbidden**: Edit, Write, Bash
- **Mode**: read_only
- **Scope**: exploration

## Phase 2: Design (Subagent)
- **Allowed**: Read, Task(Architect), AskUserQuestion
- **Forbidden**: Edit, Write, Bash, Task(Implementation)
- **Mode**: design_only
- **Scope**: planning

## Phase 3: Review (Verification)
- **Allowed**: Read, Glob, Grep, AskUserQuestion
- **Forbidden**: Edit, Write, Bash
- **Mode**: verification
- **Scope**: validation

## Phase 4: Final Plan (Write Contract)
- **Allowed**: Read, Write(full_plan.md), Edit(full_plan.md), AskUserQuestion
- **Forbidden**: Write(other), Edit(other), Bash
- **Mode**: plan_write_only
- **Exception**: full_plan.md is the ONLY writable file

## P5: Exit Survey
- **Allowed**: Read, AskUserQuestion
- **Forbidden**: Edit, Write, Bash, Task
- **Mode**: survey
- **Scope**: approval
- **HALT**: true

## P6: Implementation
- **Allowed**: ALL (after approval)
- **Mode**: implementation
- **Scope**: execution
- **EXIT_PLAN_MODE**: true
