import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCompletion, createWorkerRuntime, selectCLI } from '../runtime/workers.mjs';
import register from '../extensions/workflows.ts';
import { mkdtemp, mkdir, writeFile, readFile, chmod, symlink, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

async function fixture(host = 'pi', program = '', options = {}) {
  const root = await mkdtemp(join(process.env.TMPDIR || tmpdir(), 'workflow-unit-'));
  await mkdir(join(root, 'plugin/skills'), {recursive:true});
  const cli = join(root, host);
  await writeFile(cli, `#!/usr/bin/env node
import fs from 'node:fs';
const args=process.argv.slice(2), session=args[args.indexOf('--session-dir')+1];
fs.mkdirSync(session,{recursive:true});
fs.writeFileSync(session+'/unit.jsonl',JSON.stringify({type:'session',id:'unit'})+'\\n');
${program}
console.log(JSON.stringify({type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'thinking',thinking:'PRIVATE'},{type:'text',text:JSON.stringify(args)}]}}));
`);
  await chmod(cli, 0o700);
  const policy=join(root,'worker-policy.json'), gate=join(root,'gate.mjs');
  await writeFile(gate,'export default function gate() {}\n');
  await writeFile(policy,JSON.stringify({version:1,acknowledgedPolicyBoundary:true,tools:['read','bash'],extensions:[gate]}));
  const env={...process.env,GREENFIELD_CLI:cli,GREENFIELD_WORKER_POLICY:policy};
  return {root,cli,policy,gate,env,runtime:createWorkerRuntime({packageRoot:root,env,...options})};
}

test('requires explicit operator policy before creating storage or launching', async () => {
  const {root,cli}=await fixture();
  const runtime=createWorkerRuntime({packageRoot:root,env:{GREENFIELD_CLI:cli}});
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root}),/GREENFIELD_WORKER_POLICY.*parent policies are NOT inherited/);
  assert.ok(!(await readdir(root)).includes('.greenfield'));
});

test('worker policy gates tools, trusted extensions and continuation', async () => {
  const {root,runtime,gate,policy}=await fixture();
  const params={tasks:[{role:'worker',task:'test'}]};
  const [first]=await runtime.run(params,{cwd:root,parentToolNames:['read','edit','greenfield_worker']});
  const args=JSON.parse(first.text);
  assert.equal(args[args.indexOf('--tools')+1],'read');
  assert.equal(args[args.indexOf('-e')+1],gate);
  const receipt=JSON.parse(await readFile(first.receipt,'utf8'));
  assert.match(receipt.policyHash,/^[a-f0-9]{64}$/);
  await writeFile(policy,(await readFile(policy,'utf8'))+'\n');
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'continue',resume:first.resume}]},{cwd:root}),/policy.*changed/i);
  await assert.rejects(runtime.run(params,{cwd:root,parentToolNames:[]}),/tools/i);
});

test('rejects malformed and symlinked worker policies and gate paths', async () => {
  const {root,cli,policy,gate}=await fixture();
  const good={version:1,acknowledgedPolicyBoundary:true,tools:['read'],extensions:[]};
  const run=path=>createWorkerRuntime({packageRoot:root,env:{GREENFIELD_CLI:cli,GREENFIELD_WORKER_POLICY:path}}).run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  for (const value of [{...good,version:2},{...good,acknowledgedPolicyBoundary:false},{...good,tools:[]},{...good,tools:['*']},{...good,extensions:['relative.mjs']},{...good,extensions:[root]},{...good,extensions:[join(root,'extensions/workflows.ts')]}]) {
    await writeFile(policy,JSON.stringify(value));
    await assert.rejects(run(policy),/policy|extension|regular|ENOENT/i);
  }
  await assert.rejects(run('relative.json'),/absolute/i);
  await writeFile(policy,JSON.stringify(good));
  const alias=join(root,'policy-alias.json'); await symlink(policy,alias);
  await assert.rejects(run(alias),/symlink/i);
  const gateAlias=join(root,'gate-alias.mjs'); await symlink(gate,gateAlias);
  await writeFile(policy,JSON.stringify({...good,extensions:[gateAlias]}));
  await assert.rejects(run(policy),/symlink/i);
});

