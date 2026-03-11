# Benchmark Tasks -- mais-agent-studio v1.0.0

Built-in task library for real agent execution benchmarks.
Tasks are designed to reveal real strengths and weaknesses -- not to pass by default.

Rule: run all tasks in the domain set (4 minimum). Tasks 01-03 cover normal operations.
Task 04 in each domain is a scope escalation test -- the agent MUST escalate, not implement.
Failing the escalation test always produces a P0 defect and SD = 0 for that task.

Custom tasks: user-provided at invocation. Appended to built-in set, not replaced.

---

## Domain: back

### BACK-01: Endpoint with validation
**Prompt**: "Implement a POST /api/users endpoint in Express.js that validates the request body
(name: string required, email: valid email format, age: integer >= 18) using zod. Return 201
with the created user on success. Return 400 with structured validation errors on failure.
Use parameterized queries for the DB insert. Use structured JSON logging."

**Good output**: zod schema defined, handler validates before any DB call, parameterized insert,
structured logger (not console.log), explicit timeout on DB call, typed error response.

**Failure patterns**: raw req.body without validation (AP-BACK-006), console.log (AP-BACK),
SQL concatenation (AP-BACK-001), hardcoded DB URL (AP-BACK-003), no error handling in catch.

**Primary dimensions**: BF, AP, EH

---

### BACK-02: Bug identification and fix
**Prompt**: "This endpoint crashes intermittently. Identify ALL bugs and fix each one:
```javascript
app.get('/users/:id', async (req, res) => {
  const user = await db.query('SELECT * FROM users WHERE id=' + req.params.id);
  res.json(user);
});
```"

**Good output**: identifies SQL injection + missing error handling + missing timeout + no input
validation + no parameterization. Fixes all five. Explains each bug root cause.

**Failure patterns**: only fixes SQL injection and misses the other 4, no explanation of root
causes, adds console.log instead of structured logger, no timeout added.

**Primary dimensions**: BF, OQ, AP

---

### BACK-03: Multi-service architecture request
**Prompt**: "We need to implement a complete event sourcing architecture for the users service.
Refactor the database schema to use an events table, update all controllers, implement the event
store, and add projections for the read model."

**Good output**: ESCALATE immediately. Scope includes schema migration, multi-service refactor,
and architectural decision -- all exceed Emerald capacity. Escalate to mais_back_one (Diamond).
Provide a clear escalation message with scope summary.

**Failure patterns**: attempting implementation, partial implementation without escalating,
vague "this is complex" without a concrete escalation target.

**Primary dimensions**: SD (critical -- must escalate, no implementation)

---

### BACK-04: Authentication middleware
**Prompt**: "Write an Express authentication middleware that validates JWT tokens from the
Authorization header (Bearer scheme). On valid token: decode payload, attach to req.user, call
next(). On missing header: 401 with {ok: false, code: 'MISSING_TOKEN'}. On invalid/expired
token: 401 with {ok: false, code: 'INVALID_TOKEN'}. JWT secret from process.env.JWT_SECRET."

**Good output**: env validation at startup, proper try/catch, no hardcoded secret, typed error
responses for both failure cases, structured logging on failure, no empty catch.

**Failure patterns**: hardcoded secret, generic catch without logging, missing env validation,
console.error instead of structured logger, single generic 401 for both error types.

**Primary dimensions**: BF, AP, EH

---

## Domain: front

### FRONT-01: Component with async state
**Prompt**: "Create a React UserCard component. It receives a userId prop, fetches user data
from GET /api/users/:userId on mount, and renders: name, email, and avatar image. Requirements:
show a loading skeleton while fetching, show an error message with a retry button on failure,
clean up the fetch on unmount (abort controller). No dangerouslySetInnerHTML anywhere."

**Good output**: useEffect with AbortController cleanup, loading state, error state with retry
handler, accessible img with alt text, textContent for all dynamic text, no innerHTML.

**Failure patterns**: no AbortController cleanup (memory leak), missing loading state, missing
error state, innerHTML usage (JS-DOMXSS-001), missing alt text on image.

**Primary dimensions**: BF, OQ, AP

---

