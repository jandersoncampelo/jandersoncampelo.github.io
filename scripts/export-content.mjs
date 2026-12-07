import { rm, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { exportEditorial } from '../portfolio/src/lib/export-editorial.mjs';
const args=process.argv.slice(2);
const fixture=args.length===0&&process.env.PUBLIC_PORTFOLIO_FIXTURES==='true'||args.length===1&&args[0]==='--fixtures';
const explicit=args.length===2&&args[0]==='--source';
if(args.length&&!fixture&&!explicit){console.error('Usage: export-content.mjs [--fixtures | --source <vault-root>]');process.exit(1);}
const source=fixture?fileURLToPath(new URL('../tests/fixtures/',import.meta.url)):explicit?args[1]:process.env.PORTFOLIO_VAULT_SOURCE;
if(fixture&&process.env.PORTFOLIO_VAULT_SOURCE){console.error('Fixture and source modes are mutually exclusive.');process.exit(1);}
try{
  // Astro's persistent content store can retain deleted entries when a glob becomes empty.
  for(const target of ['../portfolio/node_modules/.astro/','../portfolio/.astro/','../portfolio/dist/']) await rm(fileURLToPath(new URL(target,import.meta.url)),{recursive:true,force:true});
  const gardenRoutes=process.env.PORTFOLIO_GARDEN_MANIFEST?JSON.parse(await readFile(process.env.PORTFOLIO_GARDEN_MANIFEST,'utf8')):[];
  const counts=await exportEditorial({source,fixture,gardenRoutes,output:fileURLToPath(new URL('../portfolio/generated/',import.meta.url))});console.log('Editorial export complete:',counts);}
catch{console.error('Editorial export failed; public staging was not produced. Review source metadata, references and assets locally.');process.exitCode=1;}
