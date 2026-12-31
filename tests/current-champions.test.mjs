import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../public/data/current-champions.json',import.meta.url),'utf8'));
const js=readFileSync(new URL('../src/current-champions.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/current-champions.css',import.meta.url),'utf8');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const values=new Map();
const window={localStorage:{getItem:k=>values.get(k)},sessionStorage:{getItem:k=>values.get(k)}};
const document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(js,{window,document,URL});
const api=window.LJR_CURRENT_CHAMPIONS;
test('Only official confirmed champion records; all five category choices',()=>{
 const normalized=api.normalise(data);
 const expected={'1':['LA ESPERANZA','2','65fe7c4015a99165afd3ce1118a80c6bd4836b142380a488a2e30a6affa4461b'],'3':['LINCES','3','6c8a65c6ca1b1c671df4eea426547764e8e258f26f058d02cd35062571e3a2ee'],'4':['TAVERA FC','5','39a52e077fdfb4471c551f4e509fb0094afb9567d0345ffa78222f4a0bfc3536'],'5':['LA CANCHITA DEPORTES','4','54005d0b60df611a4955f5cf4a5709856613f42a302a6a80058e88c3bb66e66a']};
 assert.equal(normalized.size,4);assert.equal(normalized.has('2'),false);
 assert.equal(Object.keys(api.categories).length,5);
 for(const [id,[team,sourceId,hash]] of Object.entries(expected)){
  const x=normalized.get(id);assert.equal(x.team,team);
  assert.equal(x.source,'https://www.juventinorosasliga.com/s/campeon/'+sourceId+'/');
  assert.equal(x.poster,x.source+'imagen.png');assert.ok(x.logo.endsWith('.webp'));assert.ok(x.description);
  assert.match(x.posterLocal,/^assets\/season-2026\/champions\/[a-z0-9-]+\.png$/);
  const image=readFileSync(new URL('../public/'+x.posterLocal,import.meta.url));assert.equal(image.subarray(1,4).toString(),'PNG');assert.equal(createHash('sha256').update(image).digest('hex'),hash);
 }
});
test('Invalid or untrusted records are rejected',()=>{
 assert.equal(api.normalise({version:2,items:[]}),null);
 const record=data.items[0];for(const x of [{...record,poster:'javascript:alert(0)'},{...record,source:'https://other.invalid/'},{...record,logo:'../../unsafe'},{...record,posterLocal:'https://unknown.invalid/x.png'},{...record,posterLocal:'../../unsafe.png'},{...record,categoryId:'99'}])assert.equal(api.normalise({version:1,items:[x]}).size,0);
});
test('Competition uses active category in desktop and mobile, homepage independently',()=>{
 values.set('ljpc-selected-category','4');values.set('v12-fixture-cat','5');values.set('ljr-champion-category','2');
 assert.equal(api.categoryFor('pc-fixtures',true),'4');assert.equal(api.categoryFor('competition',false),'5');assert.equal(api.categoryFor('home',true),'2');
});
test('Champion card uses the bundled original artwork and logo; no redirects, fixed header or footer changes',()=>{
 assert.match(js,/poster\.src=localUrl\(item\.posterLocal\)/);assert.match(js,/logo\.src=localUrl\(item\.logo\)/);
 assert.doesNotMatch(js,/\.href=item\.(poster|source)|\.src=item\.poster|Ver publicación original|Consultar categoría en la liga/);
 assert.match(css,/object-fit:contain!important/);assert.match(css,/ljr-champion-poster\{display:block;width:100%!important/);assert.match(css,/html:not\(\.ljpc-unified-pc\) #screen #ljr-current-champions \.ljr-champion-card\{grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/body\.lj-desktop > #ljr-current-champions/);assert.match(css,/order:9997!important/);
 assert.doesNotMatch(css,/position\s*:\s*(fixed|sticky)/);
 assert.equal((index.match(/src\/current-champions\.js\?/g)||[]).length,1);
});

test('Android recupera carteles publicados desde la web azul si faltan en el paquete',()=>{
 const start=js.indexOf('const native=()=>'),end=js.indexOf('function categoryFor(');
 assert.ok(start>0&&end>start);
 const scope={window:{Capacitor:{isNativePlatform:()=>true}},location:{protocol:'https:'},URL};
 const fallback=vm.runInNewContext(js.slice(start,end)+';imageFallback',scope);
 let handler,failed=0;const image={src:'local',addEventListener:(event,fn)=>{assert.equal(event,'error');handler=fn}};
 fallback(image,'assets/season-2026/champions/la-canchita-copa-2026.png',()=>failed++);
 handler();assert.equal(image.src,'https://jairo-franco-team.github.io/App-liga-/assets/season-2026/champions/la-canchita-copa-2026.png');assert.equal(failed,0);
 handler();assert.equal(failed,1);
});
