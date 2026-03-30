# Dead Code Cleanup

Date: 2026-03-30

## Closed In This Pass

- Removed duplicated local `openMaiStack` helper definitions by reusing [webos/e2e/helpers/maistack.ts](/home/eco-user/projects/M.A.I.S/webos/e2e/helpers/maistack.ts).
- Confirmed the scoped `maistack` Playwright tree has `0` orphan specs under the official runner.
- Replaced root-component inline runtime logic with extracted modules:
  - [MaiStackEventState.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/chat/MaiStackEventState.ts)
  - [MaiStackTabRuntime.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/tabs/MaiStackTabRuntime.ts)
  - [MaiStackWorkspace.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/MaiStackWorkspace.svelte)

## Candidate Unreferenced Files

The scoped sweep still reports these as candidates because no imports were found in the audited `maistack` source graph:

- [GitBranchesTab.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/GitBranchesTab.svelte)
- [GitDiffTab.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/GitDiffTab.svelte)
- [GitLogTab.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/GitLogTab.svelte)
- [GitOpsBar.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/GitOpsBar.svelte)
- [GitStatusTab.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/GitStatusTab.svelte)
- [ModalLayout.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/ModalLayout.svelte)
- [ProviderConfigPanel.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/ProviderConfigPanel.svelte)
- [ProviderSelector.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/ProviderSelector.svelte)
- [useGitOperations.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/useGitOperations.ts)
- [types.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/git/types.ts)
- [DirtySessionTracker.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/persistence/DirtySessionTracker.ts)

## Why They Were Not Deleted

- The sweep is static and intentionally conservative.
- Some of these files may still be intended for near-term UI work, manual composition, or future feature branches.
- Deleting them without a product/owner decision would be riskier than leaving them explicitly tracked as residual cleanup.

## Session Artifact Risk

- [`webos/src/apps/maistack/sessions`](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/sessions) still contains `101` versioned runtime artifacts.
- These were not removed in this pass because they may contain user or workspace conversation history.
- Recommended policy:
  - move persistent runtime data outside the tracked source tree, or
  - confirm archival deletion, then keep only `.gitkeep`

## Evidence

- [quality-sweep.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-04/artifacts/quality-sweep.md)
- [quality-sweep.json](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-04/artifacts/quality-sweep.json)
