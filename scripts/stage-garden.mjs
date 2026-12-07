import { stageGarden } from '../portfolio/src/lib/garden.mjs';
const [source,output]=process.argv.slice(2);
if(!source||!output)throw new Error('Usage: stage-garden.mjs <source> <output>');
await stageGarden(source,output);
console.log('Garden staging complete.');
