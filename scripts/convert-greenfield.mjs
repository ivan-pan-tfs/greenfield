import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const GREENFIELD_SOURCE = Object.freeze({
  name: 'Greenfield',
  repository: 'https://github.com/prime-radiant-inc/greenfield',
  license: 'Apache-2.0',
});
const repository = fileURLToPath(new URL('../', import.meta.url));

function adaptation(rootRelative = '../../..') {
  return `## Authoritative Pi/OMP adaptation

This adaptation overrides conflicting host mechanics in ALL retained prose, quoted examples,
code blocks and worker prompts below. The complete upstream methodology follows; its gates,
user decisions, exhaustive reading, evidence requirements and remediation limits still apply.
Pi and OMP are primary. Hermes and Codex are secondary hosts: use their equivalent native
file/shell/approval capabilities, not invented Claude tools or CLI commands. If a capability
is unavailable, stop the dependent phase and report the blocker; do not silently skip a gate.

### Package paths and invocation

Resolve the **absolute installed package root** from the actual loaded file location:
resolve \`dirname(this file)/${rootRelative}\`. Set GREENFIELD_ROOT to that absolute path;
never assume the worker cwd is the package root and never bake in the build machine path.
Read local skills at $GREENFIELD_ROOT/plugin/skills/<name>/SKILL.md before applying them.
Read worker definitions at $GREENFIELD_ROOT/plugin/references/greenfield/agents/<role>.md.
Resolve relative scripts/assets from the directory of their owning skill, not the target cwd.
Namespaced greenfield:<skill> references mean those local skill files, not a host Skill tool.
The analyzer and sanitizer role definitions are reference prompts, not auto-registered agents.
/analyze and /sanitize in retained examples mean invoke the greenfield-analyze and
greenfield-sanitize local entry skills. $ARGUMENTS means the arguments supplied by the user;
parse flags separately and resolve target/workspace absolute paths before any shell command.
Quote actual paths. workspace/ and workspace/... are schematic: resolve them against the
chosen workspace root once; do not accidentally nest a second workspace directory after cd.

### Tool and capability translation

- Read → read; read all pages/ranges until each required file is exhausted.
- Write → write; create real output artifacts, not just responses.
- Edit → edit for targeted changes.
- Bash → bash with explicit working paths and the operator-approved worker authorization policy.
- Before dispatch, require GREENFIELD_WORKER_POLICY configured by the operator as documented
  in docs/worker-policy.md at the installed package root. Parent permission extensions and UI
  approvals are NOT automatically inherited. Missing/unacknowledged policy is BLOCKED; do not
  create, acknowledge or weaken a policy just to unblock execution.
- Agent / Task → greenfield_worker, using the tasks schema below.
- Skill → read the local SKILL.md and follow it; no magic skill-loader API is assumed.
- AskUserQuestion → host approval or explicit user question; wait for the answer.
- TodoWrite → workspace task files and workspace.json, with actual persisted state.
- Glob / Grep → host find/grep when available, otherwise bash enumeration/search; indexing
  never substitutes for exhaustive read. LSP and web/browser tools are optional host
  capabilities: discover real tools, use them within the inventory's approved scope, and
  report unavailability. A prohibition on WebSearch/WebFetch means no web access by any tool.

### Worker dispatch and continuation

For each dispatch read analyzer.md or sanitizer.md, then the role's named local skills.
Include their actual instructions in task, with role, input allowlist, absolute workspace,
output paths, definition of done and gates. Do not merely pass a registered agent type.
The greenfield_worker tool accepts:

\`\`\`json
{"tasks":[{"role":"analyzer","task":"Read the analyzer definition and role skill at their resolved absolute package paths; follow them. Role: discovery-agent. Inputs: absolute target path. Write inventory.md in the absolute workspace. DOD: all available source types accounted for."}],"timeoutSeconds":600}
\`\`\`

Use role sanitizer for sanitizer tasks; specific job names (e.g. discovery-agent) belong in
task. Optional per-task model overrides require user/host policy; omit model by default:
**model inherits the parent**, including function-analyzer. Never require a provider/model.
Independent work may use tasks arrays, at most four tasks per batch; await and verify each
batch before dependents. Worker cwd **inherits the parent working directory**; a shell cd
in a previous tool call is not a reliable way to change it. Pass absolute input/output paths.
Results include a session handle for continuation: persist the exact returned handle and
supply it as that task's optional resume field only for the SAME role and access boundary.
Never resume an analysis-contaminated session into an output-only reviewer/implementer.
Timeouts/failures are not passes. Check real output files and every required gate.

### Strict isolation prerequisite — before any sanitization or separated review

Strict sanitization MUST block unless the host supplies actual filesystem isolation.
Fresh context alone is not a clean room. A new process, role prompt, cwd, session handle,
read allowlist written in prose, or the target-observation container does NOT establish it.
greenfield_worker does not supply isolation: it inherits parent cwd and host file access.
Do not dispatch a strict sanitizer/reviewer through the ordinary shared-filesystem runtime.
The default sanitization path is strict; do not silently downgrade or claim legal clean-room
certification. Raw-only analysis may finish at Gate 2 when isolation is unavailable.

Before Layer 5 or standalone sanitize, obtain host/user-provided sandbox configuration and
verify the actual worker runs inside it (separate container/VM or equivalent OS-enforced
mount/access policy). The sanitizer may read only approved raw specs, approved public
artifacts, and required trusted methodology files, and write only its assigned output area.
Target source, raw/source, binaries, source git history, parent transcripts, host home,
credentials and other sessions must be inaccessible, including through symlinks, alternate
mounts, shell subprocesses and network retrieval. Disable network unless explicitly required
and safely constrained to approved public inputs. Verify denied read probes inside the
actual sandbox without exposing forbidden content; record host policy, mount/access scope,
probe results and sandbox identity outside output/ as isolation evidence before dispatch.
No isolation evidence means BLOCKED; stop without writing or tagging sanitized success.

Use a new untainted worker/context at each access-boundary change, with no contaminated
resume handle or inherited analysis transcript. For separated review, output-only reviewers must not read raw
specs or source: mount only approved output and trusted review methodology read-only, plus
an isolated report sink. Route detailed findings to raw/audit via an external controlled
write-back step after review, never by granting reviewers access to raw/ siblings. The
implementer receives only reviewed output/ in its own isolated environment. Sanitizers need
raw specs, but never source files. In contrast, fidelity validators are contaminated because
they intentionally compare approved raw specs with output; keep their contexts/reports on
the analysis side and never resume them as output-only reviewers or implementers. Fidelity
remediation requires a new isolated sanitizer and a rerun of output-only review on changes.

The standalone sanitize command retains its full six phases below, then MUST also run
Layer 6 semantic + deep-read review and Layer 7 fidelity gates from greenfield-analyze before
final handoff, using these same boundaries. Preserve confidence metadata only when it does
not leak internal names/paths; behavioral-domain IDs replace source module IDs in output.
Audit public pass-through artifacts for embedded raw paths or source-derived material;
public location is not itself evidence of cleanliness. Any conflict in retained examples
is resolved in favor of these access limits, explicit PASS gates and no contamination.

### Runtime provenance, approvals and fail-closed gates

Runtime receipts are under .greenfield/runs relative to the parent worker cwd. Record
the resolved receipt paths, session handle, role, timestamps, status, output file inventory
and gate verdicts in workspace.json agent_runs and provenance/audit-log.md after each run.
Archive actual receipts into provenance/sessions when available. Receipts are not promised
full transcripts: record missing logs explicitly, never invent one or probe host-private logs.
Source citations remain the primary evidence trail. Preserve the upstream commit/tag
protocol only inside the authorized analysis workspace and subject to host/user approvals;
never commit or change settings in the installed package or the target source repository.
Missing/empty reports, incomplete file inventories, any FAIL, and timeouts block advancement,
even where a retained shell illustration merely prints BLOCKED without exiting. Read exact
reports and require explicit PASS for every expected batch/file. Maximum three remediation
rounds where specified; on exhaustion stop with failure, do not tag success. Only run local
containers, networks, destructive actions or commands inside the user's authorized scope.

---

`;
}

