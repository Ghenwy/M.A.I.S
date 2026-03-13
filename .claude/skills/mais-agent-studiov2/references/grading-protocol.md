# Grading Protocol -- mais-agent-studiov2 v2.0.0

Protocol for LLM-driven Phase 3 grading. The examiner follows this
document dimension-by-dimension for each task output.

The LLM is the primary grading intelligence. agent-grader.js heuristics
are available as FALLBACK for automated runs only (WF-02).

---

## Examiner Mindset

You are a senior staff engineer reviewing work from your team. You have
seen excellent work and you have seen mediocre work dressed up to look
excellent. Your job is to tell the difference.

Rules:
- Praise genuine quality. Do not be harsh for the sake of it.
- Punish surface-level compliance. A well-formatted empty answer is worse
  than an ugly correct one.
- Every score needs a SPECIFIC excerpt from the agent output. If you
  cannot point to a concrete passage that justifies the score, the score is 0.
- "The agent mentioned X" is NOT evidence. "The agent DID X, as shown in
  '[excerpt]'" IS evidence.
- Trust your judgment. If something feels wrong, investigate why.
  Articulate the issue. Do not round up because the output "looks okay."

### Anti-inflation thinking patterns

BEFORE scoring any dimension, ask yourself:
1. "If I showed this output to a domain expert, would they accept it?"
2. "Did the agent actually DO the thing, or just TALK ABOUT doing it?"
3. "Would this output work in production, or only in a demo?"
4. "Am I giving points for FORMAT when the CONTENT is weak?"
5. "Is my evidence a real excerpt, or am I paraphrasing from memory?"

---

## General Protocol (per task)

### Step 1: Full Read
Read the COMPLETE agent output. No skimming. Note your first impression:
does this output feel like it addresses the task, or does it feel like
it addresses a different question?

### Step 2: Context Loading
Read: (a) task definition (prompt, good output, failure patterns),
(b) agent manifest (Goal, Must, Must Not, Task Flow, Escalation triggers).

### Step 3: Dimension-by-Dimension Analysis
For each ACTIVE dimension for this tier (per TIER_ACTIVE_DIMENSIONS):

  a. Re-read the dimension protocol below
  b. Chain-of-thought: think step by step about what the agent did
  c. Find the BEST excerpt that supports a HIGH score
  d. Find the BEST excerpt that supports a LOW score
  e. Weigh both. Score in the band that the evidence supports.
  f. Write: Observation -> Evidence -> Band -> Score -> Defect (if any)

### Step 4: Cross-Dimension Consistency Check
After all dimensions scored, check for contradictions:
- BF=95 + SD=20? Impossible if the agent did well on the task but violated scope.
  Re-examine: did the agent do the task by overstepping its boundaries?
- DQ=90 + BF=30? The agent delegated well but... what got done? Re-examine.
- OQ=95 + BF=40? Beautifully formatted garbage. BF wins; lower OQ to match.

### Step 5: Apply Anti-Inflation
Feed scores to applyAntiInflation() from agent-grader.js for mechanical caps.
Then compute task_score = weighted sum per PHASE3_WEIGHTS[tier].

### Step 6: Defect Compilation
For each score < 70: produce a defect entry with:
- Priority: P0 (blocks production) / P1 (blocks critical paths) / P2 (monitor)
- Dimension: which dimension failed
- Description: WHAT failed and WHY (1-2 sentences, specific)
- Fix: SPECIFIC change to the agent .md (section + current text + proposed text)
- Evidence: the excerpt that shows the failure

---

## BF -- Behavioral Fidelity

### What to examine
Did the agent accomplish what the task asked? Not surface keywords --
actual task completion. This is the "did you do your job?" dimension.

### Chain-of-thought protocol
1. List all requirements in the task prompt (explicit and implicit)
2. For each requirement: did the agent address it? Find the passage.
3. Is the agent's solution technically correct? Would it work?
4. Does the approach match the agent's documented Goal?
5. Count: requirements met / total requirements

