import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWorkerRuntime } from '../runtime/workers.mjs';

// Structural API only: both hosts load this entry without their SDK installed.
export default function workflows(api) {
  const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const runtime = createWorkerRuntime({packageRoot});
  for (const entry of ['greenfield-analyze', 'greenfield-sanitize']) {
    api.registerCommand(entry, {
      description: `Run the ${entry} specification workflow`,
      handler: async (args, _ctx) => {
        api.sendUserMessage(`Read and follow the workflow instructions in the absolute file ${join(packageRoot,'plugin','skills',entry,'SKILL.md')}. Use greenfield_worker for delegated work.\n\nUser arguments (literal):\n${args}`);
      },
    });
  }
  api.registerTool({
    name: 'greenfield_worker',
    label: 'Workflow worker',
    description: 'Run separate Pi/OMP workers in this workspace (up to four concurrently). Requires operator-configured GREENFIELD_WORKER_POLICY: parent policies are NOT inherited. Workers use only policy-authorized builtin tools intersected with parent active tools, plus explicitly trusted gate extensions; they are not a security sandbox. Batch tasks have role and task, optional model, and an opaque resume handle returned by a prior call with the same role. Resume the original implementer for fixes. Results include receipt and full-log paths; only final assistant text is returned.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        tasks: {type:'array', minItems:1, maxItems:32, items:{
          type:'object', additionalProperties:false, required:['role','task'],
          properties:{role:{type:'string',minLength:1,maxLength:120},task:{type:'string',minLength:1,maxLength:200000},model:{type:['string','null'],minLength:1,maxLength:500,description:'Omit or use null to inherit the parent model. Only specify an explicit provider/model when requested.'},resume:{type:['string','null'],pattern:'^gf_[0-9a-f-]{36}$',description:'Omit or use null for a NEW worker. For continuation use only an exact resume handle returned by an earlier successful call. Never invent or use a placeholder handle.'}},
        }},
        timeoutSeconds: {type:'number',minimum:0.05,maximum:86400,description:'Per-worker timeout in seconds (default 900).'},
      },
      required:['tasks'],
    },
    async execute(_id, params, signal, _onUpdate, ctx) {
      try {
        if (typeof api.getActiveTools !== 'function') throw new Error('Parent active tools query is unavailable; worker launch refused');
        const parentToolNames = await api.getActiveTools();
        if (!Array.isArray(parentToolNames)) throw new Error('Parent active tools query is unavailable; worker launch refused');
        const results = await runtime.run(params,{...ctx,parentToolNames},signal);
        return {content:[{type:'text',text:JSON.stringify({results},null,2)}],details:{results},isError:results.some(result=>result.status!=='success')};
      } catch (error) {
        return {content:[{type:'text',text:`Workflow worker error: ${error instanceof Error ? error.message : 'unknown error'}`}],details:{status:'failure'},isError:true};
      }
    },
  });
}