const receipts = `Persist the exact greenfield_worker result session handle and receipt paths under
.greenfield/runs in workspace.json agent_runs (role, task, started_at, completed_at,
status, output_files). Use absolute paths based on the parent worker cwd, not encoded host
session directories. Copy available receipt files into the chosen workspace's
provenance/sessions/ and append provenance/audit-log.md. Log unavailable receipts explicitly;
never fabricate transcripts. Verify actual outputs and commit authorized workspace changes.
`;

function adaptBody(text) {
  return text
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}|\$CLAUDE_PLUGIN_ROOT/g, '$GREENFIELD_ROOT/plugin')
    .replace(/### Dispatch pattern\n[\s\S]*?(?=### Session capture)/,
      `### Dispatch pattern\n\nUse greenfield_worker with tasks entries containing role and task, as specified in the\nauthoritative adaptation above. Read the analyzer/sanitizer reference definition and named\nrole skills. Omit model unless explicitly selected; function-analyzer inherits the parent.\nCommit verified output in the authorized workspace after each batch. Dispatch at most four\nindependent tasks per batch and await all results before dependent work.\n\n`)
    .replace(/### Session capture\n[\s\S]*?(?=\n---\n)/, `### Session capture\n\n${receipts}`)
    .replace(/## Session JSONL Capture Protocol\n[\s\S]*?(?=\n---\n)/,
      `## Session JSONL Capture Protocol\n\n${receipts}`)
    .replace(/\(Haiku\)/g, '(parent model)')
    .replace(/with `model: "haiku"`/g, 'with the parent model (omit model)')
    .replace(/\bRead tool\b/g, 'read tool')
    .replace(/\bWrite tool\b/g, 'write tool')
    .replace(/with `subagent_type: "greenfield:analyzer"`/g, 'with role analyzer and a role-specific task')
    .replace(/\bAgent tool\b/g, 'greenfield_worker tool')
    .replace(/\bAgent tool calls\b/g, 'greenfield_worker tasks')
    .replace(/\bAskUserQuestion\b/g, 'host approval or explicit user question');
}

