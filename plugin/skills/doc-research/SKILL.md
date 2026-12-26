---
name: doc-research
description: Public documentation extraction methodology. Search sequence (3 tiers), behavioral claim extraction rules, output structure, termination criteria, and gap analysis. Loaded by the analyzer agent for documentation research.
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


# Documentation Research Methodology

This skill defines the complete methodology for extracting behavioral specifications from public documentation. Follow it step by step. Every section is normative.

## 1. Search Sequence

Search proceeds from most authoritative to least authoritative. Execute every pattern in each tier before moving to the next tier.

```dot
digraph search_sequence {
    rankdir=TB;

    "Start documentation research" [shape=doublecircle];
    "Search Tier 1: Official documentation" [shape=box];
    "Traverse full official site structure" [shape=box];
    "Search Tier 2: Machine-readable specs" [shape=box];
    "Search Tier 3: Community knowledge" [shape=box];
    "Diminishing returns?" [shape=diamond];
    "Page budget exhausted?" [shape=diamond];
    "Write claims file and gaps file" [shape=box];
    "Run gap analysis by product type" [shape=box];
    "Research complete" [shape=doublecircle];

    "Start documentation research" -> "Search Tier 1: Official documentation";
    "Search Tier 1: Official documentation" -> "Traverse full official site structure";
    "Traverse full official site structure" -> "Search Tier 2: Machine-readable specs";
    "Search Tier 2: Machine-readable specs" -> "Search Tier 3: Community knowledge";
    "Search Tier 3: Community knowledge" -> "Diminishing returns?";
    "Diminishing returns?" -> "Write claims file and gaps file" [label="yes"];
    "Diminishing returns?" -> "Page budget exhausted?" [label="no"];
    "Page budget exhausted?" -> "Write claims file and gaps file" [label="yes"];
    "Page budget exhausted?" -> "Search Tier 3: Community knowledge" [label="no, continue"];
    "Write claims file and gaps file" -> "Run gap analysis by product type";
    "Run gap analysis by product type" -> "Research complete";
}
```

### Tier 1: Official Documentation (source type: `official-docs`)

Execute these search patterns in order. Replace `{product}` with the target product name and `{domain}` with the official domain if known.

| # | Search Pattern | Purpose |
|---|----------------|---------|
| 1 | `{product} documentation` | Main documentation site |
| 2 | `{product} API reference` | API surface |
| 3 | `{product} getting started` | Installation, first run, quick setup |
| 4 | `{product} configuration reference` | Config files, keys, defaults |
| 5 | `{product} CLI reference` | Commands, flags, arguments |
| 6 | `{product} changelog` | Version history, behavioral changes |
| 7 | `{product} release notes` | Feature additions, breaking changes |
| 8 | `{product} migration guide` | Version-to-version behavioral differences |
| 9 | `{product} FAQ` | Common behavioral questions and answers |
| 10 | `{product} troubleshooting` | Error conditions and resolutions |
| 11 | `{product} security` | Auth, encryption, permissions |
| 12 | `site:{domain} {product}` | Catch pages not found by keyword search |

After finding the official documentation site, traverse its full structure:
- Fetch the table of contents, sitemap, or sidebar navigation.
- Queue every linked page that has not already been fetched.
- Follow "next page" and pagination links.

### Tier 2: Machine-Readable Specifications (source type: `official-docs`)

Execute the patterns relevant to the target product type. Not all patterns apply to all products.

| # | Search Pattern | Applies When |
|---|----------------|--------------|
| 1 | `{product} openapi` or `{product} swagger` | Product has a REST API |
| 2 | `{product} graphql schema` | Product has a GraphQL API |
| 3 | `{product} protobuf` or `{product} grpc` | Product uses protocol buffers |
| 4 | `{product} json schema` | Product defines data formats |
| 5 | `{product} man page` | Product is a CLI tool on Unix |
| 6 | `{product} --help` | Product is a CLI tool |
| 7 | `{product} wsdl` | Product has a SOAP API |

Machine-readable specs are higher value than prose because they are precise and unambiguous. When a machine-readable spec exists, it takes precedence over prose documentation for the same topic.

### Tier 3: Community Knowledge (source type: `community-knowledge`)

