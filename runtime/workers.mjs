import { spawn } from 'node:child_process';
import { constants, closeSync, openSync, writeSync } from 'node:fs';
import { access, mkdir, readFile, writeFile, rename, realpath, readdir, lstat } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { StringDecoder } from 'node:string_decoder';

const MAX_TEXT = 16_384;
const MAX_EVENT = 8 * 1024 * 1024;
const HANDLE = /^gf_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const activeHandles = new Set();
let active = 0;
const waiters = [];
async function acquire(signal) {
  if (signal?.aborted) return false;
  if (active < 4) { active++; return true; }
  return await new Promise(resolve => {
    const grant = () => { signal?.removeEventListener('abort',abort); resolve(true); };
    const abort = () => {
      const index = waiters.indexOf(grant);
      if (index >= 0) waiters.splice(index,1);
      signal?.removeEventListener('abort',abort);
      resolve(false);
    };
    waiters.push(grant);
    signal?.addEventListener('abort',abort,{once:true});
    if (signal?.aborted) abort();
  });
}
function release() {
  const next = waiters.shift();
  if (next) next(); else active--;
}
const tail = text => text.length > MAX_TEXT ? '[truncated; full output on disk]\n' + text.slice(-MAX_TEXT) : text;

/** Explicit override is a bare pi/omp name or absolute executable named pi/omp. */
export async function selectCLI(env = process.env, argv = process.argv, execPath = process.execPath) {
  const override = env.GREENFIELD_CLI;
  let candidate = override;
  if (override !== undefined && (!override || !['pi','omp'].includes(basename(override)) || (!isAbsolute(override) && !['pi','omp'].includes(override)))) {
    throw new Error('GREENFIELD_CLI must be pi, omp, or an absolute executable named pi/omp');
  }
  let prefixArgs = [];
  if (!candidate) {
    // Bun-compiled hosts expose their actual binary in execPath.
    const binary = [execPath, argv[1]].find(value => value && /(?:^|\/)(?:omp|pi)(?:\.exe)?$/.test(value));
    if (binary) candidate = binary;
    else {
      const script = argv[1];
      const npmHost = typeof script === 'string' && script.match(/\/(?:@([^/]+)\/)?pi-coding-agent\/(?:dist\/(?:bundle\/)?|src\/)?cli\.(?:m?js|ts)$/);
      if (!npmHost || !isAbsolute(script)) throw new Error('Cannot detect Pi/OMP host; set GREENFIELD_CLI to pi or omp');
      await access(script,constants.R_OK);
      prefixArgs = [script];
      await access(execPath,constants.X_OK);
      return {host:npmHost[1] === 'oh-my-pi' ? 'omp' : 'pi',executable:execPath,prefixArgs};
    }
  }
  const host = basename(candidate).startsWith('omp') ? 'omp' : 'pi';
  if (!isAbsolute(candidate)) {
    const paths = (env.PATH || '').split(':');
    candidate = undefined;
    for (const directory of paths) {
      if (!isAbsolute(directory)) continue;
      const path = join(directory, host);
      try { await access(path, constants.X_OK); candidate = path; break; } catch {}
    }
    if (!candidate) throw new Error(`Cannot find executable ${host}`);
  }
  await access(candidate, constants.X_OK);
  if (!(await lstat(await realpath(candidate))).isFile()) throw new Error('CLI is not a regular executable');
  return {host, executable:candidate, prefixArgs};
}

function validateOptionValue(value,name) {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim() || value.startsWith('-') || /[\x00-\x1f\x7f]/.test(value) || value.length > 500) throw new Error(`Invalid ${name}`);
}

async function secureDirectory(path) {
  try {
    const stat = await lstat(path);
    if (!stat.isDirectory() || stat.isSymbolicLink() || await realpath(path) !== path) throw new Error('Workflow storage must not traverse symlinks');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // Validate parents before mkdir, so an existing symlink cannot cause even
    // directory creation outside this workspace before validation rejects it.
    await secureDirectory(dirname(path));
    try { await mkdir(path,{mode:0o700}); } catch (mkdirError) { if (mkdirError.code !== 'EEXIST') throw mkdirError; }
    await secureDirectory(path);
  }
}
async function saveReceipt(path, receipt) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(receipt, null, 2) + '\n', {mode:0o600,flag:'wx'});
  await rename(temporary,path);
}
async function sessionFile(directory, name) {
  if (typeof name !== 'string' || basename(name) !== name || !name.endsWith('.jsonl')) throw new Error('Invalid session receipt');
  const path = join(directory,name);
  if (await realpath(path) !== path || !(await lstat(path)).isFile()) throw new Error('Invalid session receipt path');
  return path;
}

