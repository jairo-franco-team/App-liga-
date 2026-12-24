import test from 'node:test';
import assert from 'node:assert/strict';
import {teamOptions,parsePlayers,mergeTeam,parseCedulaScore,createPublicReadGate,registrationOrder,portraitAsset,retainVerifiedReport} from '../scripts/sync-adminfut-public-players.mjs';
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
