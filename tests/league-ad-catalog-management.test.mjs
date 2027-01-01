import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('src/league-advertisements.js'),window={},document={readyState:'loading',addEventListener(){},baseURI:'https://example.test/'};
vm.runInNewContext(source,{window,document,location:{protocol:'https:'},URL,Date,Intl});
const ads=window.LJR_ADVERTISEMENTS;
const catalog=JSON.parse(read('tests/fixtures/league-ads-examples.json')).items;
const copy=x=>JSON.parse(JSON.stringify(x));
function override(ad,changes={}){
 const {id,...payload}=ad;
 return {id:ads.catalogRecordId(id),kind:'news',published:true,revision:1,payload:{...payload,...changes}};
}
test('Todos los anuncios del catálogo tienen identidad editable sin colisiones',()=>{
 const ids=catalog.map(x=>ads.catalogRecordId(x.id));
 assert.equal(ids.length,9);assert.equal(new Set(ids).size,ids.length);
 for(let i=0;i<ids.length;i++)assert.equal(ads.catalogId({id:ids[i]}),catalog[i].id);
 for(const bad of ['',null,'a/b','a:b','a'.repeat(71)])assert.equal(ads.catalogRecordId(bad),'');
 assert.equal(ads.catalogId({id:'content:ad-new'}),'');
});
test('Editar texto e imagen sustituye el original sin duplicarlo',()=>{
 const ad=catalog[0],edit=override(ad,{title:'Comercio de prueba',body:'Texto nuevo',mediaUrl:'https://example.test/nueva.jpg',image:'https://example.test/nueva.jpg'});
 const rows=copy(ads.mergeAdSources([edit],catalog));
 assert.equal(rows.length,catalog.length);
 assert.equal(rows.find(x=>x.id===ad.id).title,'Comercio de prueba');
 assert.equal(rows.find(x=>x.id===ad.id).mediaUrl,'https://example.test/nueva.jpg');
 assert.equal(rows.some(x=>x.id===edit.id),false);
 assert.equal(catalog[0].title,ad.title,'No se modifica el catálogo original');
});
test('Pausar, retirar y reactivar conserva una anulación pública sin resucitar ejemplos',()=>{
 const ad=catalog[0],paused=override(ad,{enabled:false});
 const merged=ads.mergeAdSources([paused],catalog);
 assert.equal(merged.find(x=>x.id===ad.id).enabled,false);
 assert.equal(ads.eligible(merged,'home','2026-12-31').some(x=>x.id===ad.id),false);
 const admin=ads.adminAdRows([paused],catalog).find(x=>x.catalogId===ad.id);
 assert.equal(admin.revision,1);assert.equal(admin.payload.enabled,false);
 const restored=override(ad,{enabled:true,title:'Restaurado'});
 assert.equal(ads.mergeAdSources([restored],catalog).find(x=>x.id===ad.id).title,'Restaurado');
 assert.equal(ads.adminAdRows([restored],catalog).length,catalog.length);
});
test('Borradores privados no reemplazan anuncios públicos ni se duplican con los del CMS',()=>{
 const ad=catalog[0],draft={...override(ad,{title:'Borrador'}),published:false};
 const ordinary={id:'content:ad-new',kind:'news',published:true,payload:{title:'Nuevo',body:'Texto',enabled:true}};
 const rows=ads.mergeAdSources([draft,ordinary],catalog);
 assert.equal(rows.find(x=>x.id===ad.id).title,ad.title);
 assert.equal(rows.filter(x=>x.id===ordinary.id).length,1);
 assert.equal(ads.adminAdRows([draft,ordinary],catalog).length,catalog.length+1);
});
test('El editor conserva anulaciones y usa subida autenticada con verificación',()=>{
 assert.match(source,/published:published|published\}/);
 assert.match(source,/record\?\.catalogId\?true:payload\.enabled/);
 assert.match(source,/putAd\(x\.id,payload,x\.revision\|\|0,true\)/);
 assert.match(source,/serverUpload:true/);
 assert.match(source,/cms\(\)\.upload\(current\.file/);
 assert.match(source,/content\?admin=1/);
});
