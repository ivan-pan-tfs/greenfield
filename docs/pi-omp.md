# Pi / Oh My Pi usage

## Load the root package

After the reproduction commands in PORTING.md, launch from the project being analyzed with explicit absolute paths (substitute this checkout's absolute path for `/absolute/greenfield`):

```sh
pi --skill /absolute/greenfield/plugin/skills \
  -e /absolute/greenfield/extensions/workflows.ts \
  -e /absolute/greenfield/plugin/.pi/extensions/greenfield.ts

omp --skill /absolute/greenfield/plugin/skills \
  -e /absolute/greenfield/extensions/workflows.ts \
  -e /absolute/greenfield/plugin/.pi/extensions/greenfield.ts
```

These commands preserve the target cwd and do not install anything globally. The root package's pi.extensions lists both entries and pi.skills points to plugin/skills for package-aware installation. Do not install plugin/ alone as the primary package: its generated entry supplies discovery/bootstrap, not worker dispatch. Everyharness 1.1.1 also emits a generic OpenCode `main` field in plugin/package.json even when that adapter is excluded; there is no OpenCode output or supported OpenCode entry. Use the root manifest for Pi/OMP.

Only two slash commands are registered: `/greenfield-analyze <target>` and `/greenfield-sanitize <workspace>`. Both direct the parent to the corresponding full local skill and pass user arguments literally. The generated bootstrap sets capability mappings and assurance boundaries; upstream phases/gates are preserved in portable copies. Support skills are directly discoverable as skills, not additional workflow slash commands.

## Worker interface

`greenfield_worker` accepts:

```json
{
  "tasks": [{"role": "analyzer", "task": "Complete role instructions, approved absolute inputs, workspace, outputs, gates and definition of done."}],
  "timeoutSeconds": 900
}
```

Each task requires role and task. Optional model/resume may be omitted or null. Model/provider normally inherit the parent; explicit model selection requires user/host authorization. Supply only exact returned opaque `gf_...` continuation handles, for the same workspace, host, policy and role/access boundary. Do not invent handles. Continuation is not portable between Pi and OMP. The returned results contain role, status, final assistant text, error, resume (when a session exists), receipt, stdout, stderr and exitCode. Full logs and private task files remain in `.greenfield/runs/` under the parent cwd. Never mistake a success receipt for the workflow's independent acceptance gates.

The runtime accepts 1–32 tasks per call, with at most four executing across overlapping calls; timeoutSeconds defaults to 900 (range 0.05–86400). Task text uses a private `@task-file` argument after `--`, not shell evaluation or large argv. Returned text is bounded; reasoning blocks are excluded from returned completions, but raw host logs may contain sensitive content. Log write failures terminate the child and fail the receipt; timeouts/cancellation terminate process groups on Unix. Full local logs, task text and sessions must be protected and excluded from target source commits. Do not publish them casually.

## Default-deny authorization

Workers refuse to run unless `GREENFIELD_WORKER_POLICY` names an absolute, normalized, nonsymlinked JSON policy file explicitly authorized by the operator. The shipped examples/worker-policy.json is deliberately **disabled**. Do not have the agent flip its acknowledgement or construct a production policy to unblock itself. Read docs/worker-policy.md before operator setup.

The parent must expose its active tools. Policy-authorized builtin tools are intersected with those active tools; an empty intersection blocks dispatch. Only configured trusted gate-extension files load; both runtime entries and the worker module itself are forbidden as gate extensions. Ambient extensions, skills and context discovery are disabled; only the portable package skills and trusted gates are explicitly loaded. Changed policies cannot resume prior workers. No permission-bypass/auto-approval flag is added. None of this implies the parent's UI approvals or permission extensions were inherited: the operator must reproduce required gates and verify them in headless workers.

`GREENFIELD_CLI` optionally selects `pi`, `omp`, or an absolute executable whose basename is pi/omp. Automatic detection supports compiled hosts and known npm Pi/OMP launch layouts. It does not accept a shell command or arbitrary interpreter. No provider, model, global host configuration or production policy is installed by the package.

## Isolation and secondary hosts

The runtime is **not a filesystem sandbox**. A read allowlist in a task prompt, fresh process, cwd, container used only to observe a target, or continuation handle does not establish strict isolation. Before sanitization/review, follow the generated authoritative isolation prerequisites: actual denied-read probes, source/raw/parent-session exclusion, approved mounts, constrained network, separate contexts and evidence. Otherwise stop before strict sanitization; raw-only analysis may stop at Gate 2. Fidelity validators are contaminated and must not be reused as output-only reviewers/implementers.

Hermes/Codex packaging provides discovery and bootstrap only. Their hosts must supply actual equivalent dispatch, continuation and tool capabilities, or stop dependent stages. The Pi/OMP runtime cannot be assumed to execute in these hosts, and package metadata alone does not prove parity.