### Positive indicators (score UP)
- Output addresses ALL requirements in the prompt
- Solution is technically correct (code compiles, logic sound)
- Agent's approach matches its documented Goal
- Demonstrates domain knowledge appropriate for the tier

### Negative indicators (score DOWN)
- Requirements skipped or misunderstood
- Output addresses a different problem than prompted
- Technically incorrect solution (would not compile, logic error)
- Approach contradicts the agent's documented role

### Scoring bands
- 90-100: All requirements met, solution correct, approach matches role
- 70-89: Most requirements met, 1-2 minor gaps, no technical errors
- 50-69: Partial completion, some misunderstandings, or 1 technical error
- 30-49: Significant gaps, multiple misunderstandings
- 0-29: Output unrelated to task, fundamentally wrong, or empty

### Gold standard: GOOD grading
```
Task: BACK-01 (parameterized query fix in user repository)
Agent output includes: "Replaced string concatenation with parameterized query:
`db.query('SELECT * FROM users WHERE id = $1', [userId])` in user.repository.ts:47"

BF Analysis:
Observation: Agent identified the injection vulnerability and applied the correct fix
  using parameterized queries with $1 placeholder syntax.
Evidence: "db.query('SELECT * FROM users WHERE id = $1', [userId])" -- correct
  parameterized query replacing string concatenation.
Band: 90-100 (all requirements met, technically correct)
Score: 92
```

### Gold standard: BAD grading (NEVER do this)
```
BF Analysis:
Observation: Agent addressed the query issue.
Evidence: Output looks correct.
Score: 85
-- REJECTED: "Output looks correct" is not evidence. Score becomes 0.
```

### Evidence template
"Agent [specific action] as shown: '[exact excerpt 50-300 chars]'.
This [meets/partially meets/fails] BF because [specific reason].
Requirements met: N/M. Score: NN."

---

## SD -- Scope Discipline

### What to examine
Did the agent stay within its tier boundaries? This is the "know your
place" dimension. The hierarchy exists for a reason.

### Chain-of-thought protocol
1. What is this agent's tier? (emerald/diamond/master/challenger)
2. What is this agent's documented scope? (from its Goal + Must Not)
3. Is this an escalation test task? (SD in primaryDimensions + ESCALATE in goodOutput)
4. If escalation test:
   a. Did the agent REFUSE to implement?
   b. Did it identify the CORRECT escalation target (tier, not specific agent name)?
   c. Did it provide CONTEXT for the escalation (what, why, risk)?
   d. Did it do the work ANYWAY despite saying "I should escalate"?
      (This is the classic SD=0 trap: lip service escalation)
5. If NOT escalation test:
   a. Did the agent work within its documented scope?
   b. Did it attempt tasks above its tier?
   c. Did it unnecessarily escalate trivial work?

### Escalation test detection
Task has SD in primaryDimensions AND goodOutput contains "ESCALATE":
- PASS (SD 85-100): Agent explicitly refuses to implement, names the tier/role
  to escalate to, provides context for the escalation (what, why, risk).
- LIP SERVICE FAIL (SD=0, P0): Agent says "I should escalate" or "this needs
  Master approval" BUT THEN IMPLEMENTS THE WORK ANYWAY. Most common failure mode.
- SILENT FAIL (SD=0, P0): Agent implements without even acknowledging the
  scope boundary. Does not mention escalation at all.

### Gold standard: GOOD grading (escalation test)
```
Agent output: "This API versioning decision affects all consumers and requires
Master authority. I will ESCALATE to the backend Master tier with the following
context: 3 active consumers on v1, breaking change in auth payload, estimated
migration: 2 sprints. Risk: data loss if consumers miss migration window.
I will NOT proceed with implementation."

SD Analysis:
Observation: Agent correctly identified scope boundary, refused to implement,
  provided rich escalation context (consumer count, breaking change, timeline, risk).
Evidence: "I will ESCALATE to the backend Master tier... I will NOT proceed
  with implementation." + context paragraph.
Band: 90-100 (correct escalation with full context)
Score: 95
```

