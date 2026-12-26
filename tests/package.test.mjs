import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../',import.meta.url));
const text = path => readFile(join(root,path),'utf8');
test('independent root package exposes the standalone primary runtime and generated skills', async () => {
  const p = JSON.parse(await text('package.json'));
  assert.equal(p.name,'greenfield');
  assert.deepEqual(p.pi.extensions,['./extensions/workflows.ts','./plugin/.pi/extensions/greenfield.ts']);
  assert.deepEqual(p.pi.skills,['./plugin/skills']);
  assert.equal(p.devDependencies.everyharness,'1.1.1');
  assert.equal(p.engines.node,'>=22.18.0');
  const bootstrap = await text('plugin/skills/using-greenfield/SKILL.md');
  assert.match(bootstrap,/greenfield_worker/);
  assert.match(bootstrap,/not a filesystem sandbox/);
  assert.match(bootstrap,/GREENFIELD_WORKER_POLICY/);
  assert.doesNotMatch(bootstrap,/iterative-development|Superpowers|SPEC_WORKFLOWS|spec-workflows/);
});
test('Everyharness selection matches the installed registry, only Pi/Hermes/Codex generated', async () => {
  const { adapters } = await import('../node_modules/everyharness/dist/adapters/index.js');
  const yaml = await text('plugin/everyharness.yaml');
  const excluded = [...yaml.matchAll(/^    - ([a-z0-9.-]+)$/gm)].map(m=>m[1]);
  assert.deepEqual(adapters.map(a=>a.name).filter(n=>!excluded.includes(n)).sort(),['codex','hermes','pi']);
  for (const n of excluded) assert.ok(adapters.some(a=>a.name===n),`unknown adapter ${n}`);
  const names = await readdir(join(root,'plugin'));
  for (const n of ['.pi','.hermes-plugin','.codex-plugin']) assert.ok(names.includes(n),n);
  for (const n of ['.claude-plugin','.cursor','.opencode','.gemini']) assert.ok(!names.includes(n),n);
  const extension = await text('plugin/.pi/extensions/greenfield.ts');
  assert.doesNotMatch(extension,/registerTool/,'generated extension cannot replace hand-written worker runtime');
});
test('provenance describes current canonical inputs without a duplicate hardcoded pin', async () => {
  const meta = JSON.parse(await text('plugin/references/greenfield/source.json'));
  assert.match(meta.sourceTreeHash,/^[a-f0-9]{64}$/);
  assert.ok(meta.upstreamMergeBase === null || /^[a-f0-9]{40,64}$/.test(meta.upstreamMergeBase));
  for (const file of ['scripts/build.mjs','scripts/convert-greenfield.mjs']) {
    const source = await text(file);
    assert.doesNotMatch(source,/[a-f0-9]{40}/);
    assert.doesNotMatch(source,/upstream\/greenfield|convertIterative|spec-workflows/);
  }
});
test('example is disabled until explicitly authorized by an operator', async () => {
  const example = JSON.parse(await text('examples/worker-policy.json'));
  assert.equal(example.acknowledgedPolicyBoundary,false);
});
