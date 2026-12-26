# Standalone port verification

## Executed

- `npm ci`, `npm run build`, `npm run generate`, and `npm run check` passed. The Greenfield port suite passed **40 tests**; canonical source change/new-skill, supporting-asset/path, packaging, authorization, continuation, and runtime failure cases are covered.
- Real Pi 1.10.0 and OMP 19.6.0 registered the two Greenfield commands without model calls (`registration-smoke.json`).
- Parent acceptance testing loaded both independent packages into the same Pi session and the same OMP session. `greenfield_worker` and the other package's worker registered independently without tool/command collisions.
- In each actual host, a parent called `greenfield_worker`; its real configured model read an original synthetic greeting program, executed it, and returned the observed output. Greenfield receipts were written under `.greenfield/runs`, separate from the other package. The live model was `openai-codex/gpt-6.1-sol` and used an explicitly authorized, fixture-scoped read/bash policy. This does not approve a production policy or change any global agent settings.
- Upstream `main` and all original tracked files remain unchanged. This fork's canonical root is used by the converter; no vendored copy or sibling project is required.

## Boundaries

This proves the standalone package wiring and bounded worker execution, not full large-application analysis/sanitization parity. Strict sanitized handoff still requires tested host-enforced source/output isolation. The example worker policy is disabled until an operator reviews and acknowledges a separate policy. Hermes/Codex are secondary discovery/bootstrap targets only. Trusted gates must be verified in their real headless host; an empty fixture gate list is not evidence of gate enforcement.

Independent source review passed with no security concerns, logic errors or suggestions; see port-review.json. No raw model transcripts, target source, policy credentials or private test sessions are included here.
