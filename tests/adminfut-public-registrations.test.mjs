import test from 'node:test';
import assert from 'node:assert/strict';
import {verifiedCategoryTeam,teamOptions,parsePlayers,mergeTeam,parseCedulaScore,createPublicReadGate,registrationOrder,portraitAsset,retainVerifiedReport,normalizeRegistrationCheckpoint,updateRegistrationList,recentTeamObservation,rememberRegistrationTeam,applyRegistrationCheckpoint,dailyReadState,prioritizeRegistrationOrder,registrationReadCeiling,confirmsEmptyTeamDetail,rememberEmptyRegistrationTeam} from '../scripts/sync-adminfut-public-players.mjs';
const html='<select name="equipo"><option value="">Todos</option><option value="25">FRANCO FC</option><option value="21">JUVENTUS</option></select>'+
'<table class="table"><thead><tr><th>Jugador</th><th>Documento (CURP)</th></tr></thead><tbody>'+
'<tr><td><img src="https://res.cloudinary.com/rdk7ndhb/image/upload/v1/jugadores/foto-01" alt="Jugador"></td><td><strong>José García</strong></td><td><code>SENSITIVE_DOCUMENT_SHOULD_NOT_BE_STORED</code></td><td>9</td><td>Delantero</td><td>34 años</td></tr>'+
'<tr><td></td><td><strong>Juan López</strong></td><td><code>PRIVATE_CREDENTIAL_NOT_TO_STORE</code></td><td>—</td><td>Defensa</td><td>22 años</td></tr>'+
'</tbody></table>';
test('public registration parser only retains sports fields and public portraits',()=>{
 const players=parsePlayers(html);
 assert.equal(players.length,2);
 assert.equal(players[0].name,'José García');
 assert.equal(players[0].position,'Delantero');
 assert.equal(players[0].dorsal,'9');
 assert.match(players[0].photo,/res.cloudinary.com/);
 assert.equal(players[1].photo,undefined);
 assert.doesNotMatch(JSON.stringify(players),/SENSITIVE_DOCUMENT|PRIVATE_CREDENTIAL|CURP|34 años/);
 assert.deepEqual(teamOptions(html).map(x=>x.id),['25','21']);
});
test('player merge keeps existing portraits, safely adds confirmed registrations and updates public photos',()=>{
 const c={rosters:{'FRANCO FC':['José García','Archivo Histórico']},player_profiles:{'FRANCO FC':[{name:'José García',position:'Defensa',dorsal:'—',photo:'https://res.cloudinary.com/old.jpg'}]}};
 const counter={added:0,profiles:0,photo:0,position:0,dorsal:0};
 mergeTeam(c,'FRANCO FC',parsePlayers(html),counter);
 assert.equal(counter.added,1);
 assert.equal(counter.profiles,1);
 assert.equal(counter.photo,1);
 assert.ok(c.rosters['FRANCO FC'].includes('Archivo Histórico'),'do not delete historical rosters');
 assert.equal(c.player_profiles['FRANCO FC'][0].position,'Delantero');
 assert.doesNotMatch(JSON.stringify(c),/SENSITIVE_DOCUMENT|PRIVATE_CREDENTIAL/);
});
test('audits official referee reports without CURP or player documents',()=>{
 const sample='<div>Vista de solo lectura: cédula del partido finalizado.</div><a>Volver</a><strong>HERMANOS</strong> 1 - 0 <strong>GALACTICOS</strong>';
 assert.deepEqual(parseCedulaScore(sample,'HERMANOS','GALACTICOS'),['1','0']);
 assert.equal(parseCedulaScore(sample,'Franco FC','Juventus'),null);
});
test('AdminFut keeps verified owned portraits until a replacement is mirrored',()=>{
 const old='https://res.cloudinary.com/lnuaqdst/image/upload/v1/liga-juventino-rosas/jugadores/jose.webp';
 const replacement='https://res.cloudinary.com/lnuaqdst/image/upload/v2/liga-juventino-rosas/jugadores/jose-new.webp';
 const external='https://res.cloudinary.com/rdk7ndhb/image/upload/v2/jugadores/jose';
 const c={rosters:{'FRANCO FC':['José García']},player_profiles:{'FRANCO FC':[{name:'José García',photo:old,position:'Defensa',dorsal:'—'}]}};
 const counters={added:0,profiles:0,photo:0,position:0,dorsal:0};
 const incoming=[{name:'José García',photo:external,position:'Delantero',dorsal:'9'}];
 mergeTeam(c,'FRANCO FC',incoming,counters,{});
 assert.equal(c.player_profiles['FRANCO FC'][0].photo,old);
 assert.equal(c.player_profiles['FRANCO FC'][0].position,'Delantero');
 assert.equal(counters.photo,0);
 mergeTeam(c,'FRANCO FC',incoming,counters,{[external]:replacement});
 assert.equal(c.player_profiles['FRANCO FC'][0].photo,replacement);
 assert.equal(counters.photo,1);
});

