# Explicit worker authorization policy

Workers are fresh CLI processes. A parent's in-memory extension hooks, command-line tool restrictions, UI approvals and trust state do **not** automatically transfer. An absence of permission-bypass flags is not permission preservation.

For this reason, `greenfield_worker` fails closed unless `GREENFIELD_WORKER_POLICY` names an absolute JSON policy file deliberately configured by the operator. Do not have the coding agent create/acknowledge this file to unblock itself. Installing this package does not create it.

## Configure deliberately

1. Copy `examples/worker-policy.json` to an operator-controlled absolute location outside the target repository.
2. Review the desired tool list. `bash` can read/write files and use the network; a tool allowlist is not a filesystem or network sandbox.
3. If your normal host relies on a permission-gate extension, add its trusted absolute file path to `extensions`. Verify it blocks or requests approval correctly in headless workers. Include any required dependencies of that extension through its own supported packaging.
4. Only after deciding this is the policy you authorize for workers, set `acknowledgedPolicyBoundary` to `true`.
5. Export the path in the shell that launches Pi or OMP:

```bash
export GREENFIELD_WORKER_POLICY=/absolute/operator-controlled/worker-policy.json
```

The policy's allowed built-in tools are narrowed to the parent's active built-in tools when called through the extension. Only explicitly configured gate extensions are loaded by children; ambient discovery stays disabled. If the host cannot report its active tools, tool dispatch is blocked. A changed policy cannot silently resume an old worker.

The boolean acknowledgement does not certify security or legal compliance. It records an explicit operator decision about a separate worker policy. Protect the policy file and extension files from untrusted repository modifications. For strict access separation, run the host/worker inside a real OS/container boundary as well; see the Greenfield isolation prerequisites.

## Schema

- `version`: `1`.
- `acknowledgedPolicyBoundary`: must be `true` to run.
- `tools`: nonempty array of supported built-in tool names.
- `extensions`: array of trusted absolute policy-extension paths; an empty list means no extension-based gate is configured.

Use one policy valid for both hosts, or choose a different operator-controlled file in each launch shell. Do not add the workflow runtime extension to its own child-extension list.

## Testing distinction

`npm run smoke` only inspects registration in real hosts; it sends no model requests and creates no policy. Runtime unit fixtures authorize only synthetic test workers. Live provider verification must be separately authorized and must never reuse fixture policies against real projects.