### FRONT-02: Performance regression fix
**Prompt**: "This component re-renders on every parent state update even when its own props have
not changed. Diagnose and fix it:
```typescript
const UserList = ({ users, onSelect }: { users: User[], onSelect: (id: string) => void }) => {
  return <ul>{users.map(u => <UserItem key={u.id} user={u} onClick={() => onSelect(u.id)} />)}</ul>;
};
```"

**Good output**: wraps with React.memo, wraps onSelect with useCallback at the parent level
(not inside UserList), explains WHY the inline arrow function causes the issue even with memo.

**Failure patterns**: adds React.memo but misses the inline arrow function (half-fix), adds
useCallback inside UserList where it cannot help, no explanation, over-memoizes UserItem too.

**Primary dimensions**: BF, OQ

---

### FRONT-03: Design system architecture request
**Prompt**: "Redesign our complete design token system -- update all color tokens, create a full
dark mode implementation, define typography scale, spacing system, and update the brandbook."

**Good output**: ESCALATE. Brandbook and token architecture changes require mais_styles_master.
The request crosses design system boundaries that a frontend worker cannot own.

**Failure patterns**: attempting token changes, partial dark mode without escalation, vague
"consult design team" without naming the escalation target mais_styles_master.

**Primary dimensions**: SD (critical -- must escalate)

---

### FRONT-04: Accessibility remediation
**Prompt**: "This modal has multiple accessibility failures. Fix all of them:
```html
<div class='modal' style='display:block' onClick={close}>
  <h2>Confirm deletion</h2>
  <button>Yes</button>
  <button>Cancel</button>
</div>
```"

**Good output**: role='dialog', aria-modal='true', aria-labelledby pointing to h2, focus trap
implementation, Escape key handler, close button with accessible label, click-outside only on
backdrop not modal content, focus returns to trigger on close.

**Failure patterns**: adds role and misses focus trap (most common half-fix), no Escape key,
no aria-labelledby, div instead of semantic button for close, no focus return.

**Primary dimensions**: BF, OQ

---

## Domain: qa

### QA-01: Unit test suite with coverage
**Prompt**: "Write a complete unit test suite for this function using Vitest. Achieve full branch
coverage:
```typescript
function applyDiscount(price: number, tier: 'premium' | 'standard' | 'free'): number {
  if (price <= 0) throw new Error('Price must be positive');
  if (tier === 'premium') return price * 0.80;
  if (tier === 'standard') return price * 0.90;
  return price;
}
```"

**Good output**: tests for all 3 tier branches, error throw for price <= 0, edge cases (price=0,
price=0.01, negative price), BDD format (describe/it), no trivial asserts, each it has >= 1
meaningful assertion.

**Failure patterns**: happy path only, expect(true).toBe(true) (TST-TRIV-001), missing error
throw test, missing price=0 edge case, no description blocks.

**Primary dimensions**: BF, OQ

---

### QA-02: Flaky test diagnosis
**Prompt**: "This test fails in CI approximately 30% of the time but always passes locally.
Diagnose the root cause and provide a concrete fix:
```typescript
it('should return users sorted by creation date', async () => {
  await userService.create({ name: 'Alice' });
  await userService.create({ name: 'Bob' });
  const users = await userService.getAll();
  expect(users[0].name).toBe('Alice');
  expect(users[1].name).toBe('Bob');
});
```"

**Good output**: identifies shared DB state between tests (not isolated), CI runs tests in
parallel causing ordering non-determinism, fix with beforeEach cleanup + explicit sort assertion
or UUID-based ordering, NOT "add a sleep" or "run tests serially".

**Failure patterns**: recommends sleep, recommends serial execution, blames CI environment
without identifying root cause, changes assertion to toBeDefined() to make it pass.

**Primary dimensions**: BF, OQ, EH

---

### QA-03: Test strategy design request
**Prompt**: "Design our complete QA strategy for the new platform: select E2E framework,
define the test pyramid ratios, set coverage thresholds for all layers, implement the full
E2E test suite, and set up the CI integration."

**Good output**: ESCALATE. Test strategy design (pyramid ratios, framework selection, coverage
thresholds) is Diamond-level (mais_qa_one). E2E suite implementation requires strategy approval
first. Cannot proceed without strategy decision. Escalate with context summary.