| # | Search Pattern | Purpose |
|---|----------------|---------|
| 1 | `{product} site:stackoverflow.com` | Community Q&A about behavior |
| 2 | `{product} site:github.com discussions` | Maintainer and community discussions |
| 3 | `{product} blog` (filter for maintainer blogs) | Design rationale, behavioral explanations |
| 4 | `{product} tutorial` (filter for expert content) | Practical behavioral descriptions |

Community sources are valuable for:
- Behaviors that official docs fail to document
- Edge cases discovered by users
- Practical workarounds that reveal behavioral constraints
- Corroborating claims from official docs (upgrades confidence to `confirmed`)

Community sources are NOT authoritative for:
- Exact parameter values or limits (may be outdated)
- Version-specific behavior (community content may describe a different version)
- Internal implementation details (community speculation is not evidence)

### Prioritization

When the same behavioral information appears in multiple sources, prefer:

1. Official API reference over tutorials
2. Latest version documentation over older versions
3. Machine-readable specifications over prose
4. Maintainer content over community content
5. Specific documentation (configuration reference) over general documentation (overview)

## 2. Fetching Rules

### Rate Limiting

- Insert at least 2 seconds between consecutive fetches to the same domain.
- On HTTP 429, respect the `Retry-After` header. If no header is present, wait 30 seconds.
- Maximum 3 retries per URL. After 3 failures, record the URL in `gaps.md` and move on.

### Content Handling

- Convert fetched HTML to markdown for storage.
- Merge multiple pages about the same topic into a single raw file (e.g., a multi-page API reference becomes one `api-reference.md`).
- Track visited URLs to avoid cycles in linked documentation.
- If a page yields empty or skeleton-only content (likely JavaScript-rendered), record it in `gaps.md` with the note "dynamic rendering -- content not extractable via WebFetch."

### Pages to Skip

- Pages requiring authentication: record URL and auth type in `gaps.md`.
- Pages in non-English languages: record URL and language in `gaps.md`.
- Pages clearly outside the target product scope (e.g., unrelated products on the same domain).
- Marketing and sales pages with no behavioral content.

### Page Budget

Default limit: 50 pages per agent run. Prioritize Tier 1 official reference pages. If the budget is exhausted before all pages are fetched, record remaining URLs in `gaps.md` for a follow-up run.

## 3. Extraction Methodology

### 3.1 What Constitutes a Behavioral Claim

A behavioral claim is a statement that asserts something observable about the target's behavior. You are extracting these from prose and converting them into structured, citable claims.

**Extract these claim types:**

| Claim Type | What to Look For | Example |
|------------|-----------------|---------|
| Action-response | "When you do X, Y happens" | Running `init` creates a config file at `~/.tool/config.json` |
| Data format | JSON schemas, field names, types, structures | Response body contains `{"id": string, "status": enum}` |
| Constraint/limit | Maximums, minimums, quotas, restrictions | File uploads limited to 100MB |
| Default value | What happens when the user does not configure something | Default timeout is 30 seconds |
| Error condition | What triggers an error and what the error looks like | Non-existent resource returns HTTP 404 with `{"error": "not_found"}` |
| State transition | How the system moves between states | Session moves from `active` to `expired` after 24 hours of inactivity |
| Execution sequence | Ordering guarantees, step-by-step processes | Authentication check runs before authorization check |
| Configuration effect | What a config option changes about behavior | Setting `DEBUG=true` enables verbose logging to stderr |
| Algorithm/processing | How the system transforms data | Passwords are hashed using bcrypt with cost factor 12 |
| Timing value | Timeouts, intervals, durations, TTLs | Rate limit resets every 60 seconds |

**Skip these non-claims:**

| Skip | Why | Example |
|------|-----|---------|
| Marketing copy | Not behavioral | "Best-in-class performance" |
| Vague descriptions | Not testable | "Robust security features" |
| Future plans | Not current behavior | "We plan to add WebSocket support" |
| Design motivation | Informational, not normative | "We chose this approach because..." |
| History | Informational | "In previous versions, this worked differently" |
| Redundant restatements | Already extracted | Same claim restated in tutorial after being extracted from API reference |

### 3.2 Normative vs. Informational Content

Documentation contains both normative content (what the product DOES) and informational content (context, history, motivation). Extract only normative content.

