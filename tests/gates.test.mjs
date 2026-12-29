import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../', import.meta.url));
const MAP = 'raw/synthesis/module-map.md';
const layer2 = { 'raw/synthesis/features/a.md': 'x', 'raw/synthesis/architecture/a.md': 'x' };
const layer3 = { 'raw/specs/modules/a.md': 'x', 'raw/specs/journeys/a.md': 'x', 'raw/specs/contracts/a.md': 'x' };
const layer4 = { 'raw/specs/tests/a.md': 'x', 'raw/specs/validation/a.md': 'x' };
const pair = 'Input: 1\nExpected: 2\n';

// Run the shipped gate snippet itself, so the documentation cannot drift from the test.
async function gate(t, file, marker, files) {
  const text = await readFile(join(repository, file), 'utf8');
  const blocks = [...text.matchAll(/^```bash\n([\s\S]*?)^```$/gm)].map(m => m[1]).filter(b => b.includes(marker));
  assert.equal(blocks.length, 1, `${file}: one gate containing ${marker}`);
  const root = await mkdtemp(join(process.env.TMPDIR || tmpdir(), 'greenfield-gate-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, 'workspace', name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  const run = spawnSync('bash', ['-c', blocks[0]], { cwd: root, encoding: 'utf8' });
  assert.equal(run.error, undefined);
  assert.doesNotMatch(run.stderr, /integer/, 'count must be a single integer');
  return run;
}

for (const file of ['commands/analyze.md', 'plugin/skills/greenfield-analyze/SKILL.md']) {
  const cases = [
    ['Layer 2 rejects a map with no modules', 'LAYER 2 GATE PASSED', { ...layer2, [MAP]: 'none\n' }, 1],
    ['Layer 2 accepts a map with modules', 'LAYER 2 GATE PASSED', { ...layer2, [MAP]: '### A\n' }, 0],
    ['Layer 3 rejects a missing map', 'LAYER 3 GATE PASSED', layer3, 1],
    ['Layer 3 rejects a map with no modules', 'LAYER 3 GATE PASSED', { ...layer3, [MAP]: 'none\n' }, 1],
    ['Layer 3 rejects missing specs', 'LAYER 3 GATE PASSED', { ...layer3, [MAP]: '### A\n### B\n' }, 1],
    ['Layer 3 accepts complete specs', 'LAYER 3 GATE PASSED', { ...layer3, [MAP]: '### A\n' }, 0],
    ['Layer 4 rejects one vector file with no pairs', 'LAYER 4 GATE PASSED', { ...layer4, 'raw/specs/test-vectors/a.md': 'x\n' }, 1],
    ['Layer 4 rejects several vector files with no pairs', 'LAYER 4 GATE PASSED', { ...layer4, 'raw/specs/test-vectors/a.md': 'x\n', 'raw/specs/test-vectors/b.md': 'y\n' }, 1],
    ['Layer 4 accepts several vector files with pairs', 'LAYER 4 GATE PASSED', { ...layer4, 'raw/specs/test-vectors/a.md': pair, 'raw/specs/test-vectors/b.md': pair }, 0],
  ];
  for (const [name, marker, files, status] of cases) {
    test(`${file}: ${name}`, async t => {
      const run = await gate(t, file, marker, files);
      assert.equal(run.status, status, run.stdout + run.stderr);
      assert.equal(run.stdout.includes(marker), status === 0);
    });
  }
  const report = 'raw/audit/fidelity-batch-1.md';
  for (const [name, files, blocked] of [
    ['blocks when no report exists', {}, true],
    ['blocks an empty report', { [report]: '' }, true],
    ['blocks a P0 finding', { [report]: 'P0-CRITICAL: lost\n' }, true],
    ['accepts a clean report', { [report]: 'all MATCH\n' }, false],
  ]) {
    test(`${file}: Layer 7 ${name}`, async t => {
      const run = await gate(t, file, 'P0 fidelity issues', files);
      assert.equal(run.stdout.includes('BLOCKED'), blocked, run.stdout + run.stderr);
    });
  }

  const judge = 'raw/audit/contamination-judge-batch-1.md';
  for (const [name, content, status] of [
    ['accepts PASS text that mentions FAIL', 'FILE: a.md\nVERDICT: PASS\n0 FAIL findings\n', 0],
    ['accepts bold verdicts with a note', '- **VERDICT:** PASS (0 FAIL)\n**Verdict**: PASS\n', 0],
    ['rejects one failing file among passes', 'VERDICT: PASS\nVERDICT: FAIL\n', 1],
    ['rejects a report without a verdict', 'looks fine\n', 1],
    ['rejects an unfilled template', 'VERDICT: PASS | FAIL\n', 1],
    ['rejects a qualified pass', 'VERDICT: PASS WITH ISSUES\n', 1],
    ['rejects missing reports', null, 1],
  ]) {
    test(`${file}: Layer 5 ${name}`, async t => {
      const run = await gate(t, file, 'LAYER 5 PASSED', content === null ? {} : { [judge]: content });
      assert.equal(run.status, status, run.stdout + run.stderr);
    });
  }
  const clean = {
    'output/audit/structural-summary.md': 'SL-1: PASS\nOverall: PASS\n0 FAIL findings\n',
    'output/audit/content-summary.md': '- Overall: PASS\n',
    'output/audit/completeness-summary.md': '**Overall:** PASS\n',
    'raw/audit/deep-read-batch-1.md': 'VERDICT: PASS\n',
  };
  const { 'raw/audit/deep-read-batch-1.md': _, ...noDeepRead } = clean;
  for (const [name, files, blocked] of [
    ['accepts passing reports that mention FAIL', clean, false],
    ['blocks a failing summary', { ...clean, 'output/audit/content-summary.md': 'Overall: FAIL\n' }, true],
    ['blocks a summary without an overall verdict', { ...clean, 'output/audit/content-summary.md': 'CC-1: PASS\n' }, true],
    ['blocks a failing deep read', { ...clean, 'raw/audit/deep-read-batch-2.md': 'VERDICT: FAIL\n' }, true],
    ['blocks missing deep reads', noDeepRead, true],
  ]) {
    test(`${file}: Layer 6 ${name}`, async t => {
      const run = await gate(t, file, 'Missing audit report', files);
      assert.equal(run.stdout.includes('BLOCKED'), blocked, run.stdout + run.stderr);
    });
  }
}
