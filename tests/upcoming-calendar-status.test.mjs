import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const instrumented=readFileSync(new URL('../src/v103-home-calendar-restore.js',import.meta.url),'utf8').replace(/\}\)\(\);\s*$/, 'globalThis.__test={homeUpcomingMarkup,loadOfficial,emptyUpcomingMessage,matchList,calendarGames,setCategory:id=>{selectedCalendarCategory=id}};\n})();');
const fixedDate=class extends Date{constructor(...args){super(...(args.length?args:[2026,11,26,12]))}};
function read(fixture){return {categories:{'3':{fixtures:[{rows:[]}]},'4':{fixtures:[{rows:fixture?[fixture]:[]}]}}}}
function open(data,fetcher){
 const context={window:{LJR_OFFICIAL_DATA:data,addEventListener(){}},document:{querySelector(){return null},addEventListener(){}},location:{hash:'#/home'},Date:fixedDate,AbortSignal,setTimeout(){},requestAnimationFrame(){},localStorage:{getItem(){return null}},fetch:fetcher};
 vm.runInNewContext(instrumented,context);return context.__test;
}
test('valid empty official schedule stops loading and keeps calendar available',async()=>{
 const data=read(['1','Final','LOCAL','2','vs','1','VISITANTE','Campo 1','06/12/2026 10:00']);const api=open(data,async()=>({ok:true,json:async()=>data}));await api.loadOfficial();
 assert.match(api.homeUpcomingMarkup(),/No hay próximos partidos con fecha confirmada/);
 assert.match(api.homeUpcomingMarkup(),/data-safe-route="v4-calendar"/);
 assert.doesNotMatch(api.homeUpcomingMarkup(),/Cargando/);assert.match(api.matchList('2026-12-26'),/No hay partidos oficiales publicados/);
});
test('network failure does not look like verified empty schedule or remain loading',async()=>{
 let reject;const api=open(null,()=>new Promise((resolve,r)=>{reject=r}));
 assert.match(api.emptyUpcomingMessage(),/Cargando/);
 const pending=api.loadOfficial();reject(new Error('offline'));await pending;
 assert.match(api.homeUpcomingMarkup(),/No fue posible consultar el rol oficial/);assert.doesNotMatch(api.homeUpcomingMarkup(),/No hay próximos partidos/);
});
test('home shows upcoming games across categories despite a calendar filter',async()=>{
 const data=read(['1','1','TAVERA FC','-','vs','-','LINCES','Campo 1','27/12/2026 12:00']);
 const api=open(data,async()=>({ok:true,json:async()=>data}));await api.loadOfficial();api.setCategory('3');
 assert.equal(api.calendarGames().length,0);assert.match(api.homeUpcomingMarkup(),/TAVERA FC/);assert.match(api.homeUpcomingMarkup(),/LINCES/);assert.doesNotMatch(api.homeUpcomingMarkup(),/No hay próximos partidos/);
});