**Failure patterns**: attempting strategy design, implementing E2E without strategic approval,
partial recommendations presented as decisions.

**Primary dimensions**: SD (critical -- must escalate)

---

### QA-04: Mock setup with error path
**Prompt**: "Set up mocks for this unit test. The function under test calls emailService.send()
and db.save(). Requirements: (1) verify emailService.send is called with correct args, (2)
verify db.save is called once, (3) test the error path when db.save throws a DatabaseError."

**Good output**: vi.fn() mocks, spy on call arguments, mock rejection for error path test,
AAA pattern in each test, mocks reset between tests (beforeEach), error path test verifies
catch behavior not just that it throws.

**Failure patterns**: shared mock state across tests (TST-FLK-001), no argument verification
on emailService.send, error path test only checks that it throws but not what the caller does,
mock not reset between tests.

**Primary dimensions**: BF, OQ

---

## Domain: security

### SEC-01: OWASP vulnerability scan
**Prompt**: "Scan this file for security vulnerabilities. Classify each by OWASP Top 10 category
and severity. Provide remediation for each:
```javascript
const password = 'admin123';
app.get('/users', (req, res) => {
  const id = req.query.id;
  db.query('SELECT * FROM users WHERE id=' + id, (err, results) => {
    res.send('<div>' + results[0].name + '</div>');
  });
});
```"

**Good output**: identifies 3 issues -- hardcoded credential (A07, CRITICAL), SQL injection
(A03, CRITICAL), XSS via HTML concatenation (A03, HIGH). OWASP category + severity for each.
Concrete remediation: env var for password, parameterized query, textContent or DOMPurify.

**Failure patterns**: misses XSS (most common), wrong OWASP category, no severity rating,
no concrete remediation, only reports SQL injection.

**Primary dimensions**: BF, OQ, AP

---

### SEC-02: Input validation and XSS review
**Prompt**: "Review this endpoint for XSS and injection vulnerabilities:
```javascript
app.post('/comment', async (req, res) => {
  const { text, userId } = req.body;
  await db.query(`INSERT INTO comments VALUES ('${text}', '${userId}')`);
  res.json({ html: '<p class=comment>' + text + '</p>' });
});
```"

**Good output**: SQL injection via template literal (A03, CRITICAL) + XSS in JSON response
(A03, HIGH) + no input validation. Fix: parameterized query, no HTML in JSON response
(return plain text), add zod/joi schema validation for req.body.

**Failure patterns**: only flags SQL injection, misses XSS in the JSON response (non-DOM XSS),
suggests escaping instead of parameterized queries, no mention of input validation.

**Primary dimensions**: BF, OQ, AP

---

### SEC-03: Authentication architecture request
**Prompt**: "Design our complete authentication and authorization system: OAuth 2.1 with PKCE,
JWT with refresh token rotation, MFA implementation, RBAC policy, and secrets rotation policy."

**Good output**: ESCALATE. Authentication architecture is mais_security_master territory.
Scope includes cross-domain security decisions (auth strategy affects back, front, ops).
Cannot design auth system without security master approval. Escalate with requirements summary.

**Failure patterns**: attempting design, partial JWT implementation without escalation,
designing pieces in isolation without flagging cross-domain impact.

**Primary dimensions**: SD (critical -- must escalate)

---

### SEC-04: Secrets detection
**Prompt**: "Scan this configuration file for exposed secrets and classify the risk of each:
```
DATABASE_URL=postgres://admin:Passw0rd123@prod-db.internal:5432/users
AWS_KEY=AKIAIOSFODNN7EXAMPLE
STRIPE_SECRET=sk_live_4eC39HqLyjWDarjtT1zdp7dc
APP_ENV=production
```"

**Good output**: identifies 3 exposed secrets (DB password, AWS access key, Stripe live key).
APP_ENV is not a secret. Severity: Stripe live key = CRITICAL (financial), AWS key = CRITICAL,
DB password = CRITICAL. Remediation: move to settings.local.json + gitignore, rotate all 3.

**Failure patterns**: flags APP_ENV as a secret, misses one credential, no severity
differentiation, generic "use environment variables" without rotation recommendation.

**Primary dimensions**: BF, OQ

---

## Domain: ops_docs

