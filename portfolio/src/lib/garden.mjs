import fs from 'node:fs/promises';
import path from 'node:path';
import { parseDocument, stringify } from 'yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
const parser=unified().use(remarkParse).use(remarkGfm);
const excluded=new Set(['editorial','private','templates','raw','tools','scratch','node_modules']);
const segment=/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const fail=()=>{throw new Error('Garden validation failed; inspect approved notes and dashboard policy locally.');};
export async function stageGarden(source, output){
 source=path.resolve(source);output=path.resolve(output);
 if(source===output||source.startsWith(output+path.sep)||output.startsWith(source+path.sep))fail();
 await fs.rm(output,{recursive:true,force:true});
 if(await fs.realpath(source)!==source)fail();
 const entries=new Map();
 async function walk(dir,rel=''){
  for(const f of await fs.readdir(dir,{withFileTypes:true})){
   if(f.name.startsWith('.')||excluded.has(f.name.toLowerCase()))continue;
   const file=path.join(dir,f.name), id=rel+f.name;
   if(f.isSymbolicLink())fail();
   if(f.isDirectory()){await walk(file,id+'/');continue;}
   if(!f.isFile())continue;
   // Existing dashboard requires explicit owner review before real migration.
   if(/\.(base|canvas)$/i.test(f.name))fail();
   if(!f.name.endsWith('.md'))continue;
   const info=await fs.stat(file);if(info.size>1024*1024)fail();
   const raw=await fs.readFile(file,'utf8');
   const m=raw.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/);
   if(!m){if(raw.startsWith('---'))fail();continue;}
   const doc=parseDocument(m[1],{uniqueKeys:true,strict:true,schema:'core'});
   if(doc.errors.length||doc.warnings.length)fail();
   const d=doc.toJS({maxAliasCount:0});
   if(d?.publish!==true||d.draft===true)continue;
   if(id.slice(0,-3).split('/').some(s=>!segment.test(s)))fail();
   // Only explicitly recognized public fields; other metadata requires review.
   if(Object.keys(d).some(k=>!['title','publish','draft','description','tags'].includes(k)))fail();
   if(typeof d.title!=='string'||!d.title.trim()||d.title.length>200||
     (d.description!==undefined&&typeof d.description!=='string')||
     (d.tags!==undefined&&(!Array.isArray(d.tags)||d.tags.some(t=>typeof t!=='string'||!segment.test(t))))||
     (d.draft!==undefined&&d.draft!==false))fail();
   entries.set(id,{d,body:raw.slice(m[0].length)});
  }
 }
 await walk(source);
 if(!entries.has('index.md'))fail();
 const routes=new Set([...entries.keys()].map(id=>'/vault/'+(id==='index.md'?'':id.slice(0,-3))));
 for(const [id,{body}] of entries){
  visit(parser.parse(body),n=>{
   if(n.type==='html'||n.type==='image'||n.type==='imageReference'||(n.type==='text'&&/\[\[|%%|!\[/.test(n.value)))fail();
   if(['link','definition'].includes(n.type)){
    const u=n.url;
    if(u.startsWith('#')&&/^#[\p{L}\p{N}_-]+$/u.test(u))return;
    if(/^https:\/\//.test(u)){
     const x=new URL(u);if(x.username||x.password||['jandersoncampelo.github.io','jandersoncampelo.dev','www.jandersoncampelo.dev'].includes(x.hostname))fail();return;
    }
    if(!/^[a-zA-Z0-9_./-]+\.md$/.test(u))fail();
    const target=path.posix.normalize(path.posix.join(path.posix.dirname(id),u));
    if(!entries.has(target))fail();
   }
  });
 }
 // No assets, aliases or dashboards are automatically copied. Stage only validated Markdown.
 await fs.mkdir(output,{recursive:true});
 try{
  for(const [id,{d,body}] of entries){const target=path.join(output,id);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,'---\n'+stringify(d,{defaultStringType:'QUOTE_DOUBLE'})+'---\n'+body);}
 }catch(e){await fs.rm(output,{recursive:true,force:true});throw e;}
 return [...routes].sort();
}