function document(text, name, rootRelative) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`Missing upstream frontmatter: ${name}`);
  // Host-specific tool/agent registration metadata is not a portable capability grant.
  const description = match[1].match(/^description: (.+)$/m)?.[1];
  if (!description) throw new Error(`Missing upstream description: ${name}`);
  const requiredSkills = match[1].match(/^skills: (.+)$/m)?.[1].split(/,\s*/)
    .map(skill => skill.replace(/^greenfield:/, '')) || [];
  const references = requiredSkills.length
    ? `### Required local methodology files\n\n${requiredSkills.map(skill =>
      `- Read $GREENFIELD_ROOT/plugin/skills/${skill}/SKILL.md.`).join('\n')}\n\n`
    : '';
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n${adaptation(rootRelative)}${references}${adaptBody(match[2])}`;
}

/** Generate portable content from canonical root inputs; never mutate the source. */
export async function convertGreenfield(root, { sourceRoot = repository, recorded } = {}) {
  const provenance = await sourceProvenance(sourceRoot, recorded);
  const skills = (await readdir(join(sourceRoot, 'skills'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  for (const name of [...skills, 'greenfield-analyze', 'greenfield-sanitize']) {
    const source = !skills.includes(name)
      ? join(sourceRoot, 'commands', `${name.slice(11)}.md`)
      : join(sourceRoot, 'skills', name, 'SKILL.md');
    const text = document(await readFile(source, 'utf8'), name);
    const destination = join(root, 'plugin/skills', name);
    await mkdir(destination, { recursive: true });
    if (skills.includes(name)) {
      // Retain full directory shape so scripts/assets keep skill-relative paths.
      await cp(join(sourceRoot, 'skills', name), destination, { recursive: true });
    }
    await writeFile(join(destination, 'SKILL.md'), text);
  }
  const references = join(root, 'plugin/references/greenfield');
  await mkdir(join(references, 'agents'), { recursive: true });
  for (const filename of (await readdir(join(sourceRoot, 'agents'))).filter(name => name.endsWith('.md'))) {
    const text = await readFile(join(sourceRoot, 'agents', filename), 'utf8');
    await writeFile(join(references, 'agents', filename), document(text, filename.slice(0, -3), '../../../..'));
  }
  await cp(join(sourceRoot, 'LICENSE'), join(references, 'LICENSE'));
  await writeFile(join(references, 'source.json'), `${JSON.stringify(provenance, null, 2)}\n`);
  return { ...provenance, skills: [...skills, 'greenfield-analyze', 'greenfield-sanitize'] };
}
/** Hash only canonical inputs, including relative names; works without a Git checkout. */
export async function sourceProvenance(sourceRoot, recorded) {
  const hash = createHash('sha256');
  async function add(relative) {
    const path = join(sourceRoot, relative);
    const entries = await readdir(path, { withFileTypes: true });
    for (const entry of entries.sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const name = relative + '/' + entry.name;
      if (entry.isDirectory()) await add(name);
      else if (entry.isFile()) {
        const bytes = await readFile(join(sourceRoot, name));
        hash.update(JSON.stringify([name, bytes.length]) + '\n').update(bytes);
      } else throw new Error(`Canonical source must contain only regular files: ${name}`);
    }
  }
  for (const name of ['skills','commands','agents']) await add(name);
  const license = await readFile(join(sourceRoot,'LICENSE'));
  hash.update(JSON.stringify(['LICENSE',license.length]) + '\n').update(license);
  const sourceTreeHash = hash.digest('hex');
  // Without upstream/main, the recorded base still holds while the inputs are byte-identical.
  let upstreamMergeBase = recorded?.sourceTreeHash === sourceTreeHash ? recorded.upstreamMergeBase ?? null : null;
  try {
    upstreamMergeBase = execFileSync('git',['merge-base','HEAD','upstream/main'],
      {cwd:sourceRoot,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  } catch { /* Archive/shallow clone: canonical hash remains authoritative. */ }
  return {...GREENFIELD_SOURCE, upstreamMergeBase, sourceTreeHash};
}