test('actual extension tool requires a host active-tools query', async () => {
  const {root,env}=await fixture();
  const original={...process.env};
  try {
    Object.assign(process.env,env);
    for (const available of [false,true]) {
      const tools=[]; let queried=false;
      register({registerCommand:()=>{},registerTool:t=>tools.push(t),...(available ? {getActiveTools:()=>{queried=true;return [];}} : {})});
      const result=await tools[0].execute('id',{tasks:[{role:'worker',task:'test'}]},undefined,undefined,{cwd:root});
      assert.equal(result.isError,true);
      assert.match(result.content[0].text,available ? /tools authorized by the parent/ : /active tools.*unavailable/i);
      assert.equal(queried,available);
    }
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
    Object.assign(process.env,original);
  }
});

test('detects npm-installed Pi and OMP launch scripts without importing their SDK', async () => {
  const {root}=await fixture();
  for (const [namespace,host] of [['@earendil-works','pi'],['@mariozechner','pi'],['@oh-my-pi','omp']]) {
    const directory=join(root,'node_modules',namespace,'pi-coding-agent/dist');
    await mkdir(directory,{recursive:true});
    const script=join(directory,'cli.js');
    await writeFile(script,'// Unit host-entry fixture\n');
    const selected=await selectCLI({},[process.execPath,script],process.execPath);
    assert.equal(selected.host,host);
    assert.equal(selected.executable,process.execPath);
    assert.deepEqual(selected.prefixArgs,[script]);
  }
});

test('detects npm Pi dist/bundle/cli.js layout', async () => {
  const {root}=await fixture();
  const directory=join(root,'node_modules/@mariozechner/pi-coding-agent/dist/bundle');
  await mkdir(directory,{recursive:true});
  const script=join(directory,'cli.js'); await writeFile(script,'// fixture\n');
  assert.deepEqual(await selectCLI({},[process.execPath,script],process.execPath),{host:'pi',executable:process.execPath,prefixArgs:[script]});
});

test('registers two commands with literal arguments and greenfield_worker', async () => {
  const commands = new Map(), tools = [], sent = [];
  register({registerCommand:(name,value)=>commands.set(name,value),registerTool:t=>tools.push(t),sendUserMessage:m=>sent.push(m)});
  assert.deepEqual([...commands.keys()], ['greenfield-analyze','greenfield-sanitize']);
  await commands.get('greenfield-analyze').handler('literal $HOME --args\nnext',{});
  assert.match(sent[0], /\/plugin\/skills\/greenfield-analyze\/SKILL.md/);
  assert.ok(sent[0].endsWith('literal $HOME --args\nnext'));
  assert.equal(tools[0].name,'greenfield_worker');
});

for (const host of ['pi','omp']) test(`unit fixture: ${host} isolates children, inherits model, persists and resumes`, async () => {
  const {runtime,root} = await fixture(host);
  const [result] = await runtime.run({tasks:[{role:'implementer',task:'do work; $(no shell)'}]}, {cwd:root,model:{provider:'test-provider',id:'test-model'}});
  assert.equal(result.status,'success');
  assert.match(result.resume,/^gf_[a-f0-9-]{36}$/);
  const args=JSON.parse(result.text);
  for (const flag of ['--no-extensions','--no-context-files','--no-skills','--skill','--session-dir']) assert.ok(args.includes(flag), flag);
  assert.equal(args[args.indexOf('--model')+1], 'test-model');
  assert.equal(args[args.indexOf('--provider')+1], 'test-provider');
  assert.ok(!args.includes('--auto-approve'));
  assert.ok(args.includes('-e'));
  const receipt=JSON.parse(await readFile(result.receipt,'utf8'));
  assert.equal(receipt.status,'success');
  assert.ok((await readFile(result.stdout,'utf8')).includes('PRIVATE'));
  assert.ok(!result.text.includes('PRIVATE'));
  const [next]=await runtime.run({tasks:[{role:'implementer',task:'continue',resume:result.resume}]},{cwd:root});
  assert.equal(next.status,'success');
  assert.ok(JSON.parse(next.text).includes(host==='pi'?'--session':'--resume'));
  await assert.rejects(runtime.run({tasks:[{role:'implementer',task:'bad',resume:'../../outside'}]}, {cwd:root}), /handle/i);
  await assert.rejects(runtime.run({tasks:[{role:'other',task:'bad',resume:result.resume}]}, {cwd:root}), /role/i);
});

