---
name: validation-methodology
description: Cross-cutting validation discipline. Acceptance criteria format, definition of done checklists, quality gate criteria, verification methods. Loaded by every analysis agent.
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


# Validation Methodology

Specifications are claims. Claims require proof. This skill defines how the pipeline transforms claims into proof.

## Acceptance Criteria Format

Every module spec receives formal acceptance criteria during Layer 4. Criteria use Given/When/Then format:

```markdown
### AC-CONFIG-001: Config File Load
**Given** a valid config file exists at the documented path
**When** the application starts
**Then**
- The application reads every declared key from the file
- Unknown keys are logged as warnings, not errors
- Missing optional keys fall back to documented defaults

**Source:** official-docs, source-code, runtime-observation
**Confidence:** confirmed
**Priority:** P0
**Verification:** Automated test
```

### ID Format: `AC-{DOMAIN}-{NNN}`

- `{DOMAIN}`: Short uppercase token for the behavioral domain (matches the spec's domain tokens — e.g., `CLI`, `CONFIG`, `API`, `AUDIO`, `PARSER`)
- `{NNN}`: Zero-padded three-digit sequence (001, 002, ...)
- IDs are immutable — retired, never reused

### Field Rules

**Given/When/Then:**
- Use observable terms, not implementation details
- "Given a valid config file exists" not "Given the ConfigLoader is initialized"
- Each Then outcome must be verifiable without implementation internals
- Describe observable state, not UI mechanisms — "system rejects malformed input" not "error banner is visible." Criteria must be testable across any frontend platform.

**Priority:**
- P0: Must pass. Blocks pipeline. Implementation cannot ship without satisfying.
- P1: Should pass. Reported as warnings. Divergence requires documented rationale.
- P2: Nice to pass. Advisory.

**Verification:** One of the 5 methods below.

### Output Location

```
workspace/raw/specs/validation/acceptance-criteria/
    _index.md                   # Summary with counts and links
    config-loading.md           # AC-CONFIG-001 through AC-CONFIG-NNN
    cli-flags.md                # AC-CLI-001 through ...
    ...
```

## Verification Methods

Every acceptance criterion specifies how the implementer will verify it:

| Method | ID | When to Use |
|--------|-----|------------|
| **Automated Test** | `automated-test` | Precondition, action, and outcome are all programmable |
| **Manual Inspection** | `manual-inspection` | Outcome requires human judgment (UX quality, clarity) |
| **Runtime Observation** | `runtime-observation` | Behavior involves timing, async events, sustained observation |
| **Protocol Capture** | `protocol-capture` | Wire format, headers, API protocol compliance |
| **Code Review** | `code-review` | Architectural or quality criteria not directly testable at runtime |

## Quality Gate Criteria

```dot
digraph gate_evaluation {
    rankdir=TB;

    "Agent produces output" [shape=ellipse];
    "Check DOD checklist for agent layer" [shape=box];
    "All DOD items pass?" [shape=diamond];
    "Proceed to gate evaluation" [shape=box];
    "Flag incomplete output for review" [shape=box];
    "Check gate criteria" [shape=box];
    "All gate criteria pass?" [shape=diamond];
    "Tag and proceed to next layer" [shape=box];
    "Remediate findings" [shape=box];
    "Attempts exhausted?" [shape=diamond];
    "STOP: Pipeline blocked" [shape=octagon, style=filled, fillcolor=red, fontcolor=white];

    "Agent produces output" -> "Check DOD checklist for agent layer";
    "Check DOD checklist for agent layer" -> "All DOD items pass?";
    "All DOD items pass?" -> "Proceed to gate evaluation" [label="yes"];
    "All DOD items pass?" -> "Flag incomplete output for review" [label="no"];
    "Flag incomplete output for review" -> "Proceed to gate evaluation";
    "Proceed to gate evaluation" -> "Check gate criteria";
    "Check gate criteria" -> "All gate criteria pass?";
    "All gate criteria pass?" -> "Tag and proceed to next layer" [label="yes"];
    "All gate criteria pass?" -> "Remediate findings" [label="no"];
    "Remediate findings" -> "Attempts exhausted?";
    "Attempts exhausted?" -> "STOP: Pipeline blocked" [label="yes"];
    "Attempts exhausted?" -> "Check gate criteria" [label="no"];
}
```

### Gate 1 (spec-verifier, after Layer 3)

This is the complete list. The report gives PASS or FAIL with evidence for each one; any FAIL fails the gate.

- [ ] **G1-1 Contradictions:** Zero contradictions between specs
- [ ] **G1-2 Constants:** Crypto claims, constants and field names verified against source (not assumed)
- [ ] **G1-3 Gaps:** No gap that would block reimplementing from the specs alone (e.g., an undocumented schema). Test vectors are not expected yet; Layer 4 writes them
- [ ] **G1-4 Citations:** Every behavioral claim has a provenance citation. Report coverage per module
- [ ] **G1-5 Confidence:** Assumed claims are a small minority in every module — most claims have direct evidence. A module dominated by assumptions needs more intelligence gathering before proceeding
- [ ] **G1-6 Coverage:** All modules in the module map have specs

### Gate 2 (spec-reviewer, after Layer 4)

- [ ] Zero implementation leakage in specs
- [ ] Zero P0 completeness gaps
- [ ] All ACs have IDs and are linked to specs
- [ ] P0 ACs have test vectors
- [ ] All ACs are testable
- [ ] All modules have ACs
- [ ] Gap report reviewed
- [ ] Zero contamination in output

### Implementation Leakage Definition

"Zero implementation leakage" means every identifier, name, and reference in the output specs passes the reimplementor test: **"Could the reimplementor reasonably redesign this?"** If yes, it's an implementation detail that should have been abstracted. If no, it's an external contract that belongs in the spec.

**Implementation details (must not appear in output specs):**

| Category | What to look for |
|----------|-----------------|
| Internal names | Variable names, function signatures, class names, method names from the source — any language |
| Internal architecture | Module boundaries, file organization, inheritance hierarchies described in prose |
| Framework-specific patterns | State management internals, ORM patterns, framework lifecycle hooks by internal name |
| Build/deployment artifacts | Source file paths, line numbers, chunk IDs, minified identifiers |
| Code structure language | "calls X then Y", "inherits from Z", "implements interface W" |
| Internal feature gates | Feature flags, A/B test names, internal telemetry event names |

**External contracts (must be preserved):**

| Category | What to look for |
|----------|-----------------|
| User-facing identifiers | CLI flags, env vars, config keys, config file paths |
| Wire protocol fields | API endpoints, request/response field names, header names |
| External system schemas | Database tables/columns (shared), third-party API contracts, external CLI tool flags |
| Published constants | Error message text, exit codes, timeout values |
| Standard names | Protocol names (OAuth, JWT), encoding names (UTF-8), algorithm names (SHA-256) |

See the **spec-sanitization skill** for the full semantic classification (Implementation Detail vs. External Contract) and rewrite guidance.

## Definition of Done Checklists

### Layer 1 Agent DOD

- [ ] All output files at correct workspace directory for source origin
- [ ] All behavioral claims have `<!-- cite: -->` provenance citations
- [ ] Output follows standard format for this agent's intelligence source
- [ ] Session JSONL captured to `workspace/provenance/sessions/`
- [ ] No raw source code excerpts longer than one line

### Layer 2 Agent DOD

- [ ] Feature inventory covers all sources consulted
- [ ] Architecture document covers all identified components
- [ ] API surface covers all discovered interfaces
- [ ] Module map is complete (name, description, priority, dependencies)
- [ ] No known gaps (or gaps explicitly documented with `[GAP]` marker)
- [ ] Cross-references to Layer 1 artifacts are valid
- [ ] Session JSONL captured

### Layer 3 Agent DOD

- [ ] Spec covers: entry points, decision trees, state machines, error handling, edge cases
- [ ] Zero implementation details (no function names, variable names, line numbers)
- [ ] All behavioral claims have provenance citations
- [ ] Assumed claims are a small minority; most claims have direct evidence
- [ ] Self-assessment verification checklist completed at end of spec
- [ ] Session JSONL captured

### Layer 3 Spec Self-Assessment Checklist

Every Layer 3 spec file ends with:

```markdown
## Verification Checklist
- [ ] All entry points documented
- [ ] All decision trees traced (every branch, including error paths)
- [ ] All state machines documented (states, transitions, triggers)
- [ ] All error conditions listed with observable symptoms
- [ ] All edge cases identified and documented
- [ ] Zero source code identifiers in this document
- [ ] All behavioral claims have provenance citations
- [ ] Assumed claims are a small minority; most claims have direct evidence
- [ ] No sections are empty or placeholder-only
- [ ] Cross-references to other specs are valid
```

### Layer 4 Agent DOD

- [ ] Test vectors have concrete input/output pairs (not abstract descriptions)
- [ ] Runnable test harness scripts produced where feasible
- [ ] ACs have `AC-{MODULE}-{NNN}` IDs and Given/When/Then structure
- [ ] Every AC has a verification method assigned
- [ ] Every AC has provenance links
- [ ] Every P0 module has test vectors and ACs
- [ ] Session JSONL captured

### Gate Agent DOD

- [ ] Report written to correct path
- [ ] Clear PASS or FAIL status in summary
- [ ] Every failing criterion individually documented
- [ ] Quantitative summary (claims checked, contradictions, gaps, coverage %)
- [ ] Session JSONL captured

### Layer 5 Agent DOD

- [ ] All raw specs have clean counterparts in `workspace/output/`
- [ ] Zero source code identifiers in the output files
- [ ] Every contamination-judge verdict on `workspace/output/specs/` is PASS (see Implementation Leakage Definition)
- [ ] All behavioral information preserved (feature count, AC count identical)
- [ ] Provenance metadata preserved (confidence, source types present)
- [ ] Validation artifacts sanitized and copied to the output
- [ ] Session JSONL captured

### Layer 6 Agent DOD (Second-Pass Review)

- [ ] All 8 structural leakage checks executed
- [ ] All 12 content contamination checks executed
- [ ] All 9 behavioral completeness checks executed
- [ ] Detailed audit reports written to `workspace/raw/audit/`
- [ ] Clean audit summaries written to `workspace/output/audit/` (outcomes only)
- [ ] Overall PASS determination (or FAIL after 3 remediation attempts)
- [ ] `review-complete` git tag applied
- [ ] Session JSONL captured

## Confidence Principles

The goal is specs you'd trust enough to implement from. Apply judgment, not arithmetic:

- **Every claim needs provenance.** An uncited behavioral claim is an unverified claim. Zero uncited claims in output — this is a hard gate.
- **Assumed claims are a warning sign.** A few assumptions are inevitable (indirect reasoning, naming conventions). But a module where most claims are assumed hasn't been analyzed — it's been guessed at. Gather more intelligence.
- **Confirmed claims build trust.** Claims corroborated by multiple independent sources (source + runtime, source + docs) are the foundation. Critical modules should be dominated by confirmed claims.
- **P0 behaviors need test vectors.** Every P0 acceptance criterion must have a concrete test vector. No exceptions.

## When Confidence Is Low

- **Too many assumptions:** Dispatch additional intelligence-gathering agents. Try a different mode (runtime observation often confirms what source analysis can only infer).
- **Claims lack corroboration:** Check if other modes have evidence. A claim from source alone is `inferred`; the same claim confirmed by runtime observation becomes `confirmed`.
- **Uncited claims in output/:** Hard failure — pipeline blocked until resolved. Trace each uncited claim back to its originating agent and require a citation.
