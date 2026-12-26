---
name: provenance-methodology
description: Cross-cutting provenance discipline. Citation format, confidence levels, source hierarchy, session capture. Loaded by every analysis agent.
---

## Authoritative Pi/OMP adaptation

This adaptation overrides conflicting host mechanics in ALL retained prose, quoted examples,
code blocks and worker prompts below. The complete upstream methodology follows; its gates,
user decisions, exhaustive reading, evidence requirements and remediation limits still apply.
Pi and OMP are primary. Hermes and Codex are secondary hosts: use their equivalent native
file/shell/approval capabilities, not invented Claude tools or CLI commands. If a capability
is unavailable, stop the dependent phase and report the blocker; do not silently skip a gate.

### Package paths and invocation

Resolve the **absolute installed package root** from the actual loaded file location:
resolve `dirname(this file)/../../..`. Set GREENFIELD_ROOT to that absolute path;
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

```json
{"tasks":[{"role":"analyzer","task":"Read the analyzer definition and role skill at their resolved absolute package paths; follow them. Role: discovery-agent. Inputs: absolute target path. Write inventory.md in the absolute workspace. DOD: all available source types accounted for."}],"timeoutSeconds":600}
```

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


# Provenance Methodology

Every behavioral claim you write MUST have a citation. No exceptions.

## The Citation Rule

A "behavioral claim" is any assertion about what the target system does, how it responds, what data it accepts or produces, what errors it raises, what limits it enforces, or how it transitions between states.

**Cite as you go.** Do NOT batch citations at the end of your analysis. Every time you write a behavioral claim, the very next thing you write is the citation.

## Citation Format

Inline HTML comment, immediately after the claim:

```markdown
- Sessions expire after 30 minutes of inactivity
  <!-- cite: source=official-docs, ref=https://docs.example.com/sessions#timeout, confidence=confirmed, agent=doc-researcher, corroborated_by=runtime-observation -->
```

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `source` | enum | The type of source (see Source Types below) |
| `ref` | string | Specific location: URL, `workspace/` file path with optional `:line`, or session timestamp |
| `confidence` | enum | `confirmed`, `inferred`, or `assumed` (see Confidence Levels below) |
| `agent` | string | Your agent name |

### Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| `corroborated_by` | comma-separated list | Other source types that independently confirm this claim |
| `session` | string | Agent ID for session log in `workspace/provenance/sessions/` |

### Placement Rules

- The `<!-- cite: -->` comment MUST appear on the line immediately following the claim it supports, or on the same line after the claim text.
- If a single claim is supported by multiple independent sources, use a single citation with `corroborated_by` listing the additional sources.
- If a paragraph contains multiple claims, each claim gets its own citation. Break compound sentences into separate cited items.
- Block-level claims (tables, code blocks, decision trees) place the citation comment immediately after the closing block.

## Source Types (Strongest to Weakest)

| Rank | Source Type | When to Use | Origin |
|------|-----------|-------------|-------|
| 1 | `official-docs` | Published documentation, README, man pages, API references, changelogs | PUBLIC |
| 2 | `public-api` | Observed behavior of public API endpoints, CLI commands | PUBLIC |
| 3 | `sdk-analysis` | Published SDK, client library, or plugin source code | PUBLIC |
| 4 | `community-knowledge` | Stack Overflow, blog posts, conference talks, third-party tutorials | PUBLIC |
| 5 | `runtime-observation` | Behavior observed by running the product in a container | RAW |
| 6 | `source-code` | Proprietary source code, bundles, minified JS | RAW |
| 7 | `binary-analysis` | Disassembly, decompilation, binary instrumentation | RAW |
| 8 | `inferred` | Reasoning, convention, analogy. No direct observation. | N/A |

### Agent Source Type Guide

| Agent | Primary Source Type |
|-------|-------------------|
| `doc-researcher` | `official-docs` or `community-knowledge` |
| `sdk-analyzer`, `integration-test-miner` | `sdk-analysis` |
| `bundle-splitter`, `chunk-analyzer`, `function-analyzer`, `targeted-extractor` | `source-code` |
| `cli-explorer`, `web-ui-explorer`, `behavior-observer`, `ux-documenter` | `runtime-observation` |
| `binary-surveyor`, `binary-deep-analyzer` | `binary-analysis` |
| Layer 2 synthesis agents | Cite upstream agent output files |
| Layer 3 documentation agents | Cite all supporting evidence from any source |

## Confidence Levels

### `confirmed`

Two or more independent sources agree, OR a single runtime observation with reproducible steps.

**Use when:**
- Official docs state X AND source code confirms X
- Runtime observation shows X AND SDK client handles X
- Two independent community sources describe X consistently
- A single reproducible runtime observation (documented input, steps, output)

### `inferred`

One authoritative source, no contradictions.

**Use when:**
- Official docs state X but no second source confirms it
- Source code clearly implements X but no docs mention it
- A single well-regarded community source describes X, consistent with known behaviors

### `assumed`

Convention, pattern matching, or reasoning. No direct source.