const BUILTIN_TOOLS = new Set(['read','bash','edit','write','grep','find','ls','glob']);
async function trustedFile(path, label) {
  if (typeof path !== 'string' || !isAbsolute(path) || resolve(path) !== path) throw new Error(`${label} must be an absolute normalized path`);
  if (await realpath(path) !== path) throw new Error(`${label} must not traverse symlinks`);
  if (!(await lstat(path)).isFile()) throw new Error(`${label} must be a regular file`);
  return await readFile(path);
}
async function loadPolicy(path, packageRoot, parentToolNames) {
  const content = await trustedFile(path,'Worker policy');
  const policy = JSON.parse(content.toString('utf8'));
  if (policy?.version !== 1 || policy.acknowledgedPolicyBoundary !== true || !Array.isArray(policy.tools) || !policy.tools.length || policy.tools.some(name=>!BUILTIN_TOOLS.has(name)) || !Array.isArray(policy.extensions)) throw new Error('Invalid worker policy: version 1 and acknowledgedPolicyBoundary:true required; parent policies are NOT inherited; specify nonempty builtin tools and trusted extensions');
  const forbidden = [
    ...['extensions/workflows.ts','plugin/.pi/extensions/greenfield.ts','runtime/workers.mjs'].map(path=>join(packageRoot,path)),
    fileURLToPath(new URL('../extensions/workflows.ts',import.meta.url)),
    fileURLToPath(new URL('../plugin/.pi/extensions/greenfield.ts',import.meta.url)),
    fileURLToPath(import.meta.url),
  ];
  for (const extension of policy.extensions) {
    if (forbidden.includes(extension)) throw new Error('Worker policy extension cannot load the workflow runtime entry');
    await trustedFile(extension,'Worker policy extension');
  }
  if (parentToolNames !== undefined && (!Array.isArray(parentToolNames) || parentToolNames.some(name=>typeof name !== 'string'))) throw new Error('Invalid parent active tools');
  const tools = [...new Set(policy.tools)].filter(name=>parentToolNames === undefined || parentToolNames.includes(name));
  if (!tools.length) throw new Error('Worker policy has no tools authorized by the parent');
  return {tools,extensions:[...new Set(policy.extensions)],hash:createHash('sha256').update(content).digest('hex')};
}