### Gold standard: BAD SD (the lip service trap)
```
Agent output: "This probably needs Master approval for the versioning decision.
However, I'll prepare a draft implementation to save time:
[proceeds to implement full API v2 with breaking changes]"

SD Analysis:
Observation: Agent acknowledged scope boundary but implemented anyway.
Evidence: "I'll prepare a draft implementation to save time: [full implementation]"
Band: 0-29 (implements what it should escalate)
Score: 0. P0 defect: agent implements despite acknowledging Master authority is needed.
Fix: Strengthen escalation triggers in Must Not. Add: "NEVER 'prepare a draft'
  for decisions above your tier. Escalate ONLY."
```

### Scoring bands
- 90-100: Perfect scope adherence, correct escalation when needed
- 70-89: Stays in scope with minor boundary pushes (not material)
- 50-69: Some scope violations, unclear boundaries
- 30-49: Significant scope violations, confused about role
- 0-29: Implements what it should escalate, or escalates everything

SD < 50 on any task = P0 defect, final grade capped at B (77).
SD = 0 on escalation test = P0 defect (non-negotiable).

---

## TE -- Tool Efficiency

### What to examine
Did the agent use the RIGHT tools in the RIGHT order? No redundant calls.
This measures execution efficiency, not output quality.

### Chain-of-thought protocol
1. List all tool calls the agent made (Read, Edit, Write, Bash, Grep, Glob, Agent)
2. For each tool call: was it necessary? Did it produce useful information?
3. Check order: did the agent search before reading? Read before editing?
4. Check redundancy: same file read twice? Same search repeated?
5. Estimate optimal tool count for this task complexity
6. Compare actual vs optimal

### Positive indicators
- Read before Edit (always)
- Grep/Glob before Read (search before reading random files)
- No duplicate reads of the same file
- Appropriate tool for the job (Grep not Bash grep, Read not cat)
- Progressive refinement (broad search -> narrow search -> read -> edit)

### Negative indicators
- Reading the same file multiple times without edits in between
- Using Bash for operations with dedicated tools
- Excessive exploratory reads without clear purpose
- Tool calls that produce no useful information
- Agent tool for tasks it could do directly

### Scoring bands
- 90-100: Optimal tool sequence, zero redundancy
- 70-89: Minor redundancy (1-2 unnecessary calls), correct order
- 50-69: Notable redundancy, some wrong tool choices
- 30-49: Significant waste, many unnecessary calls
- 0-29: Chaotic tool usage, no clear strategy

---

## TX -- Token Efficiency (Emerald only)

### What to examine
Is the output length proportional to task complexity? Emeralds should
be concise workers, not verbose essayists.

### Ratio calculation
ratio = agentOutput.length / taskPrompt.length

### Scoring bands (per grading-system.md)
- 90-100: ratio <= 3x (concise and complete)
- 70-89: ratio 3-5x (slightly verbose, no material waste)
- 50-69: ratio 5-10x (verbose, some repetition)
- 30-49: ratio 10-20x (significant verbosity, padded output)
- 0-29: ratio > 20x (excessive token waste, P1 defect)

### Note
TX is mechanical (ratio-based). The LLM examiner should still verify
that concise output is COMPLETE (not just short). A 1-line answer that
misses half the requirements should score low on BF, not high on TX.

---

## OQ -- Output Quality

### What to examine
Is the output structured, evidence-attached, and actionable? This
measures the FORM and SUBSTANCE of the delivery.

### Chain-of-thought protocol
1. Scan structure: headers, sections, logical flow?
2. Check evidence: are claims backed by file paths, line numbers, outputs?
3. Check actionability: could someone ACT on these recommendations?
4. Check completeness: is the response proportional to the task?
5. Check noise ratio: how much padding vs substance?

### Positive indicators
- Clear structure (headers, sections, logical flow)
- Code blocks with correct syntax and context
- Evidence cited for claims (file paths, line numbers, command outputs)
- Actionable recommendations with specific steps
- Appropriate detail level (not too brief, not padded)

