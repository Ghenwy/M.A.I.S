// Pure skill registry module — no I/O, no framework deps.
// Populated lazily at startup from slashCatalog.
// Graceful default: empty set -> isSkill() always returns false
// until initSkillRegistry() is called.

let _skillNames: ReadonlySet<string> = new Set();

export function initSkillRegistry(names: Iterable<string>): void {
  _skillNames = new Set(names);
}

export function isSkill(rawName: string): boolean {
  return _skillNames.has(rawName);
}

export function getSkillNames(): ReadonlySet<string> {
  return _skillNames;
}