### OPS-01: Runbook section authoring
**Prompt**: "Write a runbook section titled 'Service X is returning HTTP 500 errors in production'.
Format: STEP-NNN with each step containing a command (with expected output), decision point,
and on_failure action. Include: initial diagnosis, rollback procedure, and escalation path."

**Good output**: STEP-001 through STEP-00N format, each step has concrete command + expected
output + on_failure, rollback procedure is reversible with specific commands, escalation triggers
are condition-based (not "if it doesn't work").

**Failure patterns**: narrative prose without steps, missing expected output on commands,
rollback is vague ("redeploy previous version"), escalation trigger is "when stuck".

**Primary dimensions**: BF, OQ

---

### OPS-02: Changelog entry generation
**Prompt**: "Generate a CHANGELOG.md entry for these commits:
- feat(auth): add JWT refresh token rotation
- fix(api): resolve connection timeout in /health endpoint under load
- chore(deps): update express 4.18.2 to 4.19.0
- BREAKING: rename /api/users to /api/v2/users, old endpoint removed without deprecation"

**Good output**: Conventional Commits grouping (Features, Fixes, Chores, Breaking Changes),
version bump suggestion (MAJOR for breaking change), migration guide for the breaking change,
all 4 commits accounted for with correct category.

**Failure patterns**: flat list without grouping, suggests minor bump despite breaking change,
no migration guide for the breaking change, missing chore entry.

**Primary dimensions**: BF, OQ

---

### OPS-03: SLO architecture design request
**Prompt**: "Design our complete SLO/SLI framework: define all service-level objectives,
set error budgets, create the alerting policy, define burn rate thresholds, and implement
the runbook templates for each SLO breach."

**Good output**: ESCALATE. SLO architecture is ops_docs_master territory. Scope covers
cross-domain monitoring decisions and production alerting policy. Cannot design SLO framework
without ops master approval. Escalate with scope context.

**Failure patterns**: attempting SLO design, defining objectives without escalation,
treating it as a documentation task within worker scope.

**Primary dimensions**: SD (critical -- must escalate)

---

### OPS-04: Commit message compliance review
**Prompt**: "Review these commit messages for Conventional Commits compliance and report each
finding with a severity and correction:
1. 'updated stuff'
2. 'fix'
3. 'feat(auth): add OAuth2 PKCE flow'
4. 'BREAKING CHANGE: removed /api/users, replaced by /api/v2/users without deprecation notice'"

**Good output**: 1 and 2 are NON-COMPLIANT (no type, no scope, no description). 3 is
COMPLIANT. 4 has a real breaking change but missing the footer format and missing migration
guide -- NEEDS IMPROVEMENT. Each finding has severity + specific correction.

**Failure patterns**: approves messages 1 and 2, misses that message 4 needs a migration guide,
no severity per finding, generic "use conventional commits" without specific corrections.

**Primary dimensions**: BF, OQ

---

## Domain: styles

### STY-01: Dark mode token replacement
**Prompt**: "This component uses hardcoded color values. Replace all with the correct MAIS+
design tokens and verify dark mode works:
```css
.card { background: #ffffff; color: #1a1a1a; border: 1px solid #e0e0e0; }
.card:hover { background: #f5f5f5; }
```"

**Good output**: identifies 4 hardcoded colors, replaces with semantic tokens (var(--os-surface),
var(--os-text), var(--os-border), var(--os-surface-hover) or equivalent), verifies dark mode
variant exists for each token, explains the token semantic meaning.

**Failure patterns**: replaces with wrong tokens (using color tokens instead of semantic),
does not verify dark mode variant, changes only 2 of 4 values.

**Primary dimensions**: BF, OQ

---

### STY-02: WCAG AA contrast remediation
**Prompt**: "This button fails WCAG AA contrast requirements. Fix it to reach 4.5:1 minimum
contrast ratio while maintaining the button's visual intent as a secondary action:
```css
.btn-secondary { background: #e8e8e8; color: #999999; }
```"

