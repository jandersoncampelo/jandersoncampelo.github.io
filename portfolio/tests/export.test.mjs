import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { exportEditorial } from '../src/lib/export-editorial.mjs';
const fixtures=path.resolve('../tests/fixtures');
async function setup(t){
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'editorial-test-'));
 t.after(()=>fs.rm(tmp,{recursive:true,force:true}));
 const source=path.join(tmp,'source'),output=path.join(tmp,'output');
 await fs.cp(fixtures,source,{recursive:true});
 return {source,output};
}
test('only approved notes, no private/draft canaries, empty default',async t=>{
 const opts=await setup(t);
 assert.deepEqual(await exportEditorial({...opts,fixture:true}),{articles:2,projects:1,assets:0});
 const names=await fs.readdir(path.join(opts.output,'articles'));
 assert.deepEqual(names.sort(),['legacy-modernization.md','technical-decision.md']);
 for(const name of names)assert.doesNotMatch(await fs.readFile(path.join(opts.output,'articles',name),'utf8'),/CANARY/);
 assert.equal(JSON.parse(await fs.readFile(path.join(opts.output,'manifest.json'))).fixture,true);
 assert.deepEqual(await exportEditorial({output:opts.output}),{articles:0,projects:0,assets:0});
 assert.deepEqual(await fs.readdir(path.join(opts.output,'articles')),[]);
});
for(const [name,mutate] of Object.entries({
 duplicate:s=>s, 'unknown field':s=>s.replace('type: article','type: article\nsecret: leak'),
 'invalid date':s=>s.replace('2025-01-01','2025-02-30'),
 'private link':s=>s+'\n[private](/vault/private/)\n',
 'wikilink':s=>s+'\n[[private]]\n',
 'raw html':s=>s+'\n<script>alert(1)</script>\n',
 'external image':s=>s+'\n![x](https://example.com/a.png)\n',
 'reference image':s=>s+'\n![x][img]\n\n[img]: https://example.com/a.png\n',
 'unknown relationship':s=>s.replace('migration-lab','unknown'),
 'unsafe mermaid':s=>s.replace('flowchart TD','flowchart TD\n  click A "https://example.com"'),
 'duplicate YAML key':s=>s.replace('publish: true','publish: true\npublish: true'),
 'missing asset':s=>s.replace('type: article','type: article\nassets: [missing.png]\ncover: missing.png'),
 'asset traversal':s=>s.replace('type: article','type: article\nassets: [../secret.png]\ncover: ../secret.png'),
})){
 test('fail closed: '+name,async t=>{
  const opts=await setup(t);await exportEditorial(opts);
  const file=path.join(opts.source,'editorial/articles/modernization.md');
  const raw=await fs.readFile(file,'utf8');
  await fs.writeFile(name==='duplicate'?path.join(path.dirname(file),'duplicate.md'):file,mutate(raw));
  await assert.rejects(exportEditorial(opts));
  await assert.rejects(fs.access(opts.output));
 });
}
test('approved asset is content-addressed; symlink rejected',async t=>{
 const opts=await setup(t);
 const file=path.join(opts.source,'editorial/articles/modernization.md');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j2XQAAAAASUVORK5CYII=','base64');
 const asset=path.join(opts.source,'editorial/assets/pixel.png');
 await fs.mkdir(path.dirname(asset),{recursive:true});await fs.writeFile(asset,png);
 await fs.writeFile(file,(await fs.readFile(file,'utf8')).replace('type: article','type: article\nassets: [pixel.png]')+'\n![Synthetic pixel](../assets/pixel.png)\n');
 assert.equal((await exportEditorial(opts)).assets,1);
 const [id]=await fs.readdir(path.join(opts.output,'assets'));
 assert.match(id,/^[a-f0-9]{64}\.png$/);
 assert.deepEqual(await fs.readFile(path.join(opts.output,'assets',id)),png);
 await fs.unlink(asset);await fs.symlink(file,asset);
 await assert.rejects(exportEditorial(opts));
});
test('garden links require an explicit verified route list',async t=>{
 const opts=await setup(t);
 const file=path.join(opts.source,'editorial/articles/modernization.md');
 await fs.appendFile(file,'\n[Garden note](/vault/public-note)\n');
 await assert.rejects(exportEditorial(opts));
 assert.equal((await exportEditorial({...opts,gardenRoutes:['/vault/public-note']})).articles,2);
});