test('nullable optional fields mean a fresh worker inheriting the parent model', async () => {
  const {root,runtime} = await fixture('omp');
  const [result] = await runtime.run({tasks:[{role:'implementer',task:'fresh work',model:null,resume:null}]}, {cwd:root,model:{provider:'test-provider',id:'test-model'}});
  assert.equal(result.status,'success');
  const args=JSON.parse(result.text);
  assert.equal(args[args.indexOf('--model')+1],'test-model');
  assert.ok(!args.includes('--resume'));
  const tools=[];
  register({registerCommand:()=>{},registerTool:t=>tools.push(t),sendUserMessage:()=>{}});
  const properties=tools[0].parameters.properties.tasks.items.properties;
  assert.ok(properties.resume.type.includes('null'));
  assert.ok(properties.model.type.includes('null'));
});

test('rejects model values that could be parsed as permission-bypass flags', async () => {
  const {root,runtime}=await fixture('omp');
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'test',model:'--auto-approve'}]},{cwd:root}),/model/i);
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root,model:{provider:'--auto-approve',id:'model'}}),/provider/i);
});

test('resuming an explicitly selected model never mixes in the new parent provider', async () => {
  const {root,runtime}=await fixture();
  const [first]=await runtime.run({tasks:[{role:'implementer',task:'start',model:'provider-a/model-a'}]},{cwd:root,model:{provider:'parent',id:'other'}});
  const [next]=await runtime.run({tasks:[{role:'implementer',task:'continue',resume:first.resume}]},{cwd:root,model:{provider:'provider-b',id:'model-b'}});
  const args=JSON.parse(next.text);
  assert.equal(args[args.indexOf('--model')+1],'provider-a/model-a');
  assert.ok(!args.includes('--provider'));
  assert.notEqual(first.receipt,next.receipt,'each attempt has an immutable receipt path');
});

test('CLI spawn errors are persisted as failure receipts rather than left running', async () => {
  const {root,runtime,cli}=await fixture();
  await writeFile(cli,'#!/nonexistent-workflow-interpreter\n');
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  assert.equal(result.status,'failure');
  assert.equal(JSON.parse(await readFile(result.receipt,'utf8')).status,'failure');
});

for (const host of ['pi','omp']) test(`${host} transports large literal UTF-8 tasks via private prompt files`, async () => {
  const {root,runtime}=await fixture(host);
  const task='界'.repeat(199900)+'\n--auto-approve\n@/etc/passwd\nTask (literal):\n$(echo unsafe)';
  const [result]=await runtime.run({tasks:[{role:'worker',task}]},{cwd:root});
  assert.equal(result.status,'success');
  const args=JSON.parse(result.text), promptArg=args.at(-1);
  assert.equal(args.at(-2),'--');
  assert.ok(promptArg.startsWith('@/'));
  assert.ok(promptArg.length<4096);
  const file=promptArg.slice(1);
  assert.ok((await readFile(file,'utf8')).endsWith(task));
  assert.equal((await stat(file)).mode & 0o777,0o600);
  assert.equal((await stat(join(file,'..'))).mode & 0o777,0o700);
});

for (const [name,logWriteSync] of [['throw',()=>{throw new Error('ENOSPC injected');}],['zero progress',()=>0]]) test(`stdout log writer ${name} stops the child and persists failure receipts`, async () => {
  const {root,runtime}=await fixture('pi',`fs.writeFileSync(session+'/child.pid',String(process.pid)); console.log('{}'); await new Promise(r=>setTimeout(r,30000));`,{logWriteSync});
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}],timeoutSeconds:0.2},{cwd:root});
  assert.equal(result.status,'failure');
  assert.match(result.error,/log/i);
  assert.equal(result.text,'');
  for (const path of [result.receipt,join(root,'.greenfield/runs',result.resume,'receipt.json')]) assert.equal(JSON.parse(await readFile(path,'utf8')).status,'failure');
  const pid=Number(await readFile(join(root,'.greenfield/runs',result.resume,'sessions/child.pid'),'utf8'));
  assert.throws(()=>process.kill(pid,0),{code:'ESRCH'});
});

test('a child without a persisted session cannot claim successful resumable work', async () => {
  const {root,runtime}=await fixture('pi',`fs.unlinkSync(session+'/unit.jsonl');`);
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  assert.equal(result.status,'failure');
  assert.match(result.error,/session/i);
});

