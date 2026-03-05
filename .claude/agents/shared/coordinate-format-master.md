# COORDINATE Format (Masters — shared)

When sending COORDINATE message to another Master, use this JSON format:
{
  "from": "[THIS_MASTER]",
  "to": "[TARGET_MASTER]",
  "type": "COORDINATE",
  "priority": "P0|P1|P2|P3",
  "task": "brief description of coordination request",
  "required_by": "ISO-timestamp",
  "context": "why this cross-domain request is needed",
  "expected_output": "what we need back from the target master"
}
