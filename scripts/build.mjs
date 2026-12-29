import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { convertGreenfield } from './convert-greenfield.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const recorded = await readFile(join(root,'plugin/references/greenfield/source.json'),'utf8').then(JSON.parse).catch(() => undefined);
// Only generated conversion assets are replaced; canonical upstream files stay untouched.
await rm(join(root,'plugin/skills'),{recursive:true,force:true});
await rm(join(root,'plugin/references/greenfield'),{recursive:true,force:true});
const source = await convertGreenfield(root, {recorded});
await mkdir(join(root,'plugin/skills/using-greenfield'),{recursive:true});
await cp(join(root,'instructions/using-greenfield.md'),join(root,'plugin/skills/using-greenfield/SKILL.md'));
console.log(`Built ${source.skills.length} Greenfield source skills/entries plus standalone bootstrap from canonical root inputs.`);