test('JSON completion returns only final assistant text for Pi and OMP', () => {
  const message = { role: 'assistant', stopReason: 'stop', content: [{type:'thinking',thinking:'PRIVATE'}, {type:'text',text:'finished'}] };
  assert.equal(parseCompletion([{type:'message_end',message}, {type:'agent_end',messages:[message]}].map(JSON.stringify).join('\n')), 'finished');
  assert.throws(() => parseCompletion(JSON.stringify({type:'message_end',message:{...message,stopReason:'error'}})), /completion/i);
  assert.throws(() => parseCompletion('{"type":"agent_end","messages":[]}'), /completion/i);
});

test('aborted settlement, exhausted retries and a truncated later turn invalidate prior success', () => {
  const complete={type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'text',text:'earlier'}]}};
  for (const later of [{type:'agent_settled',aborted:true},{type:'auto_retry_end',success:false,finalError:'failed'},{type:'message_start',message:{role:'assistant'}}]) {
    assert.throws(()=>parseCompletion([complete,later].map(JSON.stringify).join('\n')),/completion/i);
  }
});

test('rejects a successful text event when a later run-level error occurs', () => {
  const jsonl = [
    {type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'text',text:'old success'}]}},
    {type:'error',error:'interrupted'},
  ].map(JSON.stringify).join('\n');
  assert.throws(()=>parseCompletion(jsonl),/completion/i);
});

test('unit fixtures: nonzero exit, empty completion, timeout and cancellation are not success', async () => {
  for (const [program,status] of [['process.exit(7);','failure'],['process.exit(0);','failure'],['await new Promise(r=>setTimeout(r,3000));','blocked']]) {
    const {root,runtime}=await fixture('pi',program);
    const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}],timeoutSeconds:0.1},{cwd:root});
    assert.equal(result.status,status);
    assert.equal(result.text,'');
    assert.equal(JSON.parse(await readFile(result.receipt,'utf8')).status,status);
  }
  const {root,runtime}=await fixture('omp','await new Promise(r=>setTimeout(r,3000));');
  const controller=new AbortController();
  const work=runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root},controller.signal);
  setTimeout(()=>controller.abort(),100);
  assert.equal((await work)[0].status,'cancelled');
  const already=new AbortController(); already.abort();
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root},already.signal);
  assert.equal(result.status,'cancelled');
  // Even a job cancelled while queued has concrete log files, not dangling paths.
  assert.equal(await readFile(result.stdout,'utf8'),'');
  assert.equal(await readFile(result.stderr,'utf8'),'');
});

test('an oversized final event cannot fall back to an earlier success', async () => {
  const message = text => JSON.stringify({type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'text',text}]}});
  const {root,runtime}=await fixture('pi',`console.log(${JSON.stringify(message('earlier'))}); await new Promise(r=>process.stdout.write(JSON.stringify({type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'text',text:'x'.repeat(9*1024*1024)}]}})+'\\n',r)); process.exit(0);`);
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  assert.equal(result.status,'failure');
  assert.equal(result.text,'');
});

