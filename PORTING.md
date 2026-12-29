# Independent Pi / Oh My Pi port

This is a fork of Prime Radiant's Greenfield, with additive Pi/OMP conversion assets. The original README, license, skills, commands and agents remain upstream files. Exceptions, to keep when merging upstream until upstream has equivalent fixes: `commands/analyze.md` has corrected gate scripts (covered by `tests/gates.test.mjs`), keeps sanitized citations without raw refs to match `/sanitize`, drops a hardcoded module count, replaces undefined Gate 1 checks "#8-14" with the list G1-1 to G1-6 in `skills/validation-methodology/`, and reads Gate 1, 1b and 2 results as explicit verdict lines; `skills/second-pass-review/` and `skills/fidelity-validation/` have matching wording. This document and docs/pi-omp.md describe the port; upstream's README still describes its original host.

## Layout and source of truth

- `skills/`, `commands/`, `agents/`, `LICENSE`: canonical upstream inputs in this very checkout. Merge upstream here; there is no vendored snapshot, sibling-checkout dependency, second workflow or separately pinned source revision.
- `scripts/convert-greenfield.mjs`: exhaustive Greenfield adaptation; copies all skill support files and full methodology sections, and replaces host mechanics with authoritative Pi/OMP instructions. `convertGreenfield(outputRoot, {sourceRoot})` permits isolated fixture sources/outputs; default sourceRoot is this repository root, not process cwd.
- `instructions/using-greenfield.md`: standalone bootstrap, with no external methodology dependency.
- `plugin/skills/`, `plugin/references/greenfield/`: generated portable skills, role prompts, source license and provenance. Do not hand edit these copies.
- `extensions/workflows.ts`, `runtime/workers.mjs`: handwritten primary-host runtime; never overwritten by Everyharness.
- `plugin/everyharness.yaml`: Everyharness configuration. Version 1.1.1 is pinned once as a devDependency; the lockfile records the resolved install. Only Pi, Hermes and Codex adapters are selected, checked against the installed registry. OMP uses the primary Pi extension directly, not an imaginary adapter.
- `plugin/.pi/`, `.hermes-plugin/`, `.codex-plugin/`, generated plugin package metadata: Everyharness output. The **root package**, not plugin/ alone, supplies primary runtime functionality.

The original Apache-2.0 LICENSE is unchanged; generated references include an exact copy. Local conversion/runtime additions are distributed under the same license. Source attribution is in the generated source.json manifest.

## Reproduce and verify

Node >=22.18.0 is required (direct TypeScript entry loading/stripping). From this root:

```sh
npm ci
npm run build
npm run generate
npm run check
npm run smoke
```

`build` rebuilds only generated skills/references from current root inputs. `generate` also runs Everyharness inside plugin/. `check` rebuilds root-derived content, checks generated packaging drift, and runs unit/conversion tests. Run generate after a deliberate source update before check. `smoke` starts installed pi and omp in RPC mode, checks both command registrations and extension loading, then exits without a model request or policy creation. It writes docs/registration-smoke.json. Provider-backed runs require separate authorization and are not claimed by these checks.

Keep npm dependency directories out of commits without modifying the original .gitignore: add `/node_modules/` to this clone's `.git/info/exclude` if desired, or stage explicit port paths. Add `.greenfield/` to each target project's operator-managed/local ignore rules; receipts and prompts can contain sensitive source.

## Provenance and upstream sync

Generated `plugin/references/greenfield/source.json` has the original repository/license, `upstreamMergeBase` from `git merge-base HEAD upstream/main`, and a `sourceTreeHash` over canonical inputs. No source SHA is hardcoded in the build or converter. The SHA-256 hash includes relative file names, byte lengths and exact bytes, in sorted traversal order of skills/, commands/, agents/, then LICENSE. If upstream/main or history is unavailable (fresh clone, archive or shallow checkout), the recorded upstreamMergeBase is kept while the hash is unchanged and becomes null otherwise; the canonical tree hash remains the authoritative reproducibility record. It also captures uncommitted canonical changes that a Git commit alone would miss. The hash is provenance, not a security attestation.

The port ships on main, the fork's default branch. Do port work and upstream merges on pi-omp, then fast-forward main to it so both branches stay identical. Pristine upstream history is upstream/main. Preserve the fork's origin and original upstream remotes. Never push to upstream, rewrite main or force-push. Initial remote setup, if necessary:

```sh
git remote add upstream https://github.com/prime-radiant-inc/greenfield.git
git remote set-url --push upstream DISABLED
```

For each sync, start with a clean worktree:

```sh
git fetch upstream
git switch pi-omp
git merge upstream/main
npm ci
npm run generate
npm run check
npm run smoke
# Review canonical changes, conversion output, provenance and test results.
# Stage explicit changed port/source paths, then commit the reviewed merge/output.
git push origin pi-omp
git switch main
git merge --ff-only pi-omp
git push origin main
```

Keep upstream's push URL disabled. Resolve upstream source changes in the canonical root, not generated skill copies. New skill directories and changed methodology are discovered automatically; regenerate after each merge. Tests exercise synthetic added skills/assets and changed source through isolated sourceRoot/outputRoot fixtures.

## Boundaries

See docs/pi-omp.md and docs/worker-policy.md before launching workers. Strict sanitization and separated review block without host-enforced filesystem isolation and evidence. A fresh session is not a clean room, and this package does not certify legal compliance. Hermes/Codex output is secondary discovery support, not a claim of equivalent worker execution.
