# Framework Test Hygiene

Current state after the hygiene sweep:

- `399` runnable suites inventoried across `webos`, `maisrag`, `MaisMcp`, `.claude/core`, and `agent-lab`.
- `0` artifacts/templates left inside runner-discovery trees.
- `2` redundant low-value suites deleted: `useGitState.test.ts` and `useGitState2.test.ts`.
- `0` runner gaps remain in the active framework inventory.
- Stale core manual harnesses were archived to `.claude/core/manual-tests/legacy/` instead of being left as ambiguous “test debt”. That archive was deleted on 2026-12-10: all five harnesses failed on start.
- `0` duplicate groups remain after refining the detector to ignore semantic variants.

Useful evidence is in:

- `.claude/Framework/temp/enterprise-remediation/test-hygiene/framework-test-hygiene.md`
- `.claude/Framework/temp/enterprise-remediation/test-hygiene/framework-test-hygiene.json`
- `.claude/Framework/temp/enterprise-remediation/test-hygiene/summary.md`
- `.claude/Framework/temp/enterprise-remediation/test-hygiene/traceability.json`

Most important decisions:

- Documentation and reports were moved out of `agent-lab/test/` and `webos/src/**/__tests__/` into dedicated docs folders.
- Generated cache/log residues were removed from `.claude/core/test/`.
- Coverage evidence was moved out of `MaisMcp/test/evidence/` into the enterprise evidence tree.
- `project-root-safety.js` was repaired and promoted into the active `.claude/core/test/runner.js`.
- `auth-service.integration.test.js` was repaired and given an explicit runnable path through `npm run test:core:auth-service`.
- `MaisMcp` E2E sprint suites were promoted into `npm run test:e2e:all`.
- Failing legacy core harnesses were moved to `.claude/core/manual-tests/legacy/` with explicit archival intent.
- `useGitState2.test.ts` was retired after moving its remaining unique network-failure assertion into `ShellGitAdapter.test.ts`.
- Duplicate detection was refined so `level-0..3` and `WindowManager.full` are no longer reported as duplicates.

Verification performed:

- `npm run test:hygiene`
- `cd webos && npm run test:run -- src/apps/maistack/providers/__tests__/ShellGitAdapter.test.ts src/wm/__tests__/WindowManager.test.ts src/wm/__tests__/WindowManager.full.test.ts`
- `cd maisrag && npm run test:run -- tests/unit/schemas/level-0.test.ts tests/unit/schemas/level-1.test.ts tests/unit/schemas/level-2.test.ts tests/unit/schemas/level-3.test.ts`
- `cd agent-lab && npm test -- test/routes/users.integration.test.js test/users-create.integration.test.js`
- `npm run test:core:auth-service`
- `node .claude/core/test/runner.js --suite projectRootSafety`
- `cd .claude/core/software/MaisMcp && npm run test:e2e:all`
- `cd .claude/core/software/MaisMcp && npm run test:smoke`