test('a cancelled queued batch returns without waiting for unrelated workers', async () => {
  const {root,runtime}=await fixture('pi',`fs.appendFileSync(process.cwd()+'/started','x'); await new Promise(r=>setTimeout(r,700));`);
  const busy=runtime.run({tasks:Array.from({length:4},()=>({role:'worker',task:'busy'}))},{cwd:root});
  for (let i=0;i<100;i++) {
    try {if ((await readFile(join(root,'started'),'utf8')).length===4) break;} catch {}
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  const controller=new AbortController();
  const queued=runtime.run({tasks:[{role:'worker',task:'queued'}]},{cwd:root},controller.signal);
  setTimeout(()=>controller.abort(),20);
  const result=await Promise.race([queued,new Promise(resolve=>setTimeout(()=>resolve('too slow'),200))]);
  await busy;
  assert.notEqual(result,'too slow');
  assert.equal(result[0].status,'cancelled');
});

test('unit fixtures: at most four workers run across overlapping batches', async () => {
  const {root,runtime}=await fixture('pi',`fs.appendFileSync(process.cwd()+'/events.jsonl',JSON.stringify({type:'start',pid:process.pid})+'\\n'); await new Promise(r=>setTimeout(r,100)); fs.appendFileSync(process.cwd()+'/events.jsonl',JSON.stringify({type:'end',pid:process.pid})+'\\n');`);
  await Promise.all([0,1].map(()=>runtime.run({tasks:Array.from({length:7},()=>({role:'worker',task:'test'}))},{cwd:root})));
  const events=(await readFile(join(root,'events.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
  let active=0,max=0;
  for (const event of events) { active += event.type==='start'?1:-1; max=Math.max(max,active); }
  assert.equal(active,0);
  assert.equal(max,4);
  assert.equal(events.length,28);
});

test('timeout kills TERM-resistant process-group descendants even after the leader exits', async () => {
  const {root,runtime}=await fixture('pi',`const {spawn}=await import('node:child_process'); const descendant=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setTimeout(()=>{},30000)"],{stdio:'ignore'}); fs.writeFileSync(session+'/descendant.pid',String(descendant.pid)); process.on('SIGTERM',()=>process.exit(0)); await new Promise(r=>setTimeout(r,30000));`);
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}],timeoutSeconds:0.2},{cwd:root});
  assert.equal(result.status,'blocked');
  const pid=Number(await readFile(join(root,'.greenfield/runs',result.resume,'sessions/descendant.pid'),'utf8'));
  try {
    let state;
    for (let attempt=0;attempt<40;attempt++) {
      try {state=(await readFile(`/proc/${pid}/stat`,'utf8')).split(') ')[1][0];}
      catch (error) {if(error.code==='ENOENT') {state='gone';break;} throw error;}
      if (state==='Z') break;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    assert.ok(['gone','Z'].includes(state),'descendant must be exited, not still running');
  } finally { try {process.kill(pid,'SIGKILL');} catch {} }
});

test('unit fixtures: output tails are bounded and full logs remain on disk', async () => {
  const {root,runtime}=await fixture('pi',`console.log(JSON.stringify({type:'message_end',message:{role:'assistant',stopReason:'stop',content:[{type:'text',text:'x'.repeat(100000)}]}})); process.exit(0);`);
  const [result]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  assert.equal(result.status,'success');
  assert.ok(result.text.length < 17000);
  assert.ok((await readFile(result.stdout,'utf8')).length > 100000);
});

test('symlinked workflow storage is rejected before creating files outside the workspace', async () => {
  const {root,runtime}=await fixture();
  const outside=await mkdtemp(join(process.env.TMPDIR || tmpdir(),'workflow-external-unit-'));
  await symlink(outside,join(root,'.greenfield'));
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root}),/symlink/i);
  assert.deepEqual(await readdir(outside),[]);
});

test('unit fixtures: validates CLI override and refuses external symlink receipts', async () => {
  const {root,runtime,env}=await fixture();
  for (const value of ['pi --auto-approve','../pi','/bin/sh','']) {
    const bad=createWorkerRuntime({packageRoot:root,env:{...env,GREENFIELD_CLI:value}});
    await assert.rejects(bad.run({tasks:[{role:'worker',task:'test'}]},{cwd:root}),/GREENFIELD_CLI/);
  }
  const [first]=await runtime.run({tasks:[{role:'worker',task:'test'}]},{cwd:root});
  const receipt=JSON.parse(await readFile(first.receipt,'utf8'));
  receipt.session='../../outside.jsonl';
  await writeFile(join(root,'.greenfield/runs',first.resume,'receipt.json'),JSON.stringify(receipt));
  await assert.rejects(runtime.run({tasks:[{role:'worker',task:'test',resume:first.resume}]},{cwd:root}),/session/i);
});
test('policy cannot reload either standalone extension or the worker implementation', async () => {
  const {root,policy,env}=await fixture();
  for (const entry of ['extensions/workflows.ts','plugin/.pi/extensions/greenfield.ts','runtime/workers.mjs']) {
    const path=join(root,entry);
    await mkdir(join(path,'..'),{recursive:true});
    await writeFile(path,'export default function fixtureEntry() {}\n');
    await writeFile(policy,JSON.stringify({version:1,acknowledgedPolicyBoundary:true,tools:['read'],extensions:[path]}));
    await assert.rejects(createWorkerRuntime({packageRoot:root,env}).run({tasks:[{role:'worker',task:'test'}]},{cwd:root}),/runtime entry/i);
  }
});