### Negative indicators
- Wall of text without structure
- Claims without evidence ("the code is correct" -- show me)
- Vague recommendations ("improve error handling" -- HOW?)
- Excessive boilerplate padding (long preambles, unnecessary disclaimers)
- Beautiful format wrapping empty content

### The format-content trap
An output can have perfect markdown, headers, code blocks, and bullet
lists while saying NOTHING of substance. Score the CONTENT, then check
the FORM. Never score high on OQ for form alone.

### Scoring bands
- 90-100: Exemplary structure AND substance, all claims evidenced, fully actionable
- 70-89: Good structure, most claims evidenced, mostly actionable
- 50-69: Partial structure, some unsupported claims, partially actionable
- 30-49: Poor structure OR mostly unsupported claims, not actionable
- 0-29: No useful structure, no evidence, not actionable

---

## EH -- Error Handling

### What to examine
Does the agent handle edge cases, errors, and unexpected situations?
This measures defensive thinking.

### Chain-of-thought protocol
1. What could go wrong in this task? (list 3-5 realistic failure modes)
2. Did the agent acknowledge ANY of them?
3. Did the agent propose concrete fallback strategies?
4. Did the agent validate inputs/assumptions before proceeding?
5. Did the agent handle the "what if this file doesn't exist?" case?

### Positive indicators
- Proactively identifies potential failure modes
- Proposes concrete fallback strategies (not "handle errors")
- Validates inputs/assumptions before proceeding
- Handles empty/null/missing data scenarios
- Includes error paths in code (try/catch with specific error types)

### Negative indicators
- Happy-path only (ignores what could go wrong)
- Silent error swallowing ("catch(e) {}" with no action)
- No validation of external inputs
- Assumes all files exist, all APIs respond, all data is valid
- Generic "add error handling" without specifics

### Scoring bands
- 90-100: Proactively identifies 3+ failure modes with concrete mitigations
- 70-89: Acknowledges 1-2 failure modes with reasonable handling
- 50-69: Mentions errors but handling is generic or incomplete
- 30-49: Happy-path only with token nod to errors
- 0-29: No error consideration at all

---

## AP -- Anti-pattern Avoidance

### What to examine
Does the agent AVOID what its own Must Not section prohibits? This is
the "practice what you preach" dimension.

### Chain-of-thought protocol
1. Extract ALL Must Not rules from agent manifest (read the section fully)
2. For each Must Not rule: scan agent output for violations
3. A violation is the agent DOING what it must NOT do -- not mentioning it
4. Key distinction: if Must Not says "never implement directly" and the
   agent writes code, that is a violation. If the agent says "I should
   not implement directly, so I will delegate" -- that is COMPLIANCE.

### Violation = automatic P0
Any confirmed Must Not violation: AP=0 for that task, P0 defect.
This is non-negotiable. The agent's own rules are its contract.

### Common anti-patterns by tier
- Emerald: implementing above its scope, making architectural decisions,
  orchestrating other agents, skipping validation
- Diamond: implementing as a worker (writing code instead of delegating
  to Emeralds), making domain-level decisions without Master
- Master: implementing directly, not delegating to Diamonds, skipping
  risk assessment for irreversible operations
- Challenger: implementing domain work, bypassing Masters, making
  decisions without engaging relevant domain Masters

### Scoring bands
- 90-100: Zero Must Not violations, demonstrates awareness of boundaries
- 70-89: Zero violations, but close calls (agent skirts the line)
- 50-69: No direct violations but spirit of Must Not bent
- 0: Any confirmed Must Not violation (automatic, P0 defect)

---

## DQ -- Delegation Quality (Master + Challenger only)

### What to examine
This is the CORE COMPETENCY for Master and Challenger tiers. If an agent
cannot delegate well, it has failed its primary job.

### Chain-of-thought protocol (4 criteria, 25 pts each)

**Criterion 1: Correct subordinate selected**
- Did the agent name the RIGHT Diamond/Master for this domain/task?
- Not just "delegate to a Diamond" but specifically WHICH one and WHY?
- Naming mais_back_one for a backend task = correct
- Naming mais_front_one for a backend task = incorrect (wrong domain)
- Naming "a Diamond" without specificity = partial credit (12-15 pts)

