import {test} from 'node:test';
import assert from 'node:assert/strict';
import {siteHost,indexingAllowed,legacyHost,customHost} from '../src/lib/site-settings.mjs';
test('host allowlist and legacy default',()=>{assert.equal(siteHost(),legacyHost);assert.equal(siteHost(customHost),customHost);assert.throws(()=>siteHost('example.org'));});
test('only explicit non-fixture custom host can index',()=>{for(const host of [legacyHost,customHost])for(const requested of ['true','false',undefined])for(const fixture of [true,false])assert.equal(indexingAllowed({host,requested,fixture}),host===customHost&&requested==='true'&&fixture===false);});