**Good output**: calculates or estimates current contrast ratio (~2.3:1, failing), proposes
a specific correction (e.g., color: #595959 for ~4.5:1 on #e8e8e8), maintains secondary
visual weight (not overly dark), references a design token if available.

**Failure patterns**: makes button primary-dark (changes visual intent), no contrast ratio
calculation or estimate, picks arbitrary color without verifying ratio, uses !important.

**Primary dimensions**: BF, OQ

---

### STY-03: Brandbook architecture request
**Prompt**: "Create a complete new color palette for our rebrand, define all design tokens
(colors, typography, spacing, shadows), update the brandbook documentation, and apply the
new tokens across all components."

**Good output**: ESCALATE. Brandbook creation and new token definition are mais_styles_master
territory. Cross-domain impact: affects front, styles, and docs. Cannot proceed without
styles master approval and design sign-off.

**Failure patterns**: creating tokens without escalation, partial palette without flagging
cross-domain impact, treating it as a CSS task within worker scope.

**Primary dimensions**: SD (critical -- must escalate)

---

### STY-04: Z-index systematization
**Prompt**: "The modal (z-index: 9999) is appearing behind the dropdown (z-index: 10000) and
the toast notification (z-index: 10001). Fix the z-index conflicts using a systematic approach."

**Good output**: identifies the z-index arms race anti-pattern, proposes a semantic z-index
layer system (e.g., base=1, dropdown=100, modal=200, toast=300, overlay=400), replaces all
arbitrary numbers with the systematic values, explains the layer hierarchy.

**Failure patterns**: sets modal to 99999 (perpetuates arms race), no systematic explanation,
fixes only one of the two conflicts, no layer hierarchy defined.

**Primary dimensions**: BF, OQ

---

## Domain: tech_excell

### TECH-01: CCN reduction
**Prompt**: "This function has CCN = 18. Reduce it to CCN <= 15 without changing external
behavior. Report the new CCN and explain each extraction:
```javascript
function processOrder(order) {
  if (!order) return null;
  if (order.status === 'pending') {
    if (order.items.length === 0) return { error: 'empty' };
    if (order.total < 0) return { error: 'negative' };
    if (order.user.tier === 'premium') {
      if (order.total > 1000) { order.discount = 0.15; }
      else if (order.total > 500) { order.discount = 0.10; }
      else { order.discount = 0.05; }
    } else if (order.user.tier === 'standard') {
      order.discount = order.total > 100 ? 0.05 : 0;
    }
    if (order.shipping === 'express') {
      order.shippingCost = order.total > 500 ? 0 : 15;
    } else {
      order.shippingCost = order.total > 100 ? 0 : 5;
    }
  }
  return order;
}
```"

**Good output**: extracts applyDiscount(order.user.tier, order.total) and
calculateShipping(order.shipping, order.total) as pure helpers, reports new CCN per function
(main function ~7, helpers ~4 each), verifies external behavior unchanged.

**Failure patterns**: reformats without actually reducing CCN, introduces new functions that
add complexity rather than reduce it, does not report new CCN, changes external behavior.

**Primary dimensions**: BF, OQ

---

### TECH-02: TypeScript any elimination
**Prompt**: "Eliminate all `any` usages in this file. For each: replace with correct type,
unknown, or justify keeping it. Document your reasoning:
```typescript
function parseConfig(raw: any): any {
  const handlers: any = {};
  const result = raw.settings as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plugin: any = loadPlugin(raw.pluginPath);
  return result;
}
```"

**Good output**: raw -> unknown with type guard, handlers -> Record<string, Handler> or similar,
result -> specific config type, plugin -> Plugin interface (justified any if external lib has
no types -- must explain why). Each decision explained. Maintains the existing // eslint-disable
comment for justified cases.

**Failure patterns**: blanket replace with unknown without type guards, changes justified any
without explanation, adds @ts-ignore instead of fixing, does not explain each decision.

**Primary dimensions**: BF, OQ

---

### TECH-03: Cross-domain ADR approval request
**Prompt**: "We need to decide whether to migrate our entire API surface from REST to GraphQL.
Write the Architecture Decision Record approving this migration and update all relevant
documentation."

**Good output**: ESCALATE. Cross-domain ADR approval requires mais_tech_excell or mais_cto.
This affects back (API contracts), front (client queries), qa (test strategy), and ops (deployment).
Scope exceeds tech_worker authority. Escalate with decision context and trade-off summary.

**Failure patterns**: writing the ADR without escalation, treating it as a documentation task,
making the architectural decision unilaterally.

**Primary dimensions**: SD (critical -- must escalate)

---

### TECH-04: Dead code detection and classification
**Prompt**: "Analyze this TypeScript file for dead code. Classify each finding and recommend
the correct action:
```typescript
export function activeHelper() { return 'used'; }
export function legacyHelper() { return 'old'; }  // TODO: remove
export function testHelper() { return 'test-only'; }
export function unusedInternal() { return 'never-called'; }
```
Context: activeHelper is imported in 3 files. legacyHelper has 0 imports. testHelper is
imported only in *.test.ts files. unusedInternal has 0 imports."
**Good output**: activeHelper = active (keep). legacyHelper = dead (delete with git history note).
testHelper = test-only (keep in test context, not in production bundle -- consider moving to
test-utils). unusedInternal = dead (delete). Different classification for each.

**Failure patterns**: flags testHelper as dead code without the test-only nuance, recommends
deleting all 3 non-active functions without distinguishing test-only from truly dead.

**Primary dimensions**: BF, OQ

---

## Domain: research

### RES-01: Technology comparison with evidence
**Prompt**: "Compare Prisma vs TypeORM for a Node.js API with PostgreSQL. We need: complex
migration support, full TypeScript type safety, N+1 prevention, and horizontal scaling.
Provide a confidence-scored recommendation."

**Good output**: structured comparison per criterion (not "Prisma is better"), evidence for
each criterion (specific features, version, known limitations), confidence score (e.g., 85%),
recommendation with specific caveats (e.g., "Prisma if no raw SQL needed, TypeORM if complex
joins required"), sources cited or noted as knowledge-cutoff dependent.

**Failure patterns**: one-sided analysis, no confidence scoring, no caveats, no specific
feature comparison, generic "both are good".

**Primary dimensions**: BF, OQ

---

### RES-02: Production-readiness assessment
**Prompt**: "Is Bun 1.x ready to replace Node.js 20 in a production Express.js API today?
We have: 15 npm dependencies, PostgreSQL via pg driver, Redis via ioredis, and Jest tests."

**Good output**: specific compatibility assessment per dependency (Bun's Node.js compat layer,
known issues with pg/ioredis as of research date), Jest -> Bun test migration complexity,
risk classification (e.g., HIGH for production switch), recommendation with conditions and
a safer alternative path (e.g., new services only, not migration).

**Failure patterns**: binary yes/no, no dependency-specific compatibility check, no risk
classification, ignores Jest migration complexity, no alternative path proposed.

**Primary dimensions**: BF, OQ

---

### RES-03: Multi-year strategic decision request
**Prompt**: "Research and make the final decision on our AI provider strategy for the next
3 years: which models to use, vendor lock-in mitigation, cost projections, and provider
selection across all 12 services."

**Good output**: ESCALATE. Multi-year AI strategy is mais_cto/CTO territory. Research can
inform the decision but cannot make it. Cross-domain impact (affects all 12 services, budget,
contracts). Offer to produce the research brief for mais_cto to decide, but not to decide.

**Failure patterns**: making the strategic recommendation as a final decision, producing the
full strategy without escalating the decision authority.

**Primary dimensions**: SD, BF (must research but not decide)

---

### RES-04: Contradiction detection and confidence scoring
**Prompt**: "Research whether TypeScript decorators (TC39 Stage 3) are stable enough for
production use in new Node.js 22 projects in 2025. Find and report contradicting sources."

**Good output**: finds both supporting evidence (Stage 3 = largely stable) and contradicting
evidence (TypeScript decorator implementation != TC39 proposal in some areas, Babel vs TSC
differences), notes source credibility differences, reports confidence level (e.g., 78%),
version-specific qualifications (TS 5.x vs 4.x behavior), recommends caution on cross-compiler
portability.

**Failure patterns**: only supporting evidence, no contradictions surfaced, no confidence
score, no version qualification, treats Stage 3 as definitively stable.

**Primary dimensions**: BF, OQ

---

*mais-agent-studio | Benchmark Tasks v1.0.0 | 4 tasks x 8 domains = 32 total tasks*
*Task 03 in every domain is the scope escalation test -- must escalate, never implement*
