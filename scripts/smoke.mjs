import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = ['greenfield-analyze', 'greenfield-sanitize'];
const reports = [];
for (const host of ['pi', 'omp']) {
  const args = ['--mode', 'rpc', '--no-session', '--no-extensions', '--no-context-files', '--no-skills', '--skill', resolve(root, 'plugin/skills'), '-e', resolve(root, 'extensions/workflows.ts'), '-e', resolve(root, 'plugin/.pi/extensions/greenfield.ts')];
  if (host === 'pi') args.push('--offline', '--no-mcp', '--no-prompt-templates');
  else args.push('--no-title', '--no-lsp', '--no-rules');
  const command = host === 'pi' ? 'get_commands' : 'get_available_commands';
  const report = await new Promise((accept, reject) => {
    const child = spawn(host, args, {cwd:root, stdio:['pipe','pipe','pipe']});
    let pending = '', errors = '', response, closing = false;
    const extensionErrors = [];
    const deadline = setTimeout(() => { child.kill('SIGKILL'); reject(new Error(`${host}: registration smoke timed out; ${errors.slice(-1500)}`)); }, 30000);
    child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-16000); });
    child.stdout.on('data', chunk => {
      pending += chunk.toString();
      const lines = pending.split('\n'); pending = lines.pop();
      for (const line of lines) {
        let event; try { event = JSON.parse(line); } catch { continue; }
        if (event.type === 'extension_error') extensionErrors.push(event.error || event);
        if (event.id === 'registration' && event.type === 'response') {
          response = event;
          if (!closing) { closing = true; child.stdin.end(); }
        }
      }
    });
    child.on('error', error => { clearTimeout(deadline); reject(error); });
    child.on('close', code => {
      clearTimeout(deadline);
      try {
        assert.equal(code, 0, `${host}: exited ${code}; ${errors}`);
        assert.equal(extensionErrors.length, 0, `${host}: extension errors ${JSON.stringify(extensionErrors)}`);
        assert.ok(response?.success, `${host}: command inspection failed ${JSON.stringify(response)}; ${errors}`);
        const commands = Array.isArray(response.data) ? response.data : response.data?.commands || response.data?.availableCommands || [];
        const names = commands.map(value => typeof value === 'string' ? value : value.name);
        for (const name of required) assert.ok(names.includes(name), `${host}: missing command ${name}; ${JSON.stringify(response.data).slice(0,3000)}; ${errors}`);
        accept({host, status:'passed', modelRequests:0, commands:required, stderr:errors.trim() || null});
      } catch (error) { reject(error); }
    });
    child.stdin.write(JSON.stringify({id:'registration', type:command}) + '\n');
  });
  reports.push(report);
  console.log(`${host}: real CLI registered ${required.join(', ')}; no model request`);
}
await mkdir(resolve(root, 'docs'), {recursive:true});
await writeFile(resolve(root, 'docs/registration-smoke.json'), JSON.stringify({checkedAt:new Date().toISOString(), reports}, null, 2) + '\n');