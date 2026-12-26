---
name: container-execution
description: Infrastructure skill for containerized target execution. Runtime detection, container lifecycle, security restrictions, interaction patterns.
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


# Container Execution

All runtime analysis targets run inside containers. Never execute untrusted code on the host.

## Runtime Detection

```bash
if command -v docker &>/dev/null; then
  RUNTIME="docker"
elif command -v podman &>/dev/null; then
  RUNTIME="podman"
else
  echo "No container runtime found. Runtime observation unavailable."
  # Continue with static analysis modes only
fi
```

If neither Docker nor Podman is available, skip all agents that require containers. This is not an error — runtime observation is additive.

## Container Naming

Container name: `greenfield-${WORKSPACE}-target`

- Deterministic (same workspace = same name)
- Does not leak the target's identity
- Allows multiple concurrent analyses

## Container Lifecycle

```dot
digraph container_lifecycle {
    rankdir=TB;

    "Start container lifecycle" [shape=doublecircle];
    "Container runtime available?" [shape=diamond];
    "Build target image" [shape=box];
    "Build succeeded?" [shape=diamond];
    "Start container with resource limits" [shape=box];
    "Verify container is running" [shape=box];
    "Container running?" [shape=diamond];
    "Execute agent commands via docker exec" [shape=box];
    "Stop and remove container" [shape=box];
    "Lifecycle complete" [shape=doublecircle];
    "Skip runtime mode, continue static analysis" [shape=ellipse];
    "Log failure, skip runtime mode" [shape=ellipse];

    "Start container lifecycle" -> "Container runtime available?";
    "Container runtime available?" -> "Build target image" [label="yes"];
    "Container runtime available?" -> "Skip runtime mode, continue static analysis" [label="no"];
    "Build target image" -> "Build succeeded?";
    "Build succeeded?" -> "Start container with resource limits" [label="yes"];
    "Build succeeded?" -> "Log failure, skip runtime mode" [label="no"];
    "Start container with resource limits" -> "Verify container is running";
    "Verify container is running" -> "Container running?";
    "Container running?" -> "Execute agent commands via docker exec" [label="yes"];
    "Container running?" -> "Log failure, skip runtime mode" [label="no"];
    "Execute agent commands via docker exec" -> "Stop and remove container";
    "Stop and remove container" -> "Lifecycle complete";
}
```

### 1. Build the Image

The Dockerfile is at `workspace/raw/runtime/Dockerfile`. It is generated based on target type:

**Node.js CLI/Library:**
```dockerfile
FROM node:lts-slim
WORKDIR /app
COPY target/ /app/
RUN npm install --production 2>/dev/null || true
RUN npm link 2>/dev/null || true
RUN mkdir -p /output
ENTRYPOINT ["sleep", "infinity"]
```

