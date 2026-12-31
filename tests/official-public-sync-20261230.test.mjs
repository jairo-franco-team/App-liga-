import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const data=read('data/official-live.json'), audit=read('data/adminfut-public-audit.json');
test('Finales publicadas conservan los goles desconocidos como guiones',()=>{
 assert.deepEqual(data,read('public/data/official-live.json'));
 for(const [id,team,home,away,played] of [['1','LA ESPERANZA','2','-',46],['5','LA CANCHITA DEPORTES','-','3',81]]){
  const c=data.categories[id],f=c.fixtures[0].rows.find(r=>r[0]===c.champion.fixture_id);
  assert.equal(c.champion.team,team);assert.equal(c.champion.score_complete,false);
  assert.deepEqual([f[3],f[5]],[home,away]);
  assert.equal(c.counts['Partidos Jugados'],played);assert.equal(c.counts['Partidos Pendientes'],0);
  assert.equal(audit.directReports[id].fixtures.rows,played);
 }
});
test('Goleo, tarjetas y sanciones publicados conservan los valores verificados',()=>{
 const c=data.categories, find=(group,key)=>group[0].rows.find(r=>r.includes(key));
 assert.equal(find(c['1'].scorers,'J. MARCOS ARCE SANCHEZ')[3],'6');
 assert.equal(c['5'].scorers[0].rows.length,167);
 assert.equal(find(c['5'].scorers,'Juan Paulo Cazares Servin')[3],'2');
 assert.equal(find(c['5'].suspensions,'Armando Muñoz Badillo')[3],'15');
 assert.equal(find(c['1'].suspensions,'Bernardo Zarazua Agostadero')[3],'3');
 assert.equal(find(c['4'].suspensions,'Juan Yunuen Arellano Juarez')[3],'3');
 assert.ok(c['5'].suspensions[0].rows.some(r=>r[0]==='Cristian Ochoa Torres'),'no borrar por ausencia');
});