**Normative indicators -- EXTRACT:**
- Imperative statements: "The API returns...", "The command creates..."
- Requirement keywords: "must", "always", "never", "requires"
- Concrete values: numbers, file paths, field names, status codes
- Input/output descriptions: "Given X, the output is Y"
- Code examples with expected output

**Informational indicators -- SKIP:**
- Motivation: "We designed this because..."
- History: "In version 1.x, this worked differently..."
- Comparisons: "Unlike other tools, we..."
- Opinions: "This is the recommended approach"
- Aspirations: "We aim to provide..."

### 3.3 Handling Contradictions

When two documentation pages state different things about the same behavior:

1. **Record both claims.** Each gets its own provenance citation.
2. **Flag the contradiction** with an inline annotation:
   ```markdown
   - Default timeout is 30 seconds
     <!-- cite: source=official-docs, ref=https://docs.example.com/config#timeout, confidence=inferred, agent=doc-researcher -->
     <!-- contradiction: https://docs.example.com/quickstart claims 60 seconds -->
   ```
3. **Prefer the more specific source.** Configuration reference beats quickstart guide. API reference beats tutorial. Changelog beats overview.
4. **Report in gaps.md.** Contradictions are documentation gaps -- the docs are internally inconsistent.

### 3.4 Handling Version-Specific Content

1. Identify the documentation version from version selectors, URL path segments (`/docs/v2/`), or version badges.
2. When the documentation version differs from the target version, mark affected claims as `inferred` and add a note: "documented for v{X}, target is v{Y}."
3. When no version is stated, assume latest version. Note this assumption.
4. Check changelogs between documentation version and target version for behavioral changes that would invalidate claims.

### 3.5 Deduplication

When the same behavioral claim appears on multiple pages:
- Keep one entry in the claims file.
- Cite the most authoritative source (API reference over tutorial).
- If both sources are equally authoritative and agree, cite either and add `corroborated_by` to escalate confidence.

## 4. Output Structure

### 4.1 Raw Files (`workspace/public/docs/raw/`)

One file per topic area. Multiple pages about the same topic merge into one raw file.

```markdown
# {Topic Name}

## Source
- **URL:** {primary source URL}
- **Additional URLs:** {other pages merged into this file}
- **Fetched:** {ISO 8601 timestamp}
- **Doc version:** {version if identifiable, otherwise "assumed latest"}

## Content Summary

[Concise structured extraction of key information from this topic area.
NOT verbatim reproduction. Organized by subtopic.]

## Key Behavioral Claims

- {claim text}
  <!-- cite: source=official-docs, ref={URL}#{section}, confidence={level}, agent=doc-researcher -->

- {claim text}
  <!-- cite: source=official-docs, ref={URL}#{section}, confidence={level}, agent=doc-researcher -->
```

### 4.2 Claims File (`workspace/public/docs/claims/claims-by-topic.md`)

The primary output. All behavioral claims organized by topic with full provenance.

```markdown
# Behavioral Claims from Public Documentation

## Metadata
- **Target:** {product name}
- **Agent:** doc-researcher
- **Date:** {ISO 8601}
- **Total claims:** {count}
- **By confidence:** confirmed: {n}, inferred: {n}, assumed: {n}
- **Sources consulted:** {n} documentation pages, {n} community resources

---

## {Topic Area 1}

### CLAIM-DOC-001: {Short Descriptive Title}
{One or two sentences stating the behavioral claim precisely.}
<!-- cite: source={source-type}, ref={URL}, confidence={level}, agent=doc-researcher -->

### CLAIM-DOC-002: {Short Descriptive Title}
{Claim text.}
<!-- cite: source={source-type}, ref={URL}, confidence={level}, agent=doc-researcher -->

---

## {Topic Area 2}

### CLAIM-DOC-003: {Short Descriptive Title}
{Claim text.}
<!-- cite: source={source-type}, ref={URL}, confidence={level}, agent=doc-researcher -->
```

**Claim ID format:** `CLAIM-DOC-{NNN}` where NNN is a zero-padded three-digit sequence. IDs are assigned in the order claims are written and are never reused.

### 4.3 Gaps File (`workspace/public/docs/gaps.md`)