test('daily registration priority rotates all five categories without repeated full scans',()=>{
 const start=Date.UTC(2026,11,25);
 const first=Array.from({length:5},(_,i)=>registrationOrder(new Date(start+i*86400000))[0][0]);
 assert.deepEqual(first,['5','4','1','2','3']);
 for(let i=0;i<5;i++)assert.equal(new Set(registrationOrder(new Date(start+i*86400000)).map(([id])=>id)).size,5);
});
test('public read budget stops immediately on HTTP 429 and never retries',async()=>{
 let calls=0;
 const gate=createPublicReadGate({limit:40,fetchImpl:async()=>{calls++;return {ok:false,status:429};}});
 await assert.rejects(gate.read('https://example.invalid/a'),/HTTP 429/);
 assert.equal(gate.canRead(),false);
 await assert.rejects(gate.read('https://example.invalid/b'),/HTTP 429/);
 assert.equal(calls,1);assert.equal(gate.stats().requests,1);
});
test('public read budget never exceeds the conservative cap',async()=>{
 let calls=0;
 const gate=createPublicReadGate({limit:2,fetchImpl:async()=>{calls++;return {ok:true,status:200,text:async()=>'public report'};}});
 assert.equal(await gate.read('https://example.invalid/a'),'public report');
 await gate.read('https://example.invalid/b');
 assert.equal(gate.canRead(),false);
 await assert.rejects(gate.read('https://example.invalid/c'),/Presupuesto/);
 assert.equal(calls,2);
});

test('AdminFut does not replace full portraits with resized copies of the same Cloudinary asset',()=>{
 const original='https://res.cloudinary.com/rdk7ndhb/image/upload/v1/jugadores/foto-01';
 const thumbnail=original.replace('/upload/','/upload/w_120,c_limit,f_auto,q_auto/');
 const own='https://res.cloudinary.com/lnuaqdst/image/upload/v2/liga-juventino-rosas/jugadores/owned.webp';
 const c={rosters:{'FRANCO FC':['José García']},player_profiles:{'FRANCO FC':[{name:'José García',photo:original}]}};
 const counter={added:0,profiles:0,photo:0,position:0,dorsal:0};
 const player={name:'José García',photo:thumbnail};
 mergeTeam(c,'FRANCO FC',[player],counter);
 assert.equal(c.player_profiles['FRANCO FC'][0].photo,original);
 assert.equal(counter.photo,0);
 assert.notEqual(portraitAsset(thumbnail.replace('/v1/','/v2/')),original);
 assert.notEqual(portraitAsset(thumbnail.replace('/rdk7ndhb/','/other/')),original);
 mergeTeam(c,'FRANCO FC',[player],counter,{[original]:own});
 assert.equal(c.player_profiles['FRANCO FC'][0].photo,own);
 assert.equal(counter.photo,1);
});
test('AdminFut preserves verified fixture rows on an unavailable source without claiming a new verification',()=>{
 const verified={status:'source-table-for-reconciliation',rows:1,reportRows:[['1','Final','A','1','vs','0','B','','','']]};
 const attempt={status:'rate-limited',error:'HTTP 429'};
 assert.deepEqual(retainVerifiedReport(verified,attempt),{...verified,lastAttempt:attempt});
 assert.deepEqual(retainVerifiedReport(null,attempt),attempt);
});