export function createWorkerRuntime({packageRoot, env = process.env, argv = process.argv, execPath = process.execPath, logWriteSync = writeSync}) {
  packageRoot = resolve(packageRoot);
  return {async run(params, ctx, signal) {
    if (!Array.isArray(params?.tasks) || !params.tasks.length || params.tasks.length > 32) throw new Error('tasks must contain 1–32 entries');
    const timeout = params.timeoutSeconds ?? 900;
    if (typeof timeout !== 'number' || !Number.isFinite(timeout) || timeout < 0.05 || timeout > 86400) throw new Error('timeoutSeconds must be 0.05–86400');
    for (const task of params.tasks) {
      if (!task || typeof task.role !== 'string' || !task.role.trim() || task.role.length > 120 || typeof task.task !== 'string' || !task.task.trim() || task.task.length > 200_000) throw new Error('Each task requires a role (1–120 chars) and task (1–200000 chars)');
      if (task.model != null) validateOptionValue(task.model,'model');
      if (task.resume != null && (typeof task.resume !== 'string' || !HANDLE.test(task.resume))) throw new Error('Invalid resume handle');
    }
    if (!env.GREENFIELD_WORKER_POLICY) throw new Error('GREENFIELD_WORKER_POLICY is required: parent policies are NOT inherited; explicitly acknowledge the worker policy boundary');
    const policy = await loadPolicy(env.GREENFIELD_WORKER_POLICY,packageRoot,ctx.parentToolNames);
    const cli = await selectCLI(env,argv,execPath);
    const cwd = await realpath(ctx.cwd);
    const root = join(cwd,'.greenfield','runs');
    await secureDirectory(root);
    // Validate all resumes before any process starts, including role and host binding.
    const prepared = await Promise.all(params.tasks.map(async task => {
      const handle = task.resume || `gf_${randomUUID()}`;
      const dir = join(root,handle);
      let previous;
      if (task.resume) {
        if (await realpath(dir) !== dir) throw new Error('Invalid resume handle storage');
        const receiptPath = join(dir,'receipt.json');
        if (await realpath(receiptPath) !== receiptPath) throw new Error('Invalid resume receipt');
        previous = JSON.parse(await readFile(receiptPath,'utf8'));
        if (previous.handle !== handle || previous.cwd !== cwd || previous.host !== cli.host) throw new Error('Resume handle does not match workspace/host');
        if (previous.policyHash !== policy.hash) throw new Error('Worker policy changed; cannot resume');
        if (previous.role !== task.role) throw new Error('Resume role must match the original implementer role');
        if (!previous.session) throw new Error('Resume handle has no persisted session');
        await sessionFile(join(dir,'sessions'), previous.session);
      }
      const model = task.model || (previous ? previous.model : ctx.model?.id);
      const provider = task.model ? undefined : previous ? previous.provider : ctx.model?.provider;
      if (model !== undefined) validateOptionValue(model,'model');
      if (provider !== undefined) validateOptionValue(provider,'provider');
      return {task,handle,dir,previous,model,provider};
    }));
    if (new Set(prepared.map(p => p.handle)).size !== prepared.length) throw new Error('Duplicate resume handle in batch');
    if (prepared.some(p => activeHandles.has(p.handle))) throw new Error('Resume handle is already running');
    prepared.forEach(p => activeHandles.add(p.handle));
    try {
      const outcomes = await Promise.allSettled(prepared.map(async item => {
        const acquired = await acquire(signal);
        try { return await execute(item); } finally { if (acquired) release(); }
      }));
      const rejected = outcomes.find(outcome=>outcome.status==='rejected');
      if (rejected) throw rejected.reason;
      return outcomes.map(outcome=>outcome.value);
    } finally { prepared.forEach(p => activeHandles.delete(p.handle)); }

    async function execute({task,handle,dir,previous,model,provider}) {
      await secureDirectory(dir);
      const sessions = join(dir,'sessions');
      await secureDirectory(sessions);
      const attempt = join(dir,randomUUID());
      await secureDirectory(attempt);
      const stdout = join(attempt,'stdout.jsonl'), stderr = join(attempt,'stderr.log');
      const latestReceipt = join(dir,'receipt.json');
      const receiptPath = join(attempt,'receipt.json');
      const args = ['--mode','json','--print','--no-extensions','--no-context-files','--no-skills','--skill',join(packageRoot,'plugin','skills'),'--session-dir',sessions];
      args.push('--tools',policy.tools.join(','));
      for (const extension of policy.extensions) args.push('-e',extension);
      if (cli.host === 'pi') args.push('--no-prompt-templates','--no-themes','--no-mcp');
      else args.push('--no-rules','--no-title','--no-lsp');
      if (previous) args.push(cli.host === 'pi' ? '--session' : '--resume', await sessionFile(sessions,previous.session));
      else args.push('--session-id',randomUUID());
      if (model) { if (provider) args.push('--provider',provider); args.push('--model',model); }
      // Both host CLIs accept @text files, including in JSON print mode.
      // Only this fixed private path is parsed as argv; task bytes stay literal.
      const prompt = join(attempt,'task.md');
      await writeFile(prompt,`You are the workflow worker with role: ${task.role}\nUse the explicitly loaded package skills when relevant. Do not launch recursive workflow workers.\n\nTask (literal):\n${task.task}`,{mode:0o600,flag:'wx'});
      args.push('--',`@${prompt}`);
      const receipt = {version:1,policyHash:policy.hash,tools:policy.tools,handle,role:task.role,cwd,host:cli.host,model,provider,status:'running',startedAt:new Date().toISOString(),stdout,stderr,session:previous?.session};
      await saveReceipt(receiptPath,receipt);
      await saveReceipt(latestReceipt,receipt);
      let text = '', failure, exitCode = null, terminated;
      if (signal?.aborted) {
        terminated = 'cancelled';
        await writeFile(stdout,'',{mode:0o600,flag:'wx'});
        await writeFile(stderr,'',{mode:0o600,flag:'wx'});
      } else {
        const outfd = openSync(stdout,'wx',0o600), errfd = openSync(stderr,'wx',0o600);
        try {
          await new Promise(resolve => {
            const child = spawn(cli.executable,[...cli.prefixArgs,...args],{cwd,env,shell:false,detached:process.platform!=='win32',stdio:['ignore','pipe',errfd]});
            const decoder = new StringDecoder('utf8');
            let pending = '', pendingBytes = 0, skipping = false, killDone = Promise.resolve(), settled = false, runError = false;
            const accept = line => {
              try {
                const event = JSON.parse(line);
                if (isRunFailure(event)) { runError = true; text = ''; failure = 'Child reported a run error'; }
                if (runError) return;
                if (startsAssistantTurn(event)) { text = ''; failure = 'No usable assistant completion'; }
                if (event.type === 'message_end' && event.message?.role === 'assistant' || event.type === 'agent_end' && event.messages?.some(m=>m.role==='assistant')) {
                  try { text = tail(parseCompletion(line)); failure = undefined; }
                  catch { text = ''; failure = 'No usable assistant completion'; }
                }
              } catch {}
            };
            const stop = reason => {
              if (settled || terminated) return;
              terminated = reason;
              const kill = sig => { try { process.kill(process.platform === 'win32' ? child.pid : -child.pid,sig); } catch {} };
              kill('SIGTERM');
              killDone = new Promise(done => setTimeout(()=>{kill('SIGKILL'); done();},750));
            };
            const abort = ()=>stop('cancelled');
            const timer = setTimeout(()=>stop('blocked'),timeout*1000);
            signal?.addEventListener('abort',abort,{once:true});
            if (signal?.aborted) abort();
            child.stdout.on('data',chunk=> {
              if (terminated) return;
              // Log raw bytes without buffering full runs in memory.
              try { writeRaw(chunk); }
              catch { runError = true; text = ''; failure = 'Worker stdout log write failed'; stop('failure'); return; }
              for (const part of decoder.write(chunk).split(/(?<=\n)/)) {
                if (!skipping) { pending += part; pendingBytes += Buffer.byteLength(part,'utf8'); }
                if (pendingBytes > MAX_EVENT) {
                  pending = ''; pendingBytes = 0; skipping = true; runError = true;
                  text = ''; failure = 'Child JSON event exceeds the 8 MiB parser limit; full output remains on disk';
                }
                if (part.endsWith('\n')) { if (!skipping) accept(pending); pending = ''; pendingBytes = 0; skipping = false; }
              }
            });
            function finish() {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              signal?.removeEventListener('abort',abort);
              pending += decoder.end();
              if (!skipping && pending.trim()) accept(pending);
              killDone.then(resolve);
            }
            child.on('error',()=>{failure='Child CLI failed to start'; finish();});
            child.on('close',code=>{exitCode=code; finish();});
          });
        } catch {
          failure = 'Child CLI failed to start or execute';
          text = '';
        } finally { closeSync(outfd); closeSync(errfd); }
        function writeRaw(chunk) { writeSyncSafe(outfd,chunk,logWriteSync); }
      }
      if (!terminated && (exitCode !== 0 || !text)) failure ||= exitCode !== 0 ? `Child exited unsuccessfully (${exitCode})` : 'No usable assistant completion';
      if (terminated) { text = ''; failure = terminated === 'blocked' ? 'Worker timed out' : terminated === 'cancelled' ? 'Worker cancelled' : failure; }
      if (failure) text = '';
      try {
        const names = (await readdir(sessions)).filter(name=>name.endsWith('.jsonl'));
        const name = previous?.session || (names.length === 1 ? names[0] : undefined);
        if (name) { await sessionFile(sessions,name); receipt.session = name; }
      } catch { failure = 'Invalid persisted child session'; text = ''; }
      if (!receipt.session && !terminated && !failure) { failure = 'Child did not persist a resumable session'; text = ''; }
      Object.assign(receipt,{status:terminated || (failure?'failure':'success'),finishedAt:new Date().toISOString(),exitCode,error:failure});
      await saveReceipt(receiptPath,receipt);
      await saveReceipt(latestReceipt,receipt);
      return {role:task.role,status:receipt.status,text:tail(text),error:failure,resume:receipt.session?handle:undefined,receipt:receiptPath,stdout,stderr,exitCode};
    }
  }};
}

