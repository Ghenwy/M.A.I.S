#!/usr/bin/env node
/**
 * MAIS+ Framework - Skills Indexer Tests
 *
 * The index is a pure function of the SKILL.md frontmatter: these tests check it
 * against the skill files on disk and against small trees built for the purpose.
 * Run through the runner (pass/fail come from test-helpers.js).
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

let searchDir = __dirname;
while (searchDir !== path.parse(searchDir).root && !fs.existsSync(path.join(searchDir, '.claude'))) {
  searchDir = path.dirname(searchDir);
}
const PROJECT_ROOT = searchDir;
const SCRIPT_PATH = path.join(PROJECT_ROOT, '.claude/core/scripts/build/skills-indexer.js');
const SKILLS_DIR = path.join(PROJECT_ROOT, '.claude/skills');
const TRACKED_INDEX = path.join(PROJECT_ROOT, '.claude/core/index/skills.json');
// The indexer writes to a temp file: the test must not rewrite the tracked index.
const WORK_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-indexer-test-'));
const OUTPUT_FILE = path.join(WORK_DIR, 'skills.json');

function check(condition, message) {
  if (condition) {
    pass(message);
  } else {
    fail(message);
  }
}

function writeSkill(skillsDir, dirName, frontmatterLines) {
  const skillDir = path.join(skillsDir, dirName);
  fs.mkdirSync(skillDir, { recursive: true });
  const content = ['---', ...frontmatterLines, '---', '', '# body', ''].join('\n');
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), content);
}

const indexer = require(SCRIPT_PATH);

try {
  // --- CLI over the real skills -------------------------------------------
  const stdout = execFileSync('node', [SCRIPT_PATH, `--output=${OUTPUT_FILE}`], { encoding: 'utf8' });
  const report = JSON.parse(stdout);
  const index = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
  const diskSkills = fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .filter(dirent => fs.existsSync(path.join(SKILLS_DIR, dirent.name, 'SKILL.md')))
    .map(dirent => dirent.name);

  check(report.totalSkills === index.totalSkills && report.output === OUTPUT_FILE,
    'CLI stdout is one JSON report with the output path and the skill count');
  check(report.skipped.length === 0, `no skill directory is skipped (${JSON.stringify(report.skipped)})`);
  check(index.totalSkills === diskSkills.length && index.skills.length === diskSkills.length,
    `index has one entry per SKILL.md on disk (${index.skills.length}/${diskSkills.length})`);
  check(index.version === '2.0.0', 'index version is 2.0.0');
  check(!('generated' in index), 'index carries no timestamp, so regenerating without changes is a no-op');

  const names = index.skills.map(skill => skill.name);
  const sortedNames = [...names].sort((a, b) => a.localeCompare(b));
  check(JSON.stringify(names) === JSON.stringify(sortedNames), 'skills are sorted by name');
  check(new Set(names).size === names.length, 'skill names are unique');

  const missingDirs = diskSkills.filter(dirName => !names.includes(dirName));
  check(missingDirs.length === 0, `every skill directory name matches its frontmatter name (${missingDirs.join(', ')})`);

  const requiredKeys = ['name', 'description', 'argumentHint', 'modelInvocable', 'invocation'];
  const incomplete = index.skills.filter(skill => requiredKeys.some(key => !(key in skill)));
  check(incomplete.length === 0, 'every entry has name, description, argumentHint, modelInvocable, invocation');
  const emptyDescriptions = index.skills.filter(skill => skill.description.length === 0);
  check(emptyDescriptions.length === 0, `no skill has an empty description (${emptyDescriptions.map(s => s.name).join(', ')})`);
  const badInvocation = index.skills.filter(skill => skill.invocation.cli !== `/${skill.name}`);
  check(badInvocation.length === 0, 'invocation.cli is /<name> for every skill');

  // Each description must be the one in the file, whole (the old index cut it at 400 characters).
  const mismatched = index.skills.filter(skill => {
    const content = fs.readFileSync(path.join(SKILLS_DIR, skill.name, 'SKILL.md'), 'utf8');
    const frontmatter = indexer.parseFrontmatter(content);
    return frontmatter.description !== skill.description;
  });
  check(mismatched.length === 0, `descriptions equal the frontmatter, untruncated (${mismatched.map(s => s.name).join(', ')})`);

  // --- The tracked index is current ----------------------------------------
  const trackedRaw = fs.readFileSync(TRACKED_INDEX, 'utf8');
  const generatedRaw = fs.readFileSync(OUTPUT_FILE, 'utf8');
  check(trackedRaw === generatedRaw,
    'tracked .claude/core/index/skills.json is up to date (else run skills-indexer.js)');

  // --- The hand-written list follows the folders ----------------------------
  const skillsDoc = fs.readFileSync(path.join(SKILLS_DIR, 'CLAUDE.md'), 'utf8');
  const listedNames = [...skillsDoc.matchAll(/`((?:mais[-_]|senior-|changelog|remote-sync)[a-z0-9_-]*)`/g)].map(match => match[1]);
  const listed = new Set(listedNames);
  const notListed = diskSkills.filter(dirName => !listed.has(dirName));
  const notOnDisk = [...listed].filter(name => !diskSkills.includes(name));
  check(notListed.length === 0, `skills/CLAUDE.md lists every skill on disk (missing: ${notListed.join(', ')})`);
  check(notOnDisk.length === 0, `skills/CLAUDE.md lists no skill that is gone (extra: ${notOnDisk.join(', ')})`);
  const docTotal = skillsDoc.match(/Total skills: (\d+)/);
  check(docTotal !== null && Number(docTotal[1]) === diskSkills.length,
    `skills/CLAUDE.md total matches disk (${docTotal ? docTotal[1] : 'none'}/${diskSkills.length})`);
  const sotDoc = fs.readFileSync(path.join(PROJECT_ROOT, '.claude/CLAUDE.md'), 'utf8');
  const sotTotal = sotDoc.match(/^## Skills \((\d+)\)/m);
  check(sotTotal !== null && Number(sotTotal[1]) === diskSkills.length,
    `.claude/CLAUDE.md "Skills (N)" matches disk (${sotTotal ? sotTotal[1] : 'none'}/${diskSkills.length})`);

  // --- A small tree with every case ----------------------------------------
  const fakeSkills = path.join(WORK_DIR, 'skills');
  writeSkill(fakeSkills, 'zeta', ['name: zeta', 'description: "Last by name"']);
  writeSkill(fakeSkills, 'alpha', [
    'name: alpha',
    'description: "Manual only skill"',
    'argument-hint: "<target> [--flag]"',
    'disable-model-invocation: true'
  ]);
  writeSkill(fakeSkills, 'nameless', ['description: "No name here"']);
  fs.mkdirSync(path.join(fakeSkills, 'empty-dir'), { recursive: true });
  fs.writeFileSync(path.join(fakeSkills, 'README.md'), 'not a skill');

  const fakeResult = indexer.readSkills(fakeSkills);
  const fakeNames = fakeResult.skills.map(skill => skill.name);
  check(JSON.stringify(fakeNames) === JSON.stringify(['alpha', 'zeta']), 'readSkills returns valid skills sorted by name');
  const alpha = fakeResult.skills[0];
  const zeta = fakeResult.skills[1];
  check(alpha.modelInvocable === false && alpha.argumentHint === '<target> [--flag]',
    'disable-model-invocation and argument-hint are read from the frontmatter');
  check(zeta.modelInvocable === true && zeta.argumentHint === null,
    'a skill without those keys is model-invocable and has a null argument hint');
  const skippedReasons = fakeResult.skipped.map(entry => `${entry.dir}:${entry.reason}`).sort();
  check(JSON.stringify(skippedReasons) === JSON.stringify(['empty-dir:NO_SKILL_MD', 'nameless:NO_FRONTMATTER_NAME']),
    `directories without SKILL.md or without a name are reported, not indexed (${skippedReasons.join(', ')})`);

  const fakeOutput = path.join(WORK_DIR, 'fake.json');
  const firstRun = indexer.indexSkills([`--output=${fakeOutput}`], fakeSkills);
  const firstBytes = fs.readFileSync(fakeOutput, 'utf8');
  indexer.indexSkills([`--output=${fakeOutput}`], fakeSkills);
  const secondBytes = fs.readFileSync(fakeOutput, 'utf8');
  check(firstRun.totalSkills === 2 && firstBytes === secondBytes, 'two runs over the same tree write identical bytes');

  // --- parseFrontmatter ----------------------------------------------------
  const parsed = indexer.parseFrontmatter('---\nname: test-skill\ndescription: "A test skill"\ntags: [a, b]\n---\nBody');
  check(parsed.name === 'test-skill' && parsed.description === 'A test skill' && parsed.tags.length === 2,
    'parseFrontmatter reads scalars, quoted strings and inline arrays');
  const multiline = indexer.parseFrontmatter('---\nname: multi\ndescription: "First line\nsecond line"\n---\n');
  check(multiline.description === 'First line second line', 'parseFrontmatter joins a quoted multiline value');
  const windows = indexer.parseFrontmatter('---\r\nname: crlf\r\n---\r\n');
  check(windows !== null && windows.name === 'crlf', 'parseFrontmatter accepts CRLF line endings');
  check(indexer.parseFrontmatter('No frontmatter here') === null, 'parseFrontmatter returns null without frontmatter');

  const invocation = indexer.getInvocationPattern('my-skill');
  check(invocation.cli === '/my-skill' && invocation.tool === 'Skill' && invocation.args === 'skill: "my-skill"',
    'getInvocationPattern builds the slash and Skill tool forms');
} catch (error) {
  fail(`skills-indexer test crashed: ${error.message}`);
} finally {
  fs.rmSync(WORK_DIR, { recursive: true, force: true });
}
