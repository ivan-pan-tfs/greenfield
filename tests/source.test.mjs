import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { convertGreenfield } from '../scripts/convert-greenfield.mjs';
const repository = fileURLToPath(new URL('../', import.meta.url));

test('current root sources and newly added upstream skills/assets are discovered without a catalog or pin', async t => {
  const base = await mkdtemp(join(process.env.TMPDIR || tmpdir(), 'greenfield-source-'));
  t.after(() => rm(base, {recursive:true,force:true}));
  const sourceRoot = join(base,'canonical source'), output = join(base,'portable output');
  await mkdir(sourceRoot);
  for (const name of ['skills','commands','agents','LICENSE']) await cp(join(repository,name),join(sourceRoot,name),{recursive:true});
  const before = await convertGreenfield(output,{sourceRoot});
  const existing = join(sourceRoot,'skills/source-analysis/SKILL.md');
  await writeFile(existing,(await readFile(existing,'utf8'))+'\nROOT_CHANGE_MARKER\n');
  const added = join(sourceRoot,'skills/greenfield-new-upstream');
  await mkdir(join(added,'assets'),{recursive:true});
  await writeFile(join(added,'SKILL.md'),'---\nname: greenfield-new-upstream\ndescription: Original synthetic upstream fixture.\n---\n# Newly merged skill\nNEW_UPSTREAM_MARKER\n');
  await writeFile(join(added,'assets/input.txt'),'original synthetic asset\n');
  const after = await convertGreenfield(output,{sourceRoot});
  assert.notEqual(after.sourceTreeHash,before.sourceTreeHash);
  assert.equal(after.upstreamMergeBase,null,'archive fixture uses documented hash fallback');
  assert.match(await readFile(join(output,'plugin/skills/source-analysis/SKILL.md'),'utf8'),/ROOT_CHANGE_MARKER/);
  assert.match(await readFile(join(output,'plugin/skills/greenfield-new-upstream/SKILL.md'),'utf8'),/NEW_UPSTREAM_MARKER/);
  assert.equal(await readFile(join(output,'plugin/skills/greenfield-new-upstream/assets/input.txt'),'utf8'),'original synthetic asset\n');
  const actual = await convertGreenfield(join(base,'actual root output'));
  assert.equal(actual.sourceTreeHash,before.sourceTreeHash,'default reads this fork root, not a vendor snapshot');
});

test('build without an upstream remote keeps the recorded merge base only while inputs are unchanged', async t => {
  const root = await mkdtemp(join(process.env.TMPDIR || tmpdir(), 'greenfield-build-'));
  t.after(() => rm(root, {recursive:true,force:true}));
  for (const name of ['skills','commands','agents','LICENSE','instructions','scripts','plugin','package.json']) await cp(join(repository,name),join(root,name),{recursive:true});
  const path = join(root,'plugin/references/greenfield/source.json');
  const build = () => execFileSync(process.execPath,[join(root,'scripts/build.mjs')],{cwd:root,stdio:'pipe'});
  const recorded = {...JSON.parse(await readFile(path,'utf8')), upstreamMergeBase:'a'.repeat(40)};
  const before = JSON.stringify(recorded,null,2)+'\n';
  await writeFile(path,before);
  build();
  assert.equal(await readFile(path,'utf8'),before);
  await writeFile(join(root,'skills/source-analysis/extra.txt'),'changed input\n');
  build();
  assert.equal(JSON.parse(await readFile(path,'utf8')).upstreamMergeBase,null);
});
