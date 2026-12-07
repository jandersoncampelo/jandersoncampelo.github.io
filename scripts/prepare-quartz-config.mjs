import {readFile,writeFile} from 'node:fs/promises';
import {parseDocument} from '../portfolio/node_modules/yaml/dist/index.js';
import {siteHost,legacyHost} from '../portfolio/src/lib/site-settings.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw new Error('Use separate source and staged config');
const doc=parseDocument(await readFile(input,'utf8'),{uniqueKeys:true,strict:true});
if(doc.errors.length||doc.warnings.length||doc.getIn(['configuration','baseUrl'])!==legacyHost+'/vault')throw new Error('Unexpected source Quartz configuration');
doc.setIn(['configuration','baseUrl'],siteHost(process.env.PORTFOLIO_SITE_HOST||undefined)+'/vault');
await writeFile(output,doc.toString());