test('registration checkpoint accumulates unique verified teams across days and strips non-sports fields',()=>{
 const first=new Date('2026-12-24T12:00:00Z'),second=new Date('2026-12-25T12:00:00Z');
 const candidates=[{id:'1',team:'A'},{id:'2',team:'B'},{id:'3',team:'C'}];
 const source={categories:{'1':{standings:[{rows:[['1','A'],['2','B'],['3','C']]}],rosters:{A:['Jugador A']},player_profiles:{}}}};
 const cache=normalizeRegistrationCheckpoint(null,first);
 assert.equal(updateRegistrationList(cache,'1','2',candidates,first),true);
 assert.equal(rememberRegistrationTeam(cache,'1',candidates[0],source.categories['1'],[{name:'Jugador A',photo:'https://res.cloudinary.com/rdk7ndhb/image/upload/v1/jugadores/a',CURP:'never store',phone:'never store'}],first),true);
 assert.doesNotMatch(JSON.stringify(cache),/CURP|phone|never store/);
 const restored=normalizeRegistrationCheckpoint(JSON.parse(JSON.stringify(cache)),second);
 assert.ok(recentTeamObservation(restored,'1',candidates[0],source.categories['1'],second));
 assert.equal(rememberRegistrationTeam(restored,'1',candidates[1],source.categories['1'],[{name:'Jugador B'}],second),true);
 const d=structuredClone(source),counters={added:0,profiles:0,photo:0,position:0,dorsal:0,names:0};
 const summary=applyRegistrationCheckpoint(d,restored,counters,{},second);
 assert.equal(summary['1'].verified,2);
 assert.equal(summary['1'].status,'partial-recent-window');
 assert.equal(summary['1'].oldestObservation,'2026-12-24');
 assert.deepEqual(d.categories['1'].rosters.B,['Jugador B']);
 assert.equal(source.categories['1'].rosters.B,undefined);
});
test('registration checkpoint invalidates edited canonical roster, changed team list, and expired data',()=>{
 const now=new Date('2026-12-24T12:00:00Z'),next=new Date('2026-12-25T12:00:00Z');
 const options=[{id:'1',team:'A'},{id:'2',team:'B'},{id:'3',team:'C'}],c={standings:[{rows:[['1','A'],['2','B'],['3','C']]}],rosters:{A:['Original']},player_profiles:{}};
 const cache=normalizeRegistrationCheckpoint(null,now);
 updateRegistrationList(cache,'1','2',options,now);
 rememberRegistrationTeam(cache,'1',options[0],c,[{name:'Nuevo'}],now);
 const changed=structuredClone(c);changed.rosters.A.push('Edición manual');
 assert.equal(recentTeamObservation(cache,'1',options[0],changed,next),null);
 const d={categories:{'1':changed}},counters={added:0,profiles:0,photo:0,position:0,dorsal:0,names:0};
 assert.equal(applyRegistrationCheckpoint(d,cache,counters,{},next)['1'].verified,0);
 assert.deepEqual(d.categories['1'].rosters.A,['Original','Edición manual']);
 assert.equal(updateRegistrationList(cache,'1','2',[{id:'1',team:'Otro'},...options.slice(1)],next),true);
 assert.equal(cache.categories['1'].observations['1'],undefined);
 assert.deepEqual(normalizeRegistrationCheckpoint(cache,new Date('2027-01-10T12:00:00Z')).categories,{});
});

