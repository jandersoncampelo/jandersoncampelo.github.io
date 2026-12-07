import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const DOMAIN='jandersoncampelo.dev', WWW='www.'+DOMAIN;
const REPO='jandersoncampelo/jandersoncampelo.github.io', TARGET='jandersoncampelo.github.io';
const desired=[
 ...[108,109,110,111].map(n=>({type:'A',name:DOMAIN,content:'185.199.'+n+'.153',proxied:false,ttl:1})),
 ...[0,1,2,3].map(n=>({type:'AAAA',name:DOMAIN,content:'2606:50c0:800'+n+'::153',proxied:false,ttl:1})),
 {type:'CNAME',name:WWW,content:TARGET,proxied:false,ttl:1}
];
const normalize=s=>String(s).toLowerCase().replace(/\.$/,'');
const same=(a,b)=>a.type===b.type&&normalize(a.name)===normalize(b.name)&&normalize(a.content)===normalize(b.content)&&a.proxied===b.proxied;
const key=r=>[r.id,r.type,normalize(r.name),normalize(r.content),r.proxied,r.ttl];
export function plan(records,pages){
 const relevant=records.filter(r=>[DOMAIN,WWW].includes(normalize(r.name))&&['A','AAAA','CNAME','ALIAS','ANAME','HTTPS','SVCB'].includes(r.type));
 const conflicts=relevant.filter(r=>!desired.some(d=>same(r,d)));
 // Do not add duplicate records, change proxy/TTL, or replace conflicting services.
 const missing=desired.filter(d=>!relevant.some(r=>same(r,d)));
 const blockers=[];
 if(pages.build_type!=='workflow')blockers.push('Pages source is not workflow (or build_type is unavailable).');
 if(pages.cname&&normalize(pages.cname)!==DOMAIN)blockers.push('Pages has a different custom domain.');
 const digest=createHash('sha256').update(JSON.stringify({records:relevant.map(key).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),cname:pages.cname??null,buildType:pages.build_type??null,missing})).digest('hex');
 return {digest,conflicts,missing,blockers,pagesChange:!pages.cname};
}
function run(cmd,args,{json=true}={}){
 const r=spawnSync(cmd,args,{encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});
 if(r.error||r.status!==0)throw Error('CLI request failed: '+path.basename(cmd)+' '+args.slice(0,3).join(' '));
 return json?JSON.parse(r.stdout):r.stdout;
}
async function main(){
 const [mode,dir,entry,...flags]=process.argv.slice(2);
 if(!['Audit','Apply','Rollback'].includes(mode)||!dir||!entry)throw Error('Invalid invocation');
 const state=path.resolve(dir), repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 const relative=path.relative(repoRoot,state);
 if(relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw Error('State must be outside public repository');
 await fs.mkdir(state,{recursive:true,mode:0o700});
 const lock=await fs.open(path.join(state,'operation.lock'),'wx');
 const cf=(args,opts)=>run(process.execPath,[entry,...args],opts);
 const gh=(args,opts)=>run('gh',args,opts);
 const pages=()=>gh(['api','repos/'+REPO+'/pages']);
 const jsonFile=async(name,value)=>{const target=path.join(state,name),tmp=target+'.tmp';await fs.writeFile(tmp,JSON.stringify(value,null,2),{mode:0o600});await fs.rename(tmp,target);};
 const read=async name=>JSON.parse(await fs.readFile(path.join(state,name),'utf8'));
 try{
 const zones=cf(['zones','list','--name',DOMAIN]);
 if(!Array.isArray(zones)||zones.length!==1||normalize(zones[0].name)!==DOMAIN||!(/^[a-f0-9]{32}$/i).test(zones[0].id))throw Error('Expected exactly one matching Cloudflare zone');
 const zone=zones[0].id;
 const list=()=>{
  const all=[],seen=new Set();
  for(let page=1;page<=1000;page++){
   const rows=cf(['dns','records','list','--zone',zone,'--page',String(page),'--per-page','100']);
   if(!Array.isArray(rows)||rows.some(r=>!r.id||seen.has(r.id)))throw Error('Invalid/duplicate DNS page');
   for(const r of rows){seen.add(r.id);all.push(r);}
   if(rows.length<100)return all;
  }
  throw Error('DNS pagination limit exceeded');
 };
 const records=list(),currentPages=pages(),p=plan(records,currentPages);
 if(mode==='Audit'){
  await jsonFile('audit.json',{zone,records,pages:currentPages,plan:p,at:new Date().toISOString()});
  console.log(JSON.stringify({mode,planDigest:p.digest,pages:{buildType:currentPages.build_type??null,cname:currentPages.cname??null,source:currentPages.source??null,httpsEnforced:currentPages.https_enforced??null},blockers:p.blockers,conflicts:p.conflicts.map(r=>({type:r.type,name:r.name,id:r.id})),missing:p.missing,pagesChange:p.pagesChange},null,2));
  return;
 }
 if(mode==='Apply'){
  const audit=await read('audit.json'),approve=flags[flags.indexOf('--approve')+1];
  if(!flags.includes('--approve')||approve!==audit.plan.digest||approve!==p.digest||audit.zone!==zone)throw Error('Plan changed or not approved; run Audit again');
  if(p.blockers.length)throw Error('Pages configuration blocks Apply; review audit.json');
  if(p.conflicts.length)throw Error('Existing DNS conflicts; resolve manually, then audit again');
  if(!flags.includes('--ownership-verified'))throw Error('Verify the apex in GitHub account Pages settings first');
  // Do not bypass the reviewed release gate or publish the legacy landing on the new host.
  const file=gh(['api','repos/'+REPO+'/contents/config/portfolio-launch.json?ref=main']);
  const policy=JSON.parse(Buffer.from(file.content,'base64').toString('utf8'));
  if(policy.enabled!==true||!(/^[a-f0-9]{40}$/).test(policy.vaultCommit??'')||!['dashboardReviewed','assetsReviewed','publicRoutesReviewed','editorialReviewed'].every(k=>policy[k]===true))throw Error('S4 release policy not approved');
  const vars=gh(['api','repos/'+REPO+'/actions/variables/PORTFOLIO_LAUNCH_ENABLED']);
  if(vars.value!=='true')throw Error('Integrated deployment not enabled');
  for(const route of ['/writing/','/projects/','/about/']){
   const r=await fetch('https://'+TARGET+route,{redirect:'follow',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error('Integrated public routes not available');
  }
  try{await fs.access(path.join(state,'journal.json'));throw Error('Existing journal; rollback or archive it after review');}catch(e){if(e.code!=='ENOENT')throw e;}
  const journal={zone,domain:DOMAIN,priorCname:currentPages.cname??null,pagesChanged:false,created:[],pending:null};
  await jsonFile('journal.json',journal);
  if(p.pagesChange){
   journal.pending={action:'pages'};await jsonFile('journal.json',journal);
   gh(['api','--method','PUT','repos/'+REPO+'/pages','-f','cname='+DOMAIN],{json:false});
   journal.pagesChanged=true;journal.pending=null;await jsonFile('journal.json',journal);
  }
  // Check each operation against live state; no force, no update, no unrelated deletes.
  for(const d of p.missing){
   const fresh=plan(list(),pages());
   if(fresh.blockers.length||fresh.conflicts.length||!fresh.missing.some(x=>same(x,d)))throw Error('DNS changed during apply; inspect journal');
   journal.pending={action:'create',record:d};await jsonFile('journal.json',journal);
   const r=cf(['dns','records','create','--zone',zone,'--body',JSON.stringify(d)]);
   if(!r.id||!same(r,d))throw Error('Unexpected create response; inspect pending journal');
   journal.created.push({...d,id:r.id,ttl:r.ttl});journal.pending=null;await jsonFile('journal.json',journal);
  }
  console.log('DNS/Pages changes applied. Verify DNS health and TLS; indexing and workflow variables were not changed.');
  return;
 }
 if(p.blockers.length)throw Error('Pages configuration blocks rollback; review manually');
 if(!flags.includes('--confirm-rollback'))throw Error('Explicit rollback confirmation required');
 const j=await read('journal.json');
 if(j.zone!==zone||j.domain!==DOMAIN||j.pending)throw Error('Journal mismatch or uncertain operation; inspect manually');
 for(const r of [...j.created].reverse()){
  const live=list().find(x=>x.id===r.id);
  if(live&&(!same(live,r)||live.ttl!==r.ttl))throw Error('Managed record changed; refusing deletion');
  if(live){
   j.pending={action:'delete',id:r.id};await jsonFile('journal.json',j);
   cf(['dns','records','delete',r.id,'--zone',zone,'--force'],{json:false});
  }
  j.created=j.created.filter(x=>x.id!==r.id);j.pending=null;await jsonFile('journal.json',j);
 }
 if(j.pagesChanged){
  if(normalize(pages().cname)!==DOMAIN)throw Error('Pages domain changed; refusing rollback');
  j.pending={action:'restore-pages'};await jsonFile('journal.json',j);
  gh(['api','--method','PUT','repos/'+REPO+'/pages','-F','cname=null'],{json:false});
  j.pagesChanged=false;j.pending=null;await jsonFile('journal.json',j);
 }
 await fs.rename(path.join(state,'journal.json'),path.join(state,'journal-rolled-back-'+Date.now()+'.json'));
 console.log('Rollback complete. Only recorded additions were removed.');
 }finally{await lock.close();await fs.unlink(path.join(state,'operation.lock'));}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1;});