**Use when:**
- Following a common convention (e.g., "REST API probably returns JSON") but no source confirms
- A pattern in one module is assumed to apply in another
- Evidence is partial and the claim is the most plausible interpretation
- Filling a spec gap where behavior must exist for the system to function

## How to Determine Confidence

```dot
digraph confidence_determination {
    rankdir=TB;

    "Determine confidence level" [shape=doublecircle];
    "How many independent sources?" [shape=diamond];
    "Is the source authoritative?" [shape=diamond];
    "Any contradicting evidence?" [shape=diamond];
    "Use confirmed" [shape=box];
    "Use inferred" [shape=box];
    "Use assumed" [shape=box];
    "STOP: Record the contradiction" [shape=octagon, style=filled, fillcolor=red, fontcolor=white];

    "Determine confidence level" -> "How many independent sources?";
    "How many independent sources?" -> "Any contradicting evidence?" [label="2 or more"];
    "How many independent sources?" -> "Is the source authoritative?" [label="1"];
    "How many independent sources?" -> "Use assumed" [label="0"];
    "Is the source authoritative?" -> "Use inferred" [label="yes"];
    "Is the source authoritative?" -> "Use assumed" [label="no"];
    "Any contradicting evidence?" -> "STOP: Record the contradiction" [label="yes"];
    "Any contradicting evidence?" -> "Use confirmed" [label="no"];
}
```

**Authoritative sources:** official docs, source code, runtime observation, specific community content. **Not authoritative:** your own reasoning (always `assumed` unless corroborated).

## Confidence Escalation

Confidence can be upgraded but never downgraded without new contradicting evidence.

| From | To | Trigger |
|------|----|---------|
| `assumed` | `inferred` | A single authoritative source confirms the claim |
| `assumed` | `confirmed` | Two independent sources found, OR reproducible runtime observation |
| `inferred` | `confirmed` | A second independent source found, OR reproducible runtime observation |

When escalating, update the `<!-- cite: -->` comment with the new confidence level and add the confirming source to `corroborated_by`.

## Handling Contradictions

```dot
digraph contradiction_handling {
    rankdir=TB;

    "New source contradicts existing claim" [shape=ellipse];
    "Record both claims with citations" [shape=box];
    "Does runtime observation contradict docs?" [shape=diamond];
    "Does source code contradict docs?" [shape=diamond];
    "Higher-ranked source wins" [shape=box];
    "Runtime observation wins (docs may be stale)" [shape=box];
    "Source code wins for implementation details" [shape=box];
    "Preserve all conflicts in citations for audit" [shape=box];

    "New source contradicts existing claim" -> "Record both claims with citations";
    "Record both claims with citations" -> "Does runtime observation contradict docs?";
    "Does runtime observation contradict docs?" -> "Runtime observation wins (docs may be stale)" [label="yes"];
    "Does runtime observation contradict docs?" -> "Does source code contradict docs?" [label="no"];
    "Does source code contradict docs?" -> "Source code wins for implementation details" [label="yes"];
    "Does source code contradict docs?" -> "Higher-ranked source wins" [label="no"];
    "Higher-ranked source wins" -> "Preserve all conflicts in citations for audit";
    "Runtime observation wins (docs may be stale)" -> "Preserve all conflicts in citations for audit";
    "Source code wins for implementation details" -> "Preserve all conflicts in citations for audit";
}
```

## Common Mistakes

**Citing everything as "confirmed" because you feel confident.**
`confirmed` requires 2+ independent sources. Your confidence in your own analysis is not a second source. One source = `inferred`. Period.

**Using `source=inferred` for everything you cannot directly cite.**
`source=inferred` means the claim was derived by reasoning. If you read it in docs, `source=official-docs`. If you saw it in code, `source=source-code`. Source type = where the evidence came from. Confidence = how sure you are.

**Omitting the `ref` field or using vague references.**
"ref=docs" is useless. "ref=source code" is useless. Use specific references:
- `ref=https://docs.example.com/auth#tokens` (specific URL)
- `ref=workspace/raw/source/analysis/chunk-023.md:45` (file:line)
- `ref=provenance/sessions/cli-explorer-abc123.jsonl:2026-03-01T10:30:00Z` (session:timestamp)

**Not recording assumed claims.**
Unrecorded assumptions look like confirmed facts to downstream agents and the implementer. Always cite assumed claims with `confidence=assumed`. List them in an Assumptions section. This is honesty, not weakness.

**Batching citations at the end.**
You forget sources. You guess at confidence. Citations become decoration instead of evidence. Cite as you go.

## Session Capture

After each subagent completes, the orchestrator:

1. Copies the session JSONL to `workspace/provenance/sessions/{agent-name}-{agent-id}.jsonl`
2. Records the agent run in `workspace.json`
3. Appends to the audit log at `workspace/provenance/audit-log.md`
4. Creates a git commit containing all output files, session log, and updated metadata

The session log contains every tool call, search result, and file reading that the agent performed. It is the deepest layer of provenance evidence.
