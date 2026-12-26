---
name: using-greenfield
description: Use Greenfield behavioral analysis and gated sanitization on Pi or OMP.
---

# Greenfield — Pi / OMP primary

Read the selected full local workflow before acting. This fork's root skills/, commands/ and agents/ are the canonical upstream source, not a vendor snapshot. Generated portable copies live in plugin/skills/. Resolve the absolute installed package root from dirname(this file)/../../.., never from the target working directory. The source manifest is plugin/references/greenfield/source.json.

## Entry points

- `/greenfield-analyze <target>`: read sibling greenfield-analyze/SKILL.md; extract behavior, contracts, evidence and completeness checks, not a replacement implementation.
- `/greenfield-sanitize <workspace>`: read sibling greenfield-sanitize/SKILL.md. Strict source/output separation requires operator-supplied OS/container isolation. Without it, stop before strict sanitization; never claim legal clean-room certification.
- Individual supporting skills can also be read through the host's skill mechanism.

## Worker mechanics and gates

Use `read`, `write`, `edit` and `bash`; read local SKILL.md files instead of invoking a Claude Skill tool. Preserve the target working directory. Use `greenfield_worker` with a tasks array: each entry requires role and a complete task; model and resume are optional or null. Model/provider inherit the parent unless explicitly selected. Save the exact returned opaque continuation handle and receipt paths, and resume only the same role/access boundary. Never use an analysis-contaminated session for an output-only reviewer or sanitizer. At most four workers execute concurrently. Await independent batches and verify actual outputs and every PASS gate before dependent work. Failed, timed-out or cancelled workers never count as completion.

The launching shell must set `GREENFIELD_WORKER_POLICY` to an operator-controlled absolute JSON policy path. Read docs/worker-policy.md at the installed root. Default is deny: parent permission gates, UI approvals and trust state are NOT inherited. Never create, acknowledge or weaken a policy to unblock yourself. Builtin tools are the intersection of the policy and parent active tools; only explicitly trusted gate extensions load in workers. Ambient extensions/context files remain disabled. `GREENFIELD_CLI=pi` or `omp` selects the host when automatic detection is unavailable.

Persist task state and evidence in the selected analysis workspace. Receipts, private prompt files, sessions and full logs are under `.greenfield/runs/` relative to the parent working directory. Exclude these sensitive files from target Git through local/operator-managed ignore rules. Final assistant text is returned, not private reasoning; full host logs may contain sensitive content. A receipt proves execution, not acceptance.

Fresh context is not a filesystem sandbox. The extension does not enforce strict source isolation. Ask for real isolated host configuration before sanitization or separated review. Stop at missing tools, approvals, isolation evidence or gates; do not fabricate evidence or silently downgrade. Source repositories and the installed package are read-only methodology inputs, not authorized commit targets.

## Secondary hosts

Hermes and Codex manifests provide skill discovery only. The worker extension is Pi/OMP-specific: secondary hosts must supply real equivalent dispatch/continuation and capability mappings, or stop the dependent phase. Generated packaging does not establish execution parity or grant permissions. No external workflow dependency is installed or required.
