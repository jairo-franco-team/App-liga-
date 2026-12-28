import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../src/v562-registry-public-profiles.js',import.meta.url),'utf8');
function fixture(api={},fetchImpl=async()=>({ok:false})){
 const window={LJR_OFFICIAL_API:api,addEventListener(){}};
 const context={window,localStorage:{getItem:()=>null,setItem(){}},location:{hash:'#/players'},document:{querySelector:()=>null,readyState:'loading',addEventListener(){}},fetch:fetchImpl};
 const instrumented=source.replace(/\}\)\(\);\s*$/,'window.__registryTest={newer,load,openRegistryTeam,fallbackPortrait};})();');
 runInNewContext(instrumented,context);
 return window.__registryTest;
}
const data=(captured,verified,photo)=>({captured_at_utc:captured,...(verified?{player_registry_revision:{verified_at:verified}}:{}),categories:{'3':{player_profiles:{TEAM:[{name:'Jugador Deportivo',photo}]}}}});
test('a newer registration revision wins even when the capture date is unchanged',()=>{
 const {newer}=fixture(),old=data('2026-12-14','2026-12-25','old'),fresh=data('2026-12-14','2026-12-26','fresh'),mirror=data('2026-12-27',null,'old');
 assert.equal(newer(old,fresh),fresh);
 assert.equal(newer(fresh,mirror),fresh);
 assert.equal(newer(fresh,old),fresh);
 const sameRevision=data('2026-12-14','2026-12-25','updated');assert.equal(newer(old,sameRevision),sameRevision);
});
test('the directory consumes the canonical official API without refetching the mirror',async()=>{
 const official=data('2026-12-14','2026-12-26','fresh');
 let reads=0;
 const {load}=fixture({getData:()=>official},async()=>{reads++;throw Error('unexpected duplicate fetch')});
 assert.equal(await load(),official);
 assert.equal(reads,0);
});
test('a team click sets the displayed category before opening the team',()=>{
 const calls=[];
 const {openRegistryTeam}=fixture({setCategory:id=>calls.push(['category',id]),openTeam:name=>calls.push(['team',name])});
 openRegistryTeam({dataset:{v562OpenCat:'2',v562OpenTeam:'BOAVISTA'}});
 assert.deepEqual(calls,[['category','2'],['team','BOAVISTA']]);
});
test('an unavailable portrait falls back to initials using the existing avatar',()=>{
 const removed=[],holder={dataset:{v562Fallback:'JD'},classList:{remove:c=>removed.push(c)},contains:()=>true,textContent:''};
 const {fallbackPortrait}=fixture();
 fallbackPortrait({closest:()=>holder});
 assert.equal(holder.textContent,'JD');
 assert.deepEqual(removed,['photo']);
});
