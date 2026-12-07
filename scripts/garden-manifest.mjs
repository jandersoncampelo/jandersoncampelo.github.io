import fs from 'node:fs/promises';
import path from 'node:path';
const [stage,rendered,output]=process.argv.slice(2);
if(!stage||!rendered||!output)throw new Error('Usage: garden-manifest <stage> <rendered> <manifest>');
const routes=[];
async function walk(dir,rel=''){
 for(const f of await fs.readdir(dir,{withFileTypes:true})){
  if(f.isSymbolicLink())throw new Error('Unexpected symlink');
  const id=rel+f.name;
  if(f.isDirectory())await walk(path.join(dir,f.name),id+'/');
  else if(f.name.endsWith('.md')){
   const slug=id.slice(0,-3);
   const html=path.join(rendered,slug+'.html');
   if(!(await fs.stat(html)).isFile())throw new Error('Missing approved garden route');
   routes.push('/vault/'+(slug==='index'?'':slug));
  }
 }
}
await walk(stage);await fs.writeFile(output,JSON.stringify(routes.sort()));
