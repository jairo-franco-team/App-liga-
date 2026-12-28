import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const read=name=>fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('El informe se carga a demanda, sin duplicar solicitudes concurrentes',async()=>{
 const code=read('league-parity.js');
 let calls=0;
 const ctx={fetchData:async()=>{calls++;return {categories:{}}},queue(){},revision:0,live:null,liveAttemptFinished:false};
 vm.runInNewContext(code.slice(code.indexOf('let loadingReport='),code.indexOf('function start(){')),ctx);
 assert.doesNotMatch(code.slice(code.indexOf('function start(){')),/official-live\.json/);
 assert.equal(calls,0);
 await Promise.all([ctx.loadReport(),ctx.loadReport()]);
 await ctx.loadReport();assert.equal(calls,1);
 ctx.live=null;ctx.fetchData=async()=>{calls++;return null};
 await ctx.loadReport();await ctx.loadReport();assert.equal(calls,3);
});
test('Pronósticos conserva los seis partidos y no carga escudos al agrupar el calendario',()=>{
 const code=read('v589-pronostica-six-drive-exact.js');
 const fixtures=(count,date)=>[{rows:Array.from({length:count},(_,i)=>[0,2,'Local'+i,0,0,0,'Visitante'+i,'Campo',date+' 10:00'])}];
 let lookups=0;
 const ctx={window:{LJR_OFFICIAL_DATA:{categories:{3:{fixtures:fixtures(5,'20/09/2026')},1:{fixtures:fixtures(3,'20/09/2026')},5:{fixtures:fixtures(2,'20/09/2026')},2:{fixtures:fixtures(3,'21/09/2026')}}},LJR_TEAM_LOGOS:{get(){lookups++;return 'logo'}}},ui:{journey:0},sessionStorage:{getItem:()=> '2'}};
 vm.runInNewContext(code.slice(code.indexOf('let games=[]'),code.indexOf('function fixtureDate'))+';refreshGames();this.output=games',ctx);
 assert.deepEqual(Array.from(ctx.output,g=>g.cid),['3','3','3','3','3','5']);
 assert.equal(lookups,0);
 assert.equal((code.match(/refreshGames\(\);/g)||[]).length,1);
});
test('El visitante no recibe el botón de gestión de publicidad',()=>{
 const code=read('league-advertisements.js');
 let removed=0;
 const ctx={media:()=>({admin:null}),document:{querySelectorAll:sel=>{assert.match(sel,/data-ljr-ad-sponsor/);return [{remove(){removed++}}]}}};
 vm.runInNewContext(code.slice(code.indexOf('function mountAdmin(){'),code.indexOf('function start(){'))+';mountAdmin()',ctx);
 assert.equal(removed,1);
});
