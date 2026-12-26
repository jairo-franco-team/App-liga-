import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {validRegistry,registrySignature,publishedRegistryIsNewer,cleanVerifiedAliases,mergePublishedPlayerRegistry} from '../src/official-registration-sync.js';
const snapshot=(photo='https://res.cloudinary.com/rdk7ndhb/image/upload/v1/jugadores/one',stamp='2026-12-25T00:00:00Z')=>({captured_at_utc:'2026-10-08T00:23:45Z',player_registry_revision:{verified_at:stamp},categories:Object.fromEntries(['1','2','3','4','5'].map(id=>[id,{rosters:{A:['Nombre Uno']},player_profiles:{A:[{name:'Nombre Uno',photo}]},fixtures:[{rows:[['keep','1','A','1','vs','0','B']]}]}]))});
test('registry detects same-count photo changes while preserving old/new revision ordering',()=>{
 const a=snapshot(),b=snapshot('https://res.cloudinary.com/rdk7ndhb/image/upload/v2/jugadores/new');
 assert.equal(validRegistry(a),true);assert.notEqual(registrySignature(a),registrySignature(b));assert.equal(publishedRegistryIsNewer(a,b),true);assert.equal(publishedRegistryIsNewer(b,snapshot(undefined,'2026-12-24T00:00:00Z')),false);assert.equal(publishedRegistryIsNewer(a,{categories:{}}),false);
});
test('published player refresh merges registrations and portraits without altering match results or copying private fields',()=>{
 const a=snapshot(),b=snapshot('https://res.cloudinary.com/rdk7ndhb/image/upload/v2/jugadores/new','2026-12-26T00:00:00Z');
 b.categories['4'].rosters.A.push('Nombre Dos');b.categories['4'].player_profiles.A.push({name:'Nombre Dos',position:'Defensa',CURP:'private'});b.categories['4'].fixtures[0].rows[0][3]='999';
 const c=mergePublishedPlayerRegistry(a,b);assert.equal(c.categories['4'].rosters.A.length,2);assert.match(c.categories['4'].player_profiles.A[0].photo,/new$/);assert.equal(c.categories['4'].player_profiles.A[1].position,'Defensa');assert.equal(c.categories['4'].fixtures[0].rows[0][3],'1');assert.doesNotMatch(JSON.stringify(c.categories['4'].player_profiles),/CURP|private/);
});
test('only explicit verified duplicate aliases are removed within the correct category and team',()=>{
 const a=snapshot();for(const id of ['3','4'])a.categories[id].rosters.A.push('Nombre Uno S');
 const rules=[{category:'4',team:'A',name:'Nombre Uno',alias:'Nombre Uno S'}];const b=cleanVerifiedAliases(a,rules);
 assert.deepEqual(b.categories['4'].rosters.A,['Nombre Uno']);assert.deepEqual(b.categories['3'].rosters.A,['Nombre Uno','Nombre Uno S']);assert.equal(a.categories['4'].rosters.A.length,2);
});
test('global portrait lookup never assigns a picture from another category',()=>{
 const data=snapshot();data.categories['4'].player_profiles.A=[];const context={window:{LJR_OFFICIAL_DATA:data,addEventListener(){}},document:{readyState:'loading',addEventListener(){}},location:{hash:''},requestAnimationFrame(){},setTimeout(){}};vm.runInNewContext(readFileSync(new URL('../src/v971-global-official-player-media.js',import.meta.url),'utf8'),context);const api=context.window.LJR_V971_PLAYER_INTEGRATION;
 assert.equal(api.find('Nombre Uno','A','4'),null);assert.equal(api.find('Nombre Uno','A','3').cat,'3');
});
test('the official API checks its own blue published catalog and includes photos in change detection',()=>{
 const source=readFileSync(new URL('../src/v62-official-league-data.js',import.meta.url),'utf8');
 assert.match(source,/BLUE_PUBLISHED_DATA='https:\/\/jairo-franco-team\.github\.io\/App-liga-\/data\/official-live\.json'/);
 assert.match(source,/checksum\(c\.rosters\),checksum\(c\.player_profiles\)/);assert.match(source,/mergePublishedPlayerRegistry\(base,localRegistrationSnapshot\)/);
 const directory=readFileSync(new URL('../src/v66-official-directory.js',import.meta.url),'utf8');assert.match(directory,/playersSignature\(current\)!==lastPlayersSignature/);
});
