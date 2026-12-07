import { readFile } from 'node:fs/promises';
import { parseDocument } from '../portfolio/node_modules/yaml/dist/index.js';
const doc=parseDocument(await readFile('quartz.config.yaml','utf8'),{uniqueKeys:true,strict:true});
if(doc.errors.length||doc.warnings.length)throw new Error('Invalid Quartz config');
const cfg=doc.toJS({maxAliasCount:0});
for(const [source,enabled] of [['@quartz-community/explicit-publish',true],['@quartz-community/remove-draft',false],['@quartz-community/note-properties',true]]){
 const matches=cfg.plugins.filter(p=>p.source===source);
 if(matches.length!==1||matches[0].enabled!==enabled)throw new Error('Unsafe Quartz publication gate');
}
if(cfg.configuration.baseUrl!=='jandersoncampelo.github.io/vault')throw new Error('Unexpected Quartz canonical host');