test('names exclude status badges within the same player cell',()=>{
 const rows=parsePlayers('<table><tbody><tr><td></td><td><strong>Nombre Deportivo</strong><span class="badge">S</span></td><td>DOCUMENT_NOT_TO_STORE</td><td>12</td><td>Defensa</td></tr></tbody></table>');
 assert.equal(rows[0].name,'Nombre Deportivo');assert.doesNotMatch(JSON.stringify(rows),/DOCUMENT_NOT_TO_STORE/);
});
test('read gate stops on access refusal or a redirect to another page',async()=>{
 for(const status of [301,302,401,403]){
  let calls=0;const gate=createPublicReadGate({fetchImpl:async()=>{calls++;return {ok:false,status}}});
  await assert.rejects(gate.read('https://example.invalid'),new RegExp('HTTP '+status));assert.equal(gate.canRead(),false);
  await assert.rejects(gate.read('https://example.invalid'));assert.equal(calls,1);
 }
});

test('same-day retries share the budget and preserve refusals across runs',()=>{
 const now=new Date('2026-12-26T17:00:00Z');
 assert.deepEqual(dailyReadState({}, {requestBudget:{requests:24},registrationCoverage:{'1':{verified:5}},cumulativeRegistrationCoverage:{'1':{listCheckedOn:'2026-12-26'}}},now),{date:'2026-12-26',count:24,blocked:null});
 const cached={version:1,source:'https://www.juventinorosasliga.com',dailyReads:{date:'2026-12-26',count:30,blocked:'HTTP 429: límite'}};
 assert.deepEqual(dailyReadState(normalizeRegistrationCheckpoint(cached,now),{},now),cached.dailyReads);
 assert.equal(dailyReadState(normalizeRegistrationCheckpoint(cached,new Date('2026-12-27T12:00Z')),{},new Date('2026-12-27T12:00Z')).count,0);
});
test('pending lists take priority and accepted registrations preserve observation validity',()=>{
 const now=new Date('2026-12-26T17:00:00Z'),c={standings:[{rows:[['1','A'],['2','B'],['3','C']]}],rosters:{A:['Original']},player_profiles:{}},d={categories:{'1':c}};
 const cache=normalizeRegistrationCheckpoint(null,now),options=[{id:'1',team:'A'},{id:'2',team:'B'},{id:'3',team:'C'}];
 updateRegistrationList(cache,'1','2',options,now);
 rememberRegistrationTeam(cache,'1',options[0],c,[{name:'Nuevo'}],now);
 applyRegistrationCheckpoint(d,cache,{added:0,profiles:0,photo:0,position:0,dorsal:0,names:0},{},now);
 assert.ok(recentTeamObservation(normalizeRegistrationCheckpoint(cache,now),'1',options[0],c,now));
 assert.equal(prioritizeRegistrationOrder(registrationOrder(now),cache,d,now).at(-1)[0],'1');
 c.rosters.A.push('Edición independiente');
 assert.equal(recentTeamObservation(cache,'1',options[0],c,now),null);
});


test('scheduled review checks the eight pending teams plus five category lists before the 25 report reads',()=>{
 const limit=40,registrationLimit=registrationReadCeiling('scheduled',limit);
 assert.ok(registrationLimit>=8+5);
 assert.equal(limit-registrationLimit,25);
 assert.equal(registrationReadCeiling('scheduled',0),0);
 assert.equal(registrationReadCeiling('scheduled',10),10);
 assert.equal(registrationReadCeiling('players',24),24);
 assert.equal(registrationReadCeiling('reports',40),36);
});