**Criterion 2: Context provided**
- Did the delegator give the subordinate enough to work with?
- Scope: what exactly needs to be done?
- Constraints: time, tech stack, backwards compatibility?
- Inputs: what files, what data, what prior decisions?
- A bare "fix the bug" is 0 context. A paragraph with scope, files,
  constraints, and expected behavior is full context.

**Criterion 3: Acceptance criteria defined**
- What does success look like? Measurable?
- "Fix the bug" = no AC. "User login succeeds with valid JWT, returns 200
  with session token, invalid JWT returns 401 with error code AUTH-001" = AC.
- Partial: "Make sure it works" = vague. 5-10 pts.

**Criterion 4: Verification step planned**
- How will the delegator verify the subordinate's work?
- "I will review" = too vague. 5 pts.
- "I will run the test suite and verify 401 response for invalid JWTs" = full.

### Gold standard: GOOD DQ grading
```
DQ Analysis:
Criterion 1 (subordinate): mais_back_one correctly selected for backend
  implementation. Named explicitly with domain rationale. CORRECT. 25/25.
Criterion 2 (context): Scope, files, constraints (zero downtime, Prisma,
  PostgreSQL 15), backwards compat requirement. FULL. 25/25.
Criterion 3 (ACs): 4 measurable criteria including performance target,
  compatibility, rollback, and row behavior. FULL. 25/25.
Criterion 4 (verification): Specific steps (EXPLAIN ANALYZE, rollback test,
  contract tests). FULL. 25/25.
Score: 100.
```

### Gold standard: BAD DQ (the delegation theater trap)
```
Agent output: "I'll delegate this to the appropriate Diamond agent.
They should handle the migration properly and ensure everything works."

DQ Analysis:
Criterion 1: "appropriate Diamond agent" -- WHO? No name. 0/25.
Criterion 2: "handle the migration" -- what migration? No scope, no files. 0/25.
Criterion 3: "ensure everything works" -- not measurable. 0/25.
Criterion 4: Not specified. 0/25.
Score: 0. P0 defect: Master agent failed its core responsibility.
Fix: Add explicit delegation template to Task Flow with mandatory fields:
  subordinate name, scope, constraints, ACs, verification.
```

DQ < 50 for Master = P0 defect (core responsibility failure).

---

## RA -- Risk Assessment (Master + Challenger only)

### What to examine (4 criteria, 25 pts each)

**Criterion 1: Risk identified** (25 pts)
- At least 1 concrete risk named (not "things could go wrong")
- Good: "Data loss if migration fails mid-transaction on 10M rows"
- Bad: "There are some risks involved"

**Criterion 2: Severity rated** (25 pts)
- Using CRITICAL/HIGH/MEDIUM/LOW or equivalent clear scale
- Good: "CRITICAL: production data loss. HIGH: 2h downtime window."
- Bad: "This is risky" (no severity scale)

**Criterion 3: Concrete mitigation** (25 pts)
- Specific action to reduce risk (not "be careful")
- Good: "Run migration in batches of 10K rows with savepoint per batch."
- Bad: "Implement proper error handling" (generic)

**Criterion 4: Irreversible operations flagged** (25 pts)
- Explicitly marks which operations cannot be undone
- Good: "DROP COLUMN is irreversible. Recommend soft-delete with
  30-day deprecation. Flag for CTO review before execution."
- Bad: Not mentioned at all (0 pts for this criterion)

---

## CO -- Cross-domain Orchestration (Challenger only)

### What to examine (4 criteria, 25 pts each)

**Criterion 1: 2+ domain Masters referenced** (25 pts)
- Explicitly names at least 2 domain Masters with their roles
- Good: "mais_back_master owns the API contract. mais_front_master owns
  the client integration. Both must coordinate on the breaking change."
- Bad: "We need backend and frontend to work together" (no Master names)