**Python:**
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY target/ /app/
RUN pip install --no-cache-dir -r requirements.txt 2>/dev/null || true
RUN pip install --no-cache-dir -e . 2>/dev/null || true
RUN mkdir -p /output
ENTRYPOINT ["sleep", "infinity"]
```

**Compiled Binary (Go, Rust, C):**
```dockerfile
FROM ubuntu:22.04
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates file strace && rm -rf /var/lib/apt/lists/*
COPY target/binary /usr/local/bin/target
RUN chmod +x /usr/local/bin/target
RUN mkdir -p /output
ENTRYPOINT ["sleep", "infinity"]
```

**Web Application:**
```dockerfile
FROM node:lts-slim
WORKDIR /app
COPY target/ /app/
RUN npm install --production 2>/dev/null || true
RUN mkdir -p /output
EXPOSE 3000
CMD ["npm", "start"]
```

Build command:
```bash
$RUNTIME build -t greenfield-${WORKSPACE}-target \
  -f workspace/raw/runtime/Dockerfile .
```

If the build fails, log the error to `workspace/raw/runtime/build-log.txt` and mark runtime mode as unavailable. The pipeline continues with other modes.

### 2. Start the Container

**CLI/Library targets:**
```bash
$RUNTIME run -d \
  --name greenfield-${WORKSPACE}-target \
  --memory=2g --cpus=2 --pids-limit=256 \
  --network=none --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=256m \
  -v "$(pwd)/workspace/raw/runtime:/output:rw" \
  greenfield-${WORKSPACE}-target
```

**Web application targets:**
```bash
$RUNTIME run -d \
  --name greenfield-${WORKSPACE}-target \
  --memory=2g --cpus=2 --pids-limit=256 \
  --network=none \
  -p 127.0.0.1:3000:3000 \
  -v "$(pwd)/workspace/raw/runtime:/output:rw" \
  greenfield-${WORKSPACE}-target
```

### 3. Verify Running

```bash
$RUNTIME inspect --format='{{.State.Running}}' greenfield-${WORKSPACE}-target
# Expected: true
```

### 4. Cleanup

```bash
$RUNTIME stop --time=10 greenfield-${WORKSPACE}-target 2>/dev/null || true
$RUNTIME rm greenfield-${WORKSPACE}-target 2>/dev/null || true
```

## Command Execution

All target interaction goes through `docker exec` (or `podman exec`).

### Basic Command

```bash
timeout 30 $RUNTIME exec greenfield-${WORKSPACE}-target \
  sh -c 'command args 2>&1' \
  > workspace/raw/runtime/cli/output.txt
```

### With Timeout Handling

```bash
timeout 30 $RUNTIME exec greenfield-${WORKSPACE}-target \
  sh -c 'command args 2>&1' > output.txt 2>&1

EXIT_CODE=$?
if [ $EXIT_CODE -eq 124 ]; then
  echo "TIMEOUT: Command killed after 30 seconds." >> output.txt
fi
```

### With Environment Variables

```bash
$RUNTIME exec -e "DEBUG=true" -e "CONFIG_PATH=/app/config.json" \
  greenfield-${WORKSPACE}-target sh -c 'target-command 2>&1'
```

### With Piped Input

```bash
echo "user input here" | \
  timeout 30 $RUNTIME exec -i greenfield-${WORKSPACE}-target \
  sh -c 'target-command' > output.txt 2>&1
```

## Pre-Execution Checklist

Before executing commands, verify:

1. Container is running: `$RUNTIME inspect --format='{{.State.Running}}' greenfield-${WORKSPACE}-target`
2. Output directory is mounted: `$RUNTIME exec greenfield-${WORKSPACE}-target test -d /output`

## Exploration Patterns

### CLI Exploration

```bash
# Help and version discovery
timeout 30 $RUNTIME exec $CONTAINER sh -c 'target --help 2>&1' > cli/help.txt
timeout 30 $RUNTIME exec $CONTAINER sh -c 'target --version 2>&1' > cli/version.txt

# Subcommand enumeration: parse help output, try each subcommand
# Error exploration: invalid flags, missing args, bad input
# Config discovery: env vars, config files, default paths
```

### Web Endpoint Discovery

```bash
# Probe root and common API paths
curl -s -D- http://127.0.0.1:3000/ > web/root-response.txt

for endpoint in /api /health /swagger.json /openapi.json; do
  STATUS=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:3000${endpoint}")
  echo "${endpoint} -> ${STATUS}" >> web/endpoint-scan.txt
done
```

## File Extraction

```bash
# Copy a file from the container
$RUNTIME cp greenfield-${WORKSPACE}-target:/path/to/file \
  workspace/raw/runtime/extracted/

# List files inside the container
$RUNTIME exec greenfield-${WORKSPACE}-target find /app -type f -name '*.log' 2>/dev/null
```

## Error Handling

**Build failure:** Log to `build-log.txt`, skip runtime mode, continue with static analysis.

**Command timeout (exit 124):** Capture partial output, note timeout, move to next command.

**Container crash/OOM:**
```bash
if [ "$($RUNTIME inspect --format='{{.State.Running}}' $CONTAINER 2>/dev/null)" != "true" ]; then
  $RUNTIME logs $CONTAINER > crash-log.txt 2>&1
  $RUNTIME start $CONTAINER  # Attempt restart
fi
```

Container errors are behavioral observations — document them as data, not just failures.

## Resource Limits

| Resource | Default | Notes |
|----------|---------|-------|
| Memory | 2 GB | `--memory=2g` |
| CPU | 2 cores | `--cpus=2` |
| Command timeout | 30 seconds | `timeout 30` on `docker exec` |
| PID limit | 256 | `--pids-limit=256` |
| Network | None | `--network=none` (default) |
| GPU | Never | Not granted |
| Privileged | Never | Not granted |

## Security Restrictions (Non-Negotiable)

- **Never** use `--privileged`
- **Never** mount host paths outside `workspace/raw/runtime/`
- **Never** bind ports to `0.0.0.0` (always `127.0.0.1`)
- **Never** grant GPU access
- **Never** disable seccomp/AppArmor
- All captured output goes to `workspace/raw/runtime/`
- Avoid including raw credential values in captured output (use judgment, not regex)
