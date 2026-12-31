import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const d=read('data/official-live.json'),a=read('data/adminfut-public-audit.json');
test('December direct schedules are reconciled for all five categories without duplicates',()=>{assert.deepEqual(d,read('public/data/official-live.json'));for(const [id,c] of Object.entries(d.categories)){const r=c.fixtures.flatMap(b=>b.rows);const source=a.directReports[id].fixtures.reportRows;assert.equal(r.filter(x=>x[1]!=='AMISTOSO').length,source.length);assert.equal(new Set(r.map(x=>x[0])).size,r.length);assert.equal(new Set(r.map(x=>[x[1],x[2],x[6]].join('|'))).size,r.length);}});
test('published finals preserve partial scores and confirmed champions without invented goals',()=>{
 for(const [id,team,score] of [['3','LINCES',[3,6]],['4','TAVERA FC',[2,4]],['1','LA ESPERANZA',[2,null]],['5','LA CANCHITA DEPORTES',[null,3]]]){
  const c=d.categories[id];assert.equal(c.champion.team,team);assert.deepEqual(c.champion.score,score);
  const final=c.fixtures[0].rows.find(r=>r[0]===c.champion.fixture_id);
  assert.ok(final);assert.equal(final[1],'Final');
  assert.deepEqual([final[3]==='-'?null:Number(final[3]),final[5]==='-'?null:Number(final[5])],score);
  if(id==='1'||id==='5'){assert.equal(c.champion.score_complete,false);assert.match(c.champion.source,/^https:\/\/www\.juventinorosasliga\.com\/s\/campeon\/\d+\/$/);}
 }
});