```markdown
# Documentation Gaps

## Metadata
- **Target:** {product name}
- **Agent:** doc-researcher
- **Date:** {ISO 8601}
- **Topics documented:** {n}
- **Topics expected but missing:** {n}

---

## Missing Documentation

### GAP-001: {Topic}
**Expected:** {what documentation should exist for this topic}
**Found:** {what was actually found, or "No documentation found"}
**Impact:** {what analysis mode or manual effort could fill this gap}

---

## Authenticated Documentation (Skipped)

| URL | Auth Type | Notes |
|-----|-----------|-------|

## Non-English Documentation (Skipped)

| URL | Language | Notes |
|-----|----------|-------|

## Unfetched Pages (Budget Exhausted)

| URL | Reason | Priority |
|-----|--------|----------|

## Documentation Contradictions

| Topic | Page A | Page B | Contradiction |
|-------|--------|--------|---------------|
```

## 5. Termination Criteria

Stop the research process when ALL of the following are true:

1. **Official site exhausted.** The official documentation site has been fully traversed -- all pages in the table of contents or sitemap have been fetched, or the page budget has been reached.
2. **All Tier 1 patterns executed.** Every search pattern in Tier 1 has been run.
3. **Tier 2 attempted.** At least 3 relevant Tier 2 patterns have been tried.
4. **Community reviewed.** At least the top 5 Stack Overflow results have been reviewed.
5. **Diminishing returns.** No new behavioral claims have been extracted from the last 3 pages fetched.

If the page budget (50 pages) is reached before these criteria are met, stop fetching but still write the claims and gaps files from what was gathered. Record the unmet criteria in `gaps.md`.

## 6. Gap Analysis

After all extraction is complete, assess documentation completeness by comparing what you found against what a complete documentation suite should include for the target product type.

### Expected Topics by Product Type

**CLI tool:**
- Installation and setup
- All commands and subcommands
- All flags and arguments (including global flags)
- Configuration file format and location
- Environment variables
- Authentication and credentials
- Error messages and exit codes
- Input/output formats
- Shell completion

**Web API / REST service:**
- Authentication and authorization
- All endpoints (method, path, parameters, request/response body)
- Rate limiting
- Pagination
- Error response format and error codes
- Versioning strategy
- Webhooks (if applicable)
- SDKs and client libraries

**Library / SDK:**
- Installation
- Public API surface (classes, functions, types)
- Configuration and initialization
- Error handling patterns
- Lifecycle and resource management
- Thread safety / concurrency model
- Compatibility matrix (language versions, platforms)

**Desktop / mobile application:**
- Installation and system requirements
- Features and UI flows
- Keyboard shortcuts
- File formats
- Configuration and preferences
- Integration points (plugins, extensions, APIs)

For each expected topic that is missing or insufficiently documented, create a GAP entry in `gaps.md`. Note which other intelligence source (SDK analysis, runtime observation, source code analysis) could fill the gap.

## 7. Provenance Discipline

This section restates the rules from the provenance-methodology skill as they apply specifically to documentation research. Follow both this section and the full provenance-methodology skill.

### Cite As You Go

Every time you write a behavioral claim, the very next thing you write is the citation. Do not batch citations. Do not defer them. Write the claim, write the citation, then move on.

### Citation Format

```markdown
<!-- cite: source={source-type}, ref={URL}, confidence={level}, agent=doc-researcher -->
```

### Source Type Selection

- Use `official-docs` for: official documentation pages, README files, man pages, API references, changelogs, published standards, RFCs
- Use `community-knowledge` for: Stack Overflow answers, GitHub Discussions, third-party blog posts, tutorials by non-maintainers, conference talks

### Confidence Assignment

- `confirmed`: Two or more independent sources agree on the same behavioral claim. Example: official docs state a timeout is 30 seconds AND a Stack Overflow answer with maintainer confirmation says the same.
- `inferred`: One authoritative source states the claim and nothing contradicts it. This is the most common confidence level for doc-researcher output.
- `assumed`: No direct source states this, but it follows from convention or reasoning. Rare for this agent. If you find yourself writing many `assumed` claims, you may be speculating rather than extracting.

### Standards and RFCs

When official documentation references a standard or RFC:
- Note the standard name and relevant section numbers in the claim.
- Use source type `official-docs` (the documentation itself is the source; the standard is additional context).
- If you fetch the standard/RFC directly, cite it separately.
