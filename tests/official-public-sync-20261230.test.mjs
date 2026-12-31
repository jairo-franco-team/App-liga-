import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const data=read('data/official-live.json'), audit=read('data/adminfut-public-audit.json');
test('Finales actualizadas con los marcadores explícitos del tablero de la Liga',()=>{
 assert.deepEqual(data,read('public/data/official-live.json'));
 for(const [id,team,home,away,played] of [['1','LA ESPERANZA','2','0',46],['5','LA CANCHITA DEPORTES','0','3',81]]){
  const c=data.categories[id],f=c.fixtures[0].rows.find(r=>r[0]===c.champion.fixture_id);
  assert.equal(c.champion.team,team);assert.equal(c.champion.score_complete,true);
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

test('Rol J9, posiciones y amistosos de la Liga del 31 de diciembre',()=>{
 const c=data.categories[2],rows=c.fixtures[0].rows,table=c.standings[0].rows;
 assert.deepEqual(table.map(r=>+r[9]),[24,16,15,15,14,12,5,4,2,-1]);
 assert.deepEqual(table[2].slice(6,9),['33','15','+18']);
 assert.deepEqual(table[8].slice(6,9),['9','28','-19']);
 for(const r of table) assert.equal(+r[6]-r[7],+r[8]);
 const j=rows.filter(r=>r[1]==='9');
 assert.equal(j.length,5);
 assert.deepEqual(Object.fromEntries(j.map(r=>[r[2],[r[6],r[7],r[8]]])),{
  PSV:['LEYENDAS FC','Campo 4','02/01/2027 14:30'],CUENDA:['BOAVISTA','Fraccionamiento','02/01/2027 14:30'],
  'POZOS FC':['AGUILARES','Campo 4','02/01/2027 16:00'],AMERICA:['JUVENTUS','Fraccionamiento','02/01/2027 16:00'],
  'FRANCO-TAVERA-JR':['HURACAN','Romerillo','02/01/2027 16:00']
 });
 assert.deepEqual(data.categories[4].fixtures[0].rows.filter(r=>r[0].startsWith('amistoso-rol-j9-')).map(r=>r.slice(1,9)),[
 ['AMISTOSO','PROMESAS FC','-','vs','-','MALVINA','Fraccionamiento','Fecha por confirmar 12:00'],
 ['AMISTOSO','POPULARES','-','vs','-','DEP. LA LUZ','Fraccionamiento','Fecha por confirmar 10:00']]);
});