test('only an explicit matching official team detail verifies an empty roster, never the generic report',()=>{
 const item={id:'18',team:'GALACTICOS'},c={name:'Primera Fuerza',standings:[{rows:[['1','GALACTICOS']]}],rosters:{GALACTICOS:['Jugador histórico']},player_profiles:{GALACTICOS:[{name:'Jugador histórico'}]}};
 const html='<html><head><title>GALACTICOS - Primera Fuerza</title></head><body><h1>GALACTICOS</h1><p>Primera Fuerza · TORNEO DE COPA 2026 PRIMERA</p><div>Plantilla</div><p>Sin jugadores registrados.</p><h3>Goleadores</h3><p>Sin goles registrados.</p></body></html>';
 assert.equal(confirmsEmptyTeamDetail(html,item,c),true);
 assert.equal(confirmsEmptyTeamDetail('<p>Selecciona una categoría</p>',item,c),false);
 assert.equal(confirmsEmptyTeamDetail(html.replaceAll('GALACTICOS','OTRO'),item,c),false);
 assert.equal(confirmsEmptyTeamDetail(html.replaceAll('Primera Fuerza','Segunda Fuerza'),item,c),false);
 assert.equal(confirmsEmptyTeamDetail(html.replace('Sin jugadores registrados.','Un jugador'),item,c),false);
 assert.equal(confirmsEmptyTeamDetail(html.replace('<p>Sin jugadores registrados.</p>','<script>Sin jugadores registrados.</script>'),item,c),false);
 const now=new Date('2026-12-27T07:00:00Z'),cache=normalizeRegistrationCheckpoint(null,now);
 updateRegistrationList(cache,'3','3',[item,{id:'19',team:'A'},{id:'20',team:'B'}],now);
 assert.equal(rememberEmptyRegistrationTeam(cache,'3',item,c,html,now),true);
 const saved=normalizeRegistrationCheckpoint(cache,now);
 assert.equal(recentTeamObservation(saved,'3',item,c,now).emptyConfirmed,true);
 const d={categories:{'3':c}},before=JSON.stringify(d),counters={added:0,profiles:0,photo:0};
 const summary=applyRegistrationCheckpoint(d,saved,counters,{},now);
 assert.equal(summary['3'].verified,1);
 assert.equal(summary['3'].players,0);
 assert.deepEqual(summary['3'].confirmedEmptyTeams,[{team:'GALACTICOS',source:'https://www.juventinorosasliga.com/equipo/18/',checkedOn:'2026-12-27'}]);
 assert.equal(JSON.stringify(d),before,'no delete historical players or add empty fields');
 assert.equal(recentTeamObservation(saved,'3',item,c,new Date('2026-12-28T07:00:00Z')),null);
});

test('mixed AdminFut category options cannot import another division from a cached observation',()=>{
 const now=new Date('2027-01-02T14:00:00Z');
 const c={standings:[{rows:[['1','LINCES'],['2','FRANCO FC'],['3','GALACTICOS']]}],rosters:{LINCES:['Jugador A']},player_profiles:{}};
 const options=[{id:'1',team:'LINCES'},{id:'2',team:'CAPIBARAS'},{id:'3',team:'LA CANCHITA DEPORTES'}];
 const cache=normalizeRegistrationCheckpoint(null,now);
 updateRegistrationList(cache,'3','3',options,now);
 for(const item of options)rememberRegistrationTeam(cache,'3',item,c,[{name:'Jugador '+item.id}],now);
 const d={categories:{'3':c}},counts={added:0,profiles:0,photo:0,position:0,dorsal:0,names:0};
 assert.equal(verifiedCategoryTeam(c,'LÍNCES'),true);
 assert.equal(verifiedCategoryTeam(c,'CAPIBARAS'),false);
 const summary=applyRegistrationCheckpoint(d,cache,counts,{},now)['3'];
 assert.equal(summary.verified,1);
 assert.deepEqual(summary.unverifiedCategoryTeams,['CAPIBARAS','LA CANCHITA DEPORTES']);
 assert.equal(c.rosters.CAPIBARAS,undefined);
 assert.equal(c.rosters['LA CANCHITA DEPORTES'],undefined);
});
test('a stale checkpoint cannot lower the shared audit budget or clear a source block',()=>{
 const now=new Date('2027-01-02T14:00:00Z');
 const checkpoint={dailyReads:{date:'2027-01-02',count:12,blocked:null}};
 const audit={auditDateUtc:'2027-01-02',dailyRequestBudget:{count:40,blocked:'HTTP 429: límite'}};
 assert.deepEqual(dailyReadState(checkpoint,audit,now),{date:'2027-01-02',count:40,blocked:'HTTP 429: límite'});
});
