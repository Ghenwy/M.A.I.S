# IA-First Command Contract Template

Base IA-First Contract structure for defining command interactions within MAIS+.
This template provides standardized sections for Inputs, Outputs, Quality Gates, and a placeholder system for command-specific content.

---

## 1) Base IA-First Contract structure
- Contract ID: unique identifier for this contract
- Title: concise name of the command or task
- Version: semantic version of the contract
- Date: creation or last update date
- Objective: the desired effect or outcome of the command
- Context: domain, environment, and constraints under which the command operates
- Scope: boundaries and exclusions
- Roles: participants in the interaction (e.g., user, assistant, system)
- Preconditions: conditions that must be true before execution
- Postconditions: conditions guaranteed after execution
- Assumptions: any implicit assumptions
- Dependencies: other contracts or inputs required
- Sign-offs: optional review/approval notes

---

## 2) Inputs section template
- Purpose: describe inputs consumed by the command
- Format: list of input descriptors with a consistent schema

- Template (repeatable for each input):
- input: {{INPUT_NAME}}
  - type: {{INPUT_TYPE}}  (e.g., string, number, object, array)
  - required: {{REQUIRED}}  (true/false)
  - description: "{{DESCRIPTION}}"
  - example: "{{EXAMPLE}}"
  - validations: {{VALIDATIONS}}  (e.g., length, pattern, enum)

---

## 3) Outputs section template
- Purpose: describe outputs produced by the command
- Template (repeatable for each output):
- output: {{OUTPUT_NAME}}
  - type: {{OUTPUT_TYPE}}  (e.g., string, number, object, array)
  - description: "{{DESCRIPTION}}"
  - format: {{FORMAT}}  (e.g., json, text, markdown)
  - example: "{{EXAMPLE}}"

---

## 4) Quality Gates section template
- Gate: {{GATE_NAME}}
  - Trigger: {{TRIGGER_EVENT}}
  - Criteria: {{CRITERIA}}
  - Acceptance: {{ACCEPTANCE_CRITERIA}}  (e.g., passes all tests, specific metrics)
  - On Failure: {{ACTION_ON_FAILURE}}  (e.g., halt execution, return partial results, request clarification)
  - Evidence: {{EVIDENCE_REQUIRED}}  (true/false or list of artifacts)

---

## 5) Placeholder syntax for command-specific content
- Use the following placeholder tokens to inject command-specific content at generation time:
- {{TITLE}} — replaces the contract title
- {{OBJECTIVE}} — replaces the contract objective
- {{INPUTS}} — inserts the populated inputs section (repeats per input block)
- {{OUTPUTS}} — inserts the populated outputs section (repeats per output block)
- {{GATES}} — inserts the populated quality gates section
- {{DETAILS}} — any additional details or notes
- Examples:
- Replace {{TITLE}} with "Fetch User Profile" when generating a contract for a user profile fetch operation.
- The generated contract must include the resolved {{INPUTS}} and {{OUTPUTS}} blocks before execution.

---

## Notes
- This template is designed for IA-First workflows: provide intent and constraints up front, then fill concrete inputs/outputs as part of plan execution.
- Maintain consistent naming and data typing across inputs and outputs to enable reliable validation and tracing.
