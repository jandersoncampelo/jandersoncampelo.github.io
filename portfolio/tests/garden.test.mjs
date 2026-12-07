import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {stageGarden} from '../src/lib/garden.mjs';
import {assemble} from '../../scripts/verify-artifact.mjs';
async function setup(t){const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'garden-'));t.after(()=>fs.rm(tmp,{recursive:true,force:true}));const src=path.join(tmp,'source'),out=path.join(tmp,'stage');await fs.cp('../tests/fixtures/garden',src,{recursive:true});return {tmp,src,out};}
test('only opted-in public notes, editorial and private omitted',async t=>{const {src,out}=await setup(t);assert.deepEqual(await stageGarden(src,out),['/vault/','/vault/public-note']);assert.deepEqual((await fs.readdir(out)).sort(),['index.md','public-note.md']);});
for(const [name,addition] of [['private link','\n[secret](hidden.md)'],['wiki','\n[[hidden]]'],['html','\n<script>x</script>'],['image','\n![asset](image.png)']])test('reject '+name,async t=>{const {src,out}=await setup(t);await stageGarden(src,out);await fs.appendFile(path.join(src,'index.md'),addition);await assert.rejects(stageGarden(src,out));await assert.rejects(fs.access(out));});
test('dashboard blocks staging',async t=>{const {src,out}=await setup(t);await fs.writeFile(path.join(src,'dashboard.base'),'views: []');await assert.rejects(stageGarden(src,out));});
test('artifact assembly rejects collisions and leaks',async t=>{const {tmp}=await setup(t);const a=path.join(tmp,'astro'),q=path.join(tmp,'quartz'),out=path.join(tmp,'dist');for(const d of [a,q]){await fs.mkdir(d);await fs.writeFile(path.join(d,'index.html'),'ok');}await assemble(a,q,out);assert.equal(await fs.readFile(path.join(out,'vault/index.html'),'utf8'),'ok');await fs.mkdir(path.join(a,'vault'));await assert.rejects(assemble(a,q,out));await fs.rm(path.join(a,'vault'),{recursive:true});await fs.writeFile(path.join(q,'index.json'),'GARDEN_PRIVATE_CANARY');await assert.rejects(assemble(a,q,out));});