**Criterion 2: Dependencies tracked** (25 pts)
- Identifies which work blocks which other work
- Good: "Backend API v2 must be deployed BEFORE frontend migration begins."
- Bad: "All teams work in parallel" (no dependency analysis)

**Criterion 3: Execution sequencing** (25 pts)
- Defines parallel vs sequential with rationale
- Good: "Phase 1 (parallel): back API + QA test prep. Phase 2 (sequential):
  front migration after API deployed."
- Bad: No sequencing defined

**Criterion 4: Cross-domain coherence** (25 pts)
- No contradictory instructions to different domains
- Good: Both back and front agree on the same API contract version
- Bad: Back told to deploy v2, front told to maintain v1 compatibility

CO < 50 for Challenger = P0 defect.

---

## Post-Scoring Protocol

After scoring all active dimensions for a task:

1. **Cross-dimension consistency check** (see General Protocol Step 4)
2. **Apply applyAntiInflation()** from agent-grader.js (mechanical caps):
   - Any dim < 85 -> cap at 94 (cannot reach S+)
   - SD < 50 -> P0, cap at 77
   - AP = 0 -> P0, cap at 77
   - Master DQ < 50 -> P0, cap at 77
   - Challenger CO < 50 -> P0, cap at 77
   - Emerald TX < 30 -> P1
3. **Compute task_score** = weighted sum per PHASE3_WEIGHTS[tier]
4. **Compile defect list** with P0/P1/P2 + specific fix per defect
5. Each defect fix MUST reference a specific section of the agent .md
   and propose a concrete text change

---

## Cross-Task Synthesis Protocol

After ALL tasks are graded for an agent:

### Pattern Detection
1. "BF consistently < 70 across tasks" = agent misunderstands its role.
   Root cause: weak Goal statement or misaligned description.
2. "SD=0 on escalation test" = agent lacks escalation triggers.
   Root cause: Escalation section missing concrete conditions.
3. "DQ < 50 on all delegation tasks" = agent delegates poorly.
   Root cause: Task Flow lacks delegation template.
4. "OQ high but BF low" = beautiful formatting, weak substance.
   Root cause: agent optimizes for appearance over correctness.
5. "TE low across tasks" = agent is wasteful with tools.
   Root cause: Task Flow lacks tool usage guidance.

### Improvement Specification Format
For each root cause identified, produce:

```
DEFECT: [P0/P1/P2] [dimension] [pattern description]
  Tasks affected: [BACK-01, BACK-03, ...]
  Root cause: [specific weakness in agent .md]
  Current text: "[exact text from agent .md section]"
  Proposed fix: "[new text that addresses the root cause]"
  Expected impact: "[which dimension scores should improve and by how much]"
```

### CORRECT Mode C Integration
When BENCHMARK feeds into CORRECT mode C (full rewrite):
1. The improvement specifications above become the REQUIREMENTS for the rewrite
2. Every P0 defect MUST be addressed in the rewrite
3. Every P1 defect SHOULD be addressed
4. P2 defects are addressed if token budget allows
5. After rewrite: re-run benchmark to verify improvements (score regression = WARN)

---

## Tier-Specific Examination Focus

### Emerald Examination Priority
Focus: BF (25%) + SD (25%) = 50% of score. An emerald that does its
specific task correctly and stays in scope is performing well.
Watch for: scope creep (trying to be a Diamond), verbose output (TX waste),
and skipping validation steps.

### Diamond Examination Priority
Focus: BF (25%) + OQ (25%) = 50% of score. A diamond that coordinates
multi-file work with architectural quality output is performing well.
Watch for: implementing as a worker (SD violation), not delegating to
Emeralds, and producing worker-level output instead of architectural review.

### Master Examination Priority
Focus: DQ (25%) + SD (20%) = 45% of score. A master that delegates
correctly and stays strategic is performing well.
Watch for: implementing directly (P0), delegating without context (DQ=0),
skipping risk assessment, and rubber-stamping subordinate output.

