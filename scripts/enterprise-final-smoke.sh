#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

log_section() {
  printf '\n[%s] %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$1"
}

run_step() {
  local workdir="$1"
  shift
  log_section "RUN (${workdir#$ROOT_DIR/}): $*"
  (
    cd "$workdir"
    "$@"
  )
}

WEBOS_TARGETED_VITEST=(
  pnpm run test:run --
  src/apps/maistack/domain/chat/__tests__/MaiStackEventState.test.ts
  src/apps/maistack/domain/tabs/__tests__/MaiStackTabRuntime.test.ts
  src/apps/maistack/domain/state/__tests__/useMaiStackState.test.ts
  src/apps/maistack/domain/permissions/__tests__/PermissionMode.test.ts
)

log_section "Enterprise final smoke started"

run_step "$ROOT_DIR/maisrag" pnpm run typecheck
run_step "$ROOT_DIR/maisrag" pnpm run lint
run_step "$ROOT_DIR/maisrag" pnpm run build
run_step "$ROOT_DIR/maisrag" pnpm run test:run
run_step "$ROOT_DIR" pnpm audit --audit-level=high

run_step "$ROOT_DIR/.claude/core/software/MaisMcp" pnpm run lint
run_step "$ROOT_DIR/.claude/core/software/MaisMcp" pnpm run build
run_step "$ROOT_DIR/.claude/core/software/MaisMcp" pnpm test
run_step "$ROOT_DIR/.claude/core/software/MaisMcp" pnpm run test:e2e
run_step "$ROOT_DIR/.claude/core/software/MaisMcp" pnpm run test:smoke

run_step "$ROOT_DIR/webos" pnpm run quality:sweep
run_step "$ROOT_DIR/webos" pnpm run check
run_step "$ROOT_DIR/webos" pnpm run lint
run_step "$ROOT_DIR/webos" pnpm run build
run_step "$ROOT_DIR/webos" "${WEBOS_TARGETED_VITEST[@]}"
run_step "$ROOT_DIR/webos" pnpm exec playwright test e2e/maistack.spec.ts --reporter=line
run_step "$ROOT_DIR/webos" pnpm exec playwright test e2e/maistack-permissions.spec.ts -g "should render button.perm-toggle visible in the MaiStack toolbar" --reporter=line
run_step "$ROOT_DIR/webos" pnpm exec playwright test e2e/fork-tabs.spec.ts -g "should hide tabbar when only root tab exists" --reporter=line
run_step "$ROOT_DIR" pnpm audit --audit-level=high

log_section "Enterprise final smoke completed successfully"
