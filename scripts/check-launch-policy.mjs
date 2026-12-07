import {readFile} from 'node:fs/promises';
export function checkPolicy(policy, routes) {
 if(policy.enabled!==true||!(/^[a-f0-9]{40}$/).test(policy.vaultCommit??'')||
 !['dashboardReviewed','assetsReviewed','publicRoutesReviewed','editorialReviewed'].every(k=>policy[k]===true)||
 !Array.isArray(policy.requiredGardenRoutes)||!policy.requiredGardenRoutes.includes('/vault/')||
 policy.requiredGardenRoutes.some(r=>typeof r!=='string'||!/^\/vault\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(r)))
 throw new Error('Launch blocked: reviewed release policy is incomplete');
 if(routes&&(!Array.isArray(routes)||policy.requiredGardenRoutes.some(r=>!routes.includes(r))))throw new Error('Launch blocked: required public route missing');
 return policy.vaultCommit;
}
if(process.argv[1]?.endsWith('check-launch-policy.mjs')){
 const policy=JSON.parse(await readFile('config/portfolio-launch.json','utf8'));
 const routes=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):undefined;
 console.log(checkPolicy(policy,routes));
}