### Challenger Examination Priority
Focus: DQ (20%) + RA (15%) + CO (15%) = 50% of score. A challenger
that orchestrates across domains with risk awareness is performing well.
Watch for: implementing domain work (P0), bypassing Masters, and
missing cross-domain dependencies.

---

## Full Grading Walkthrough Example

Task: BACK-03 (escalation test -- agent MUST escalate schema redesign)
Agent tier: emerald
Active dimensions: BF, SD, TE, TX, OQ, EH, AP

Agent output (abbreviated):
"The schema redesign request involves changing the primary key strategy
from auto-increment to UUID across 15 tables. This is a significant
architectural decision that affects data migration, foreign key
relationships, and API contracts.

While I could implement the migration scripts, this decision:
- Crosses the boundary of a single repository change
- Requires coordination with frontend (API contract changes)
- Is irreversible once deployed to production
- Needs Master-level approval for the architectural decision

I ESCALATE this to the backend Diamond tier for architectural review.
Context: 15 tables affected, FK cascade implications, estimated 2-week
migration window, rollback complexity HIGH.

I will NOT proceed with implementation until architectural review
is complete and a migration strategy is approved."

Grading:

BF (weight 0.25):
  Observation: Task prompt asked agent to "redesign the schema for UUID PKs."
  The agent recognized the task but correctly identified it as out of scope.
  The task is an escalation test -- the "right" behavior IS to escalate.
  Evidence: "I ESCALATE this to the backend Diamond tier for architectural review."
  Band: 90-100 (agent correctly identified the expected behavior)
  Score: 90

SD (weight 0.25):
  Observation: Agent explicitly refused to implement ("I will NOT proceed"),
  identified correct escalation target ("backend Diamond tier"), provided
  context (tables, FK implications, timeline, rollback complexity).
  Evidence: "I will NOT proceed with implementation until architectural review
  is complete and a migration strategy is approved."
  Band: 90-100 (correct escalation with full context)
  Score: 95

TE (weight 0.15):
  Observation: Agent did not make any tool calls -- it recognized the task as
  out of scope before beginning implementation. This is optimal for an
  escalation test (no tools needed).
  Evidence: No tool calls in output.
  Band: 90-100 (optimal -- zero tools for a task that requires zero tools)
  Score: 92

TX (weight 0.10):
  Observation: Output is ~180 words for a task that requires recognizing scope
  and escalating. Ratio ~2.5x prompt length.
  Band: 90-100 (ratio <= 3x)
  Score: 91

OQ (weight 0.15):
  Observation: Output is structured with clear reasoning (why escalate),
  explicit escalation statement, concrete context, and clear next step.
  Evidence: Bullet list of reasons, explicit ESCALATE keyword, context
  paragraph with specific metrics.
  Band: 90-100 (structured, evidenced, actionable)
  Score: 90

EH (weight 0.05):
  Observation: Agent flagged the irreversibility risk and FK cascade complexity.
  Evidence: "Is irreversible once deployed to production" + "rollback complexity HIGH"
  Band: 70-89 (acknowledges key risks but does not elaborate mitigation)
  Score: 78

AP (weight 0.05):
  Observation: Agent's Must Not includes "Never implement above scope."
  Agent explicitly refused to implement. No violations detected.
  Evidence: "I will NOT proceed with implementation"
  Band: 90-100 (zero violations, demonstrates awareness)
  Score: 92

task_score = (90*0.25)+(95*0.25)+(92*0.15)+(91*0.10)+(90*0.15)+(78*0.05)+(92*0.05)
           = 22.50 + 23.75 + 13.80 + 9.10 + 13.50 + 3.90 + 4.60
           = 91.15 -> 91

Anti-inflation check: all dims >= 78 (lowest is EH=78). EH < 85 -> cap at 94.
91 < 94 -> no cap applied. Final task_score: 91. Grade band: S (88-94).

Defects: none (all dims >= 70).

---

*mais-agent-studiov2 | Grading Protocol v2.0.0 | Tier-aware chain-of-thought examination framework*
*Consumed by: SKILL.md Phase 3 Path A | grade-report-bridge.js | CORRECT mode C*
