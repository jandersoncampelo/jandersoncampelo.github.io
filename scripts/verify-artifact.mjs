import fs from 'node:fs/promises';
import path from 'node:path';
export async function assemble(astro,quartz,out){
 const roots=[astro,quartz,out].map(x=>path.resolve(x));
 for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++)if(roots[i]===roots[j]||roots[i].startsWith(roots[j]+path.sep)||roots[j].startsWith(roots[i]+path.sep))throw new Error('Overlapping build directories');
 await fs.rm(out,{recursive:true,force:true});
 const forbidden=/GARDEN_PRIVATE_CANARY|DRAFT_CANARY_DO_NOT_EXPORT|UNSELECTED_CANARY_DO_NOT_EXPORT|PRIVATE_CANARY_DO_NOT_EXPORT/;
 async function validate(root){
  for(const f of await fs.readdir(root,{withFileTypes:true})){
   const p=path.join(root,f.name);
   if(f.isSymbolicLink()||f.name.startsWith('.')||/\.(md|base|canvas|env)$/i.test(f.name))throw new Error('Unexpected public file');
   if(f.isDirectory())await validate(p);
   else if(!f.isFile())throw new Error('Unexpected public entry');
   else if(forbidden.test(f.name)||forbidden.test((await fs.readFile(p)).toString('utf8')))throw new Error('Canary found in public artifact');
  }
 }
 await validate(astro);await validate(quartz);
 for(const root of [astro,quartz])if(!(await fs.stat(path.join(root,'index.html'))).isFile())throw new Error('Missing renderer index');
 try{await fs.lstat(path.join(astro,'vault'));throw new Error('Renderer collision');}catch(e){if(e.code!=='ENOENT')throw e;}
 try{await fs.cp(astro,out,{recursive:true,errorOnExist:true,force:false});await fs.cp(quartz,path.join(out,'vault'),{recursive:true,errorOnExist:true,force:false});}catch(e){await fs.rm(out,{recursive:true,force:true});throw e;}
}
if(process.argv[1]&&import.meta.url===new URL('file://'+path.resolve(process.argv[1])).href){
 const args=process.argv.slice(2);if(args.length!==3)throw new Error('Usage: verify-artifact.mjs <astro> <quartz> <output>');await assemble(...args);
}
