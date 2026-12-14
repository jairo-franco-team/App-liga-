import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const d=read('data/official-live.json'),a=read('data/adminfut-public-audit.json');
test('December direct schedules are reconciled for all five categories without duplicates',()=>{assert.deepEqual(d,read('public/data/official-live.json'));for(const [id,c] of Object.entries(d.categories)){const r=c.fixtures.flatMap(b=>b.rows);const source=a.directReports[id].fixtures.reportRows;assert.equal(r.filter(x=>x[1]!=='AMISTOSO').length,source.length);assert.equal(new Set(r.map(x=>x[0])).size,r.length);assert.equal(new Set(r.map(x=>[x[1],x[2],x[6]].join('|'))).size,r.length);}});
test('confirmed finals are imported without assigning Intermedia champion',()=>{for(const [id,team,score] of [['3','LINCES',[3,6]],['4','TAVERA FC',[2,4]]]){const c=d.categories[id];assert.equal(c.champion.team,team);assert.deepEqual(c.champion.score,score);assert.ok(c.fixtures[0].rows.some(r=>r[1]==='Final'&&r[3]===String(score[0])&&r[5]===String(score[1])));}assert.equal(d.categories['5'].champion,undefined);});
