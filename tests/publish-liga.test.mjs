import {test} from 'node:test';
import assert from 'node:assert/strict';
import {launch} from '../public/publicar-liga.mjs';
test('PC publisher rejects untrusted requests and stale changes',async t=>{
 let writes=0;
 const {url,server}=await launch({'/anuncios.html':'<head>'},async payload=>{
  if(payload){writes++;return {content:{sha:'c'.repeat(40)}}}
  return {sha:'a'.repeat(40)};
 });
 t.after(()=>server.close());
 const origin=new URL(url).origin,js=await (await fetch(origin+'/equipo.js')).text();
 const key=js.match(/"X-Editor":"([a-f0-9]+)"/)[1];
 const send=(headers={},body={version:1,items:[]})=>fetch(origin+'/guardar',{method:'POST',headers:{origin,'Content-Type':'application/json','If-Match':'a'.repeat(40),'X-Editor':key,...headers},body:JSON.stringify(body)}).then(r=>r.status);
 assert.equal(await send({origin:'https://example.org'}),403);
 assert.equal(await send({'X-Editor':''}),403);
 assert.equal(await send({'If-Match':'b'.repeat(40)}),409);
 assert.equal(await send({}, {version:2}),400);
 assert.equal(writes,0);
 assert.equal(await send(),200);
 assert.equal(writes,1);
});
