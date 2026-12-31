import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const official=JSON.parse(read('data/official-live.json'));
const script=read('src/pc-uefa-18-references-20261012.js');
function api(db=official){
 const window={LJR_OFFICIAL_DATA:db,addEventListener(){}};
 const doc={readyState:'loading',baseURI:'https://example.test/App-liga-/',addEventListener(){}};
 const code=script.replace(/\}\)\(\);\s*$/,'window.__test={dateLabel,fixtures,eventCards,dateNav,keepCat};\n})();');
 assert.notEqual(code,script);
 vm.runInNewContext(code,{window,document:doc,location:{hash:'#/pc-fixtures',search:'?mode=desktop'},innerWidth:1440,URL,URLSearchParams,Intl,Date,sessionStorage:{getItem(){return null},setItem(){}}});
 return window.__test;
}
test('Un amistoso sin fecha no rompe los partidos PC ni inventa una fecha',()=>{
 const x=api();x.keepCat('2');
 assert.ok(x.fixtures().some(f=>f.round==='AMISTOSO'&&!f.day));
 assert.doesNotThrow(()=>x.eventCards());
 assert.match(x.eventCards(),/Fecha por confirmar/);
 assert.doesNotThrow(()=>x.dateNav(x.fixtures()));
});
test('Fechas desconocidas, inválidas y fuera de calendario tienen una etiqueta segura',()=>{
 const x=api();
 for(const value of ['',null,'unknown','2027-02-31','2027-13-01','2027-01-99','not-a-date'])assert.equal(x.dateLabel(value),'Fecha por confirmar');
 assert.match(x.dateLabel('2027-01-02'),/2027/);
});