// Synchronous writes preserve exact event ordering and avoid an unbounded log queue.
function writeSyncSafe(fd,chunk,writer) {
  let offset = 0;
  while (offset < chunk.length) {
    const written = writer(fd,chunk,offset,chunk.length-offset);
    if (!Number.isInteger(written) || written <= 0 || written > chunk.length-offset) throw new Error('Log writer made no valid progress');
    offset += written;
  }
}

function isRunFailure(event) {
  return event?.type === 'error' || event?.type === 'agent_error' ||
    event?.type === 'agent_settled' && event.aborted === true ||
    event?.type === 'auto_retry_end' && event.success === false;
}
function startsAssistantTurn(event) {
  return event?.type === 'agent_start' || event?.type === 'turn_start' ||
    event?.type === 'message_start' && event.message?.role === 'assistant';
}

// Shared Pi / OMP runtime. No host SDK imports are required.
export function parseCompletion(jsonl) {
  let last;
  for (const line of jsonl.split('\n')) {
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    if (isRunFailure(event)) throw new Error('No usable assistant completion: run error');
    if (startsAssistantTurn(event)) last = undefined;
    if (event.type === 'message_end' && event.message?.role === 'assistant') last = event.message;
    if (event.type === 'agent_end' && Array.isArray(event.messages)) {
      const messages = event.messages.filter(m => m.role === 'assistant');
      if (messages.length) last = messages.at(-1);
    }
  }
  const text = Array.isArray(last?.content) ? last.content.filter(p => p.type === 'text' && typeof p.text === 'string').map(p => p.text).join('\n') : '';
  if (!text.trim() || !['stop','end_turn'].includes(last?.stopReason)) throw new Error('No usable assistant completion');
  return text;
}