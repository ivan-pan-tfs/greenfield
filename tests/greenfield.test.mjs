import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));
const canonical = repository;
const scratch = process.env.TMPDIR || tmpdir();
async function generated(t) {
  const root = await mkdtemp(join(scratch, 'greenfield-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const module = await import('../scripts/convert-greenfield.mjs');
  await module.convertGreenfield(root);
  return { root, module };
}

test('maps host tools, dispatch schema, model inheritance, absolute roots and runtime receipts', async t => {
  const { root } = await generated(t);
  for (const name of await readdir(join(root, 'plugin/skills'))) {
    const text = await readFile(join(root, 'plugin/skills', name, 'SKILL.md'), 'utf8');
    assert.match(text, /Authoritative Pi\/OMP adaptation/);
    for (const mapping of ['Read → read', 'Write → write', 'Edit → edit', 'Bash → bash',
      'Agent / Task → greenfield_worker', 'Skill → read', 'AskUserQuestion → host approval',
      'TodoWrite → workspace task files']) assert.ok(text.includes(mapping), `${name}: ${mapping}`);
    assert.match(text, /absolute installed package root/);
    assert.match(text, /model inherits the parent/);
    assert.match(text, /\.greenfield\/runs/);
    assert.ok(!/\.claude\/projects|CLAUDE_PLUGIN_ROOT|\bsubagent_type\b|\bhaiku\b/i.test(text), `${name}: legacy host mechanics`);
    assert.doesNotMatch(text, /^allowed-tools:/m);
  }
  const analyze = await readFile(join(root, 'plugin/skills/greenfield-analyze/SKILL.md'), 'utf8');
  assert.match(analyze, /"tasks":\s*\[\s*\{\s*"role":/);
  assert.match(analyze, /"task":/);
  assert.match(analyze, /resume/);
  assert.match(analyze, /inherits the parent working directory/);
  assert.doesNotMatch(analyze, /ENCODED_CWD/);
});

test('strict sanitization fails closed without host-enforced filesystem isolation', async t => {
  const { root } = await generated(t);
  for (const name of ['greenfield-analyze', 'greenfield-sanitize', 'spec-sanitization',
    'second-pass-review', 'fidelity-validation', 'analysis-pipeline']) {
    const text = await readFile(join(root, 'plugin/skills', name, 'SKILL.md'), 'utf8');
    const preamble = text.slice(0, text.indexOf('\n---\n\n', text.indexOf('## Authoritative')));
    for (const rule of ['Strict sanitization MUST block', 'actual filesystem isolation',
      'Fresh context alone is not a clean room', 'greenfield_worker does not supply isolation',
      'sanitizer may read only approved raw specs', 'output-only reviewers must not read raw',
      'fidelity validators are contaminated', 'No isolation evidence means BLOCKED']) {
      assert.ok(preamble.includes(rule), `${name}: ${rule}`);
    }
    assert.ok(preamble.includes('every expected batch/file'), `${name}: missing fail-closed gates`);
  }
});

test('ships complete worker references, license, source metadata and every supporting asset', async t => {
  const { root, module } = await generated(t);
  assert.equal(module.GREENFIELD_SOURCE.license, 'Apache-2.0');
  assert.equal(module.GREENFIELD_SOURCE.name, 'Greenfield');
  assert.deepEqual(await readFile(join(root, 'plugin/references/greenfield/LICENSE')),
    await readFile(join(canonical, 'LICENSE')));
  const source = JSON.parse(await readFile(join(root, 'plugin/references/greenfield/source.json'), 'utf8'));
  assert.equal(source.license, module.GREENFIELD_SOURCE.license);
  assert.match(source.sourceTreeHash, /^[a-f0-9]{64}$/);
  assert.ok(source.upstreamMergeBase === null || /^[a-f0-9]{40,64}$/.test(source.upstreamMergeBase));
  for (const role of ['analyzer', 'sanitizer']) {
    const original = await readFile(join(canonical, 'agents', `${role}.md`), 'utf8');
    const text = await readFile(join(root, 'plugin/references/greenfield/agents', `${role}.md`), 'utf8');
    assert.ok(text.includes('Authoritative Pi/OMP adaptation'));
    assert.ok(text.includes('dirname(this file)/../../../..'));
    assert.ok(text.includes('Strict sanitization MUST block'));
    for (const match of original.matchAll(/greenfield:([a-z-]+)/g)) {
      const local = `plugin/skills/${match[1]}/SKILL.md`;
      assert.ok(text.includes(local), `${role}: omitted required ${local}`);
      assert.ok((await stat(join(root, local))).isFile());
    }
    const body = original.split('\n---\n')[1];
    for (const paragraph of body.trim().split('\n\n')) {
      assert.ok(text.includes(paragraph.replace(/\bWrite tool\b/g, 'write tool')), `${role}: omitted worker instructions`);
    }
  }
  async function files(directory, prefix = '') {
    const output = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      assert.notEqual(entry.name, '.git', 'methodology directories must not contain nested Git state');
      const path = join(prefix, entry.name);
      if (entry.isDirectory()) output.push(...await files(join(directory, entry.name), path));
      else output.push(path);
    }
    return output.sort();
  }
  const pristineBefore = new Map(await Promise.all((await files(join(canonical, 'skills'))).map(async path =>
    [path, await readFile(join(canonical, 'skills', path))])));
  for (const path of await files(join(canonical, 'skills'))) {
    if (path.endsWith('SKILL.md') || path === '.gitkeep') continue;
    assert.deepEqual(await readFile(join(root, 'plugin/skills', path)),
      await readFile(join(canonical, 'skills', path)), `supporting asset ${path}`);
  }
  // Rebuild is deterministic and does not alter canonical source files.
  const before = new Map(await Promise.all((await files(join(root, 'plugin'))).map(async path =>
    [path, await readFile(join(root, 'plugin', path))])));
  await module.convertGreenfield(root);
  assert.deepEqual(await files(join(root, 'plugin')), [...before.keys()]);
  for (const [path, bytes] of before) assert.deepEqual(await readFile(join(root, 'plugin', path)), bytes);
  for (const [path, bytes] of pristineBefore) assert.deepEqual(await readFile(join(canonical, 'skills', path)), bytes);
});

test('installed skills and workers resolve the package root after relocation into a spaced path', async t => {
  const { root } = await generated(t);
  const relocated = join(root, 'relocated package');
  await mkdir(relocated);
  await rename(join(root, 'plugin'), join(relocated, 'plugin'));
  const documents = (await readdir(join(relocated, 'plugin/skills')))
    .map(name => join(relocated, 'plugin/skills', name, 'SKILL.md'));
  documents.push(...['analyzer', 'sanitizer'].map(role =>
    join(relocated, 'plugin/references/greenfield/agents', `${role}.md`)));
  for (const file of documents) {
    const text = await readFile(file, 'utf8');
    const relativeRoot = text.match(/`dirname\(this file\)\/([^`]+)`/);
    assert.ok(relativeRoot, `${file}: root formula must be unambiguous code`);
    assert.equal(resolve(dirname(file), relativeRoot[1]), relocated);
    assert.ok(!text.includes(root), `${file}: build-machine path leaked`);
    for (const match of text.matchAll(/\$GREENFIELD_ROOT\/(plugin\/skills\/[a-z-]+\/SKILL\.md)/g)) {
      assert.ok((await stat(join(relocated, match[1]))).isFile(), `${file}: broken ${match[1]}`);
    }
  }
});

// Tracer bullet: complete, discoverable skill conversion.
test('generates all current root upstream skills and two full command entry skills', async t => {
  const { root, module } = await generated(t);
  const names = (await readdir(join(canonical, 'skills'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  assert.deepEqual((await readdir(join(root, 'plugin/skills'))).sort(),
    [...names, 'greenfield-analyze', 'greenfield-sanitize'].sort());
  for (const name of [...names, 'greenfield-analyze', 'greenfield-sanitize']) {
    const originalPath = !names.includes(name)
      ? join(canonical, 'commands', `${name.slice(11)}.md`)
      : join(canonical, 'skills', name, 'SKILL.md');
    const original = await readFile(originalPath, 'utf8');
    const converted = await readFile(join(root, 'plugin/skills', name, 'SKILL.md'), 'utf8');
    assert.match(converted, new RegExp(`^---\\nname: ${name}\\n`));
    // Preserve every section and all command phases, not a summary or pointer.
    const prose = original.replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '');
    for (const heading of prose.match(/^#{1,6} .+$/gm) || []) {
      assert.ok(converted.includes(heading), `${name}: missing section ${heading}`);
    }
    assert.ok(converted.length >= original.length * 0.9, `${name}: workflow truncated`);
  }
});