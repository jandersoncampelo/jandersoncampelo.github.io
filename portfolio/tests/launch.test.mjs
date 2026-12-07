import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkPolicy} from '../../scripts/check-launch-policy.mjs';
const reviewed={enabled:true,vaultCommit:'a'.repeat(40),dashboardReviewed:true,assetsReviewed:true,publicRoutesReviewed:true,editorialReviewed:true,requiredGardenRoutes:['/vault/','/vault/public-note']};
test('checked-in launch policy is disabled or fully reviewed',async()=>{const p=JSON.parse(await readFile('../config/portfolio-launch.json','utf8'));if(p.enabled===true)assert.equal(checkPolicy(p),p.vaultCommit);else assert.throws(()=>checkPolicy(p));});
test('each review and pinned commit mandatory',()=>{for(const k of ['enabled','vaultCommit','dashboardReviewed','assetsReviewed','publicRoutesReviewed','editorialReviewed','requiredGardenRoutes'])assert.throws(()=>checkPolicy({...reviewed,[k]:null}));assert.equal(checkPolicy(reviewed),reviewed.vaultCommit);});
test('reviewed routes must survive build',()=>{assert.throws(()=>checkPolicy(reviewed,['/vault/']));assert.equal(checkPolicy(reviewed,reviewed.requiredGardenRoutes),reviewed.vaultCommit);});
