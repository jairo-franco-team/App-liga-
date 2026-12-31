import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const locate=p=>new URL('../'+p,import.meta.url);
const script=readFileSync(locate('src/league-parity.js'),'utf8');
const context={module:{exports:{}}};
vm.runInNewContext(script,context);
const api=context.module.exports;
const data=JSON.parse(readFileSync(locate('public/data/dashboard-verified.json'),'utf8'));
test('five verified categories, consistent nonnegative values',()=>{assert.equal(api.validSnapshot(data),true);assert.deepEqual(data.categories['3'].counts,[13,58,0,348]);assert.deepEqual(data.categories['4'].counts,[12,69,0,272]);assert.equal(Object.keys(data.categories).length,5)});
test('regular / finals scoring never conflates phases',()=>{assert.equal(data.categories['3'].regular.find(r=>r[0].startsWith('ERNESTO'))[2],4);assert.equal(data.categories['3'].finals.find(r=>r[0].startsWith('ERNESTO'))[2],2);assert.equal(data.categories['4'].regular.find(r=>r[0].startsWith('Honorio'))[2],6);assert.equal(data.categories['4'].finals.find(r=>r[0].startsWith('Honorio'))[2],1);assert.equal(data.categories['1'].regular.find(r=>r[0]==='J. MARCOS ARCE SANCHEZ')[2],4);assert.equal(data.categories['1'].finals.find(r=>r[0]==='J. MARCOS ARCE SANCHEZ')[2],2);assert.equal(data.categories['2'].finals.length,0)});
test('official finals and cédula IDs are the reported records',()=>{assert.deepEqual(data.categories['3'].recent[0],['SAN JOSE FC','LINCES','3 - 6','Final',621]);assert.deepEqual(data.categories['4'].recent[0],['SAN JOSE JRS','TAVERA FC','2 - 4','Final',622]);assert.deepEqual(data.categories['5'].recent[0],['ALDAMA FC','LA CANCHITA DEPORTES','— - 3 · sin confirmar','Final',625]);assert.deepEqual(data.categories['1'].recent[0],['LA ESPERANZA','DYNAMO','2 - — · sin confirmar','Final',626])});
test('fixtures keep ambiguous scores and reject incomplete records',()=>{const x={categories:{'3':{fixtures:[{rows:[['1','2','LOCAL','-','vs','2','VISITANTE','Campo 1','1/12/2026'],['2','3','A','3','vs','0','B','Campo 2','2/12/2026'],['broken']]}]}}};const r=api.fixtureRows(x,'3');assert.equal(r.length,2);assert.match(api.fixtureScore(r[0]),/sin confirmar/);assert.equal(api.fixtureScore(r[1]),'3 – 0');assert.equal(api.fixtureRows(null,'3').length,0);assert.equal(api.fixtureRows({categories:{'3':{fixtures:{}}}},'3').length,0)});
test('CSV sports fields only, escaped spreadsheet expressions',()=>{const csv=api.reportCSV([{round:'1',home:'=test',away:'Club "B"',homeScore:'1',awayScore:'2',field:'Campo 1',date:'12/12/2026',CURP:'DO_NOT_EXPORT'}]);assert.match(csv,/'=test/);assert.match(csv,/Club ""B""/);assert.doesNotMatch(csv,/CURP|DO_NOT_EXPORT/);assert.match(csv,/1 – 2/)});
test('home classification crests constrained independently of intrinsic dimensions',()=>{const css=readFileSync(locate('src/league-parity.css'),'utf8');assert.match(css,/\.v65-table-logo img\{[^}]+max-width:32px!important[^}]+max-height:32px!important/);assert.match(css,/\.v65-table-row\{[^}]+grid-template-columns:24px minmax\(0,1fr\)/);assert.match(css,/order:9996!important/);assert.doesNotMatch(css,/position:fixed/)});
test('summary uses static sports data and internal links only',()=>{assert.doesNotMatch(script,/method:\s*['"](?:POST|PUT|DELETE)/i);assert.match(script,/dashboard-verified.json/);assert.match(script,/official-live.json/);assert.doesNotMatch(script,/juventinorosasliga\.com|Consultar categoría original|Ver cédula/);assert.match(script,/#[/]scorers/);assert.match(script,/#[/]competition/);assert.match(script,/No incluye CURP ni documentos personales/)});

test('mobile category logos and wide mobile menu are explicitly bounded',()=>{const css=readFileSync(locate('src/league-parity.css'),'utf8');assert.match(css,/\.v12-category-grid \.v12-category-logo\{[^}]*max-height:42px!important/);assert.match(css,/html:is\(\.preview-mobile,\.preview-apk\):not\(\.ljpc-unified-pc\) #screen>\.v19-more-page\{display:block!important/)});
test('weekly report uses inclusive local Monday to Sunday and validates actual dates',()=>{
 assert.deepEqual(Array.from(api.weekRange(new Date(2026,11,26,12))),['2026-12-21','2026-12-27']);
 assert.deepEqual(Array.from(api.weekRange(new Date(2027,0,1,12))),['2026-12-28','2027-01-03']);
 assert.equal(api.fixtureIso('06/12/2026 10:00'),'2026-12-06');assert.equal(api.fixtureIso('31/02/2026'),'');assert.equal(api.fixtureIso('29/02/2024'),'2024-02-29');
 const raw={categories:{'3':{fixtures:[{rows:[['a','Final','SAN JOSE FC','3','vs','6','LINCES','Campo 1','06/12/2026 10:00'],['b','12','A','-','vs','-','B','Campo 2','07/12/2026 10:00']]}]},'4':{fixtures:[{rows:[['c','Final','SAN JOSE JRS','2','vs','4','TAVERA FC','Campo 1','06/12/2026 12:00']]}]}}};
 const all=['3','4'].flatMap(id=>api.fixtureRows(raw,id)),shown=api.filterDateRange(all,'2026-12-06','2026-12-06');
 assert.equal(shown.length,2);assert.equal(shown[0].category,'Primera Fuerza');assert.equal(shown[1].category,'Segunda Fuerza');assert.match(api.reportCSV(shown),/Segunda Fuerza/);
 assert.equal(api.filterDateRange(all,'2026-12-08','2026-12-06').length,0);assert.equal(api.filterDateRange(all,'2026-12-21','2026-12-27').length,0);
});
