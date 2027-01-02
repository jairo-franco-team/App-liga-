import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/league-advertisements.js',import.meta.url),'utf8');
for(const mode of ['stale','numeric','changed','wrongVisibility','readError']){
 test('Verificación de anuncio sin duplicar la escritura: '+mode,async()=>{
  let reads=0,writes=0;
  const payload={title:'Prueba',body:'Texto',mediaUrl:'https://example.org/foto.jpg',enabled:false,example:true};
  const window={LJR_MEDIA:{api:async(path,opts)=>{
   if(opts?.method==='PUT'){writes++;return}
   reads++;
   if(mode==='readError')throw Error('Sesión caducada');
   if(mode==='stale'&&reads<3)return {items:[]};
   return {items:[{id:'a',published:mode==='numeric'?0:mode==='wrongVisibility',payload:{...payload,body:mode==='changed'?'Otro':payload.body}}]};
  }}};
  vm.runInNewContext(source.replace('window.LJR_ADVERTISEMENTS={','window.putAd=putAd;window.LJR_ADVERTISEMENTS={'),{window,document:{readyState:'loading',addEventListener(){}},URL,Date,Intl,setTimeout:fn=>fn()});
  const result=window.putAd('a',payload,0,false);
  if(mode==='changed')await assert.rejects(result,/texto/);
  else if(mode==='wrongVisibility')await assert.rejects(result,/publicación/);
  else if(mode==='readError')await assert.rejects(result,/Sesión caducada/);
  else assert.equal((await result).id,'a');
  assert.equal(writes,1);
  assert.equal(reads,['numeric','readError'].includes(mode)?1:3);
 });
}
