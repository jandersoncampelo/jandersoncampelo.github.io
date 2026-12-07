import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseDocument, stringify } from 'yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { visit } from 'unist-util-visit';
import { articleSchema, projectSchema } from './editorial-schema.mjs';

const parser=unified().use(remarkParse).use(remarkGfm).use(remarkStringify);
const MAX=10*1024*1024;
const safeSegment=/^[a-zA-Z0-9][a-zA-Z0-9._ -]*$/;
function fail(reason){throw new Error(reason);}
function assetPath(s){
  if(typeof s!=='string'||s.includes('\\')||s.split('/').some(p=>!safeSegment.test(p)||p==='.'||p==='..')) fail('Invalid asset path');
  return s;
}
async function safeFile(root, rel, max=MAX){
  let p=root;
  for(const part of rel.split('/')){
    p=path.join(p,part);
    const st=await fs.lstat(p);
    if(st.isSymbolicLink()) fail('Symlink rejected');
  }
  const st=await fs.lstat(p);
  if(!st.isFile()||st.size>max) fail('Invalid file or size limit');
  return fs.readFile(p);
}
async function directory(root,rel,optional=false){
  let p=root;
  for(const part of rel.split('/')){
    p=path.join(p,part);
    try{const st=await fs.lstat(p);if(!st.isDirectory()||st.isSymbolicLink())fail('Unsafe directory');}
    catch(e){if(optional&&e.code==='ENOENT')return null;throw e;}
  }
  return p;
}
async function walk(dir,base=''){
  const out=[];
  for(const entry of await fs.readdir(dir,{withFileTypes:true})){
    if(entry.isSymbolicLink())fail('Symlink rejected');
    if(!safeSegment.test(entry.name))continue;
    const rel=base+entry.name;
    if(entry.isDirectory())out.push(...await walk(path.join(dir,entry.name),rel+'/'));
    else if(entry.isFile()&&entry.name.endsWith('.md'))out.push(rel);
  }
  return out.sort();
}
function frontmatter(raw){
  const m=raw.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/);
  if(!m){if(raw.startsWith('---'))fail('Malformed frontmatter');return null;}
  const doc=parseDocument(m[1],{uniqueKeys:true,strict:true,schema:'core'});
  if(doc.errors.length||doc.warnings.length)fail('Invalid YAML frontmatter');
  const data=doc.toJS({maxAliasCount:0});
  if(!data||typeof data!=='object'||Array.isArray(data))fail('Invalid YAML mapping');
  return {data,body:raw.slice(m[0].length)};
}
const hosts=new Set(['jandersoncampelo.github.io','jandersoncampelo.dev','www.jandersoncampelo.dev']);
function internalLink(url,routes){
  if(url.startsWith('#'))return /^#[\p{L}\p{N}_-]+$/u.test(url);
  let u;
  try{u=new URL(url,'https://jandersoncampelo.github.io');}catch{return false;}
  if(u.username||u.password||url.startsWith('//')||url.includes('\\')||url.includes('%')||/[\u0000-\u0020]/.test(url))return false;
  if(!url.startsWith('/')&&!url.startsWith('https:')&&!url.startsWith('mailto:'))return false;
  if(u.protocol==='mailto:')return url.startsWith('mailto:');
  if(u.protocol!=='https:')return false;
  if(hosts.has(u.hostname))return routes.has(u.pathname)&&!u.search;
  return url.startsWith('https://');
}
function checkAsset(bytes,ext){
  const sig=bytes.subarray(0,12);
  if(ext==='png')return sig.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(ext==='jpg'||ext==='jpeg')return sig[0]===255&&sig[1]===216&&sig[2]===255;
  if(ext==='webp')return sig.toString('ascii',0,4)==='RIFF'&&sig.toString('ascii',8,12)==='WEBP';
  if(ext==='pdf')return sig.toString('ascii',0,5)==='%PDF-';
  return false;
}
export async function exportEditorial({source,output,fixture=false,gardenRoutes=[]}){
  // Only caller-controlled dedicated staging directory; never point this at a vault.
  if(source){
    const sourceRoot=path.resolve(source), out=path.resolve(output);
    if(out===sourceRoot||out.startsWith(sourceRoot+path.sep)||sourceRoot.startsWith(out+path.sep))fail('Source and output must be separate');
  }
  await fs.rm(output,{recursive:true,force:true});
  const stage=await fs.mkdtemp(path.join(path.dirname(output),'.editorial-stage-'));
  try{
    if(!Array.isArray(gardenRoutes)||gardenRoutes.some(r=>typeof r!=='string'||!/^\/vault\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(r)))fail('Invalid garden manifest');
    const entries=[], assets=new Map(), routes=new Set(['/','/writing/','/projects/','/about/',...gardenRoutes]);
    if(source){
      const root=path.resolve(source);
      if(await fs.realpath(root)!==root)fail('Unsafe source root');
      for(const collection of ['articles','projects']){
        const dir=await directory(root,'editorial/'+collection,true);
        if(!dir)continue;
        for(const rel of await walk(dir)){
          const item=frontmatter((await safeFile(dir,rel,1024*1024)).toString('utf8'));
          if(!item||item.data.publish!==true||item.data.publication!=='published'||item.data.draft===true)continue;
          const schema=collection==='articles'?articleSchema:projectSchema;
          const parsed=schema.safeParse(item.data);
          if(!parsed.success)fail('Invalid approved editorial metadata');
          const data=parsed.data;
          const route='/'+(collection==='articles'?'writing':'projects')+'/'+data.slug+'/';
          if(routes.has(route))fail('Duplicate slug');
          routes.add(route);entries.push({collection,rel,data,body:item.body,route});
        }
      }
    }
    const articleIds=new Set(entries.filter(e=>e.collection==='articles').map(e=>e.data.slug));
    const projectIds=new Set(entries.filter(e=>e.collection==='projects').map(e=>e.data.slug));
    for(const e of entries){
      const d=e.data;
      if(d.relatedArticleSlugs.some(s=>!articleIds.has(s))||d.projectSlugs?.some(s=>!projectIds.has(s)))fail('Unknown public reference');
      for(const url of [d.repository,d.demo].filter(Boolean))if(!internalLink(url,routes))fail('Unsafe project URL');
      const declared=new Set(d.assets.map(assetPath)), used=new Set();
      const repoAssets=declared.size?await directory(path.resolve(source),'editorial/assets'):null;
      async function copy(rel,image=false){
        assetPath(rel);
        if(!declared.has(rel))fail('Undeclared asset');
        const ext=path.extname(rel).slice(1).toLowerCase();
        if(image&&ext==='pdf')fail('Image must be an image');
        const bytes=await safeFile(repoAssets,rel);
        if(!checkAsset(bytes,ext))fail('Invalid or unsupported asset');
        const id=createHash('sha256').update(bytes).digest('hex')+'.'+ext;
        assets.set(id,bytes);used.add(rel);return '/editorial-assets/'+id;
      }
      const ast=parser.parse(e.body);const nodes=[], imageRefs=new Set();
      visit(ast,n=>{if(n.type==='html')fail('Raw HTML rejected');if(n.type==='text'&&/\[\[|!\[\[/.test(n.value))fail('Wikilink or transclusion rejected');
        if(n.type==='code'&&n.lang==='mermaid'&&(/%%\s*\{|^\s*---|\bclick\s|\b(?:href|callback)\b/im.test(n.value)||n.value.length>12000))fail('Unsafe Mermaid directive');
        if(['link','image','definition'].includes(n.type))nodes.push(n);
        if(n.type==='imageReference')imageRefs.add(n.identifier);
        if((n.type==='image'||n.type==='imageReference')&&!n.alt?.trim())fail('Image alt text required');
      });
      // Explicit definitions are checked even if unused. Relative asset paths are resolved against the note location.
      for(const n of nodes){
        if(n.url.startsWith('../')&&!n.url.includes('%')&&!n.url.includes('\\')){
          const rel=path.posix.normalize(path.posix.join(e.collection,path.posix.dirname(e.rel),n.url));
          if(!rel.startsWith('assets/'))fail('Relative link outside editorial assets');
          n.url=await copy(rel.slice(7),n.type==='image'||imageRefs.has(n.identifier));
        }else if(n.type==='image'||imageRefs.has(n.identifier)||!internalLink(n.url,routes))fail('Unapproved link or image');
      }
      if(d.cover)d.cover=await copy(d.cover,true);
      if([...declared].some(a=>!used.has(a)))fail('Unused declared asset');
      delete d.assets;
      e.body=parser.stringify(ast);
      e.data={...d,readingMinutes:Math.max(1,Math.ceil(e.body.trim().split(/\s+/).length/220))};
    }
    for(const collection of ['articles','projects','assets'])await fs.mkdir(path.join(stage,collection));
    for(const e of entries)await fs.writeFile(path.join(stage,e.collection,e.data.slug+'.md'),'---\n'+stringify(e.data,{defaultStringType:'QUOTE_DOUBLE'})+'---\n'+e.body);
    for(const [id,bytes] of assets)await fs.writeFile(path.join(stage,'assets',id),bytes);
    await fs.writeFile(path.join(stage,'manifest.json'),JSON.stringify({fixture,articles:articleIds.size,projects:projectIds.size,assets:[...assets.keys()].sort()}));
    await fs.rename(stage,output);
    return {articles:articleIds.size,projects:projectIds.size,assets:assets.size};
  }catch(e){await fs.rm(stage,{recursive:true,force:true});throw e;}
}
