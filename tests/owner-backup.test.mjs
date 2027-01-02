import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {identity,backupAccess,allowed} from '../server/notifications/backup-access.mjs';
const user={email:'owner@example.org',emailVerified:true,localId:'uid1'};
const digest=createHash('sha256').update(user.email).digest('hex');
const now=Math.floor(Date.now()/1000);
function token(fields={}){return 'test.'+Buffer.from(JSON.stringify({sub:user.localId,email:user.email,email_verified:true,auth_time:now,firebase:{sign_in_provider:'password'},...fields})).toString('base64url')+'.mock'}
const lookup=fields=>async()=>({ok:true,json:async()=>({users:[{...user,...fields}]})});
test('backup requires Firebase lookup, verified address, fresh session and matching UID',async()=>{
 assert.equal(await identity(token(),digest,lookup({})),user.localId);
 assert.equal(await identity(token(),digest,async()=>({ok:false})),null);
 assert.equal(await identity(token(),'different',lookup({})),null);
 for(const change of [{disabled:true},{localId:'uid2'},{emailVerified:false},{validSince:String(now+1)}])assert.equal(await identity(token(),digest,lookup(change)),null);
 for(const change of [{sub:'uid2'},{email_verified:false},{auth_time:now-901},{firebase:{sign_in_provider:'anonymous'}}])assert.equal(await identity(token(change),digest,lookup({})),null);
});
test('backup permits only lists and app drafts',()=>{
 const permit=(method,path,channels)=>allowed({method,route:{path},body:{channels}});
 for(const path of ['/admin/notices','/admin/meetings'])assert.ok(permit('GET',path));
 assert.ok(permit('POST','/admin/notices',['app']));
 for(const path of ['/admin/notices/:id/approve','/admin/roles','/admin/backup','/admin/me','/admin/recipients','/admin/principals','/admin/meetings/:date']){
  for(const method of ['GET','POST','DELETE','PUT'])assert.equal(permit(method,path,['app']),false);
 }
 for(const channels of [[],['sms'],['app','push'],['whatsapp']])assert.equal(permit('POST','/admin/notices',channels),false);
});
test('enrollment requires original owner and revocation blocks the next request',async()=>{
 let linked=false,count=0;
 const db={query:async sql=>{
  if(sql.startsWith('INSERT'))linked=true;
  if(sql.startsWith('DELETE'))linked=false;
  return {rowCount:Number(linked),rows:linked?[{linked_by:'presidente'}]:[]};
 }};
 const access=backupAccess(db,digest,async()=>user.localId);
 const res={status(n){this.code=n;return this},json(){}};
 const req={route:{path:'/admin/notices'},method:'GET',get:()=> 'Bearer respaldo.mock'};
 const read=()=>access.authorize(req,res,()=>{count++});
 await access.link({actor:{secondary:true,owner:false},method:'POST'},res);assert.equal(res.code,403);
 await read();assert.equal(count,0);
 await access.link({actor:{owner:true,subject:'presidente'},method:'POST'},res);
 await read();assert.equal(count,1);assert.equal(req.actor.owner,false);
 await access.link({actor:{owner:true,subject:'presidente'},method:'DELETE'},res);
 await read();assert.equal(count,1);assert.equal(res.code,403);
});

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('independent panel uses Firebase and notices API only and clears private rows on logout',async()=>{
 const nodes=new Map();
 const get=id=>{
  if(!nodes.has(id))nodes.set(id,{hidden:true,value:'',focus(){},reset(){},replaceChildren(...rows){this.rows=rows}});
  return nodes.get(id);
 };
 const document={getElementById:get,querySelectorAll:()=>[],createElement:()=>({})};
 const calls=[];
 const fetch=async (url,opts)=>{
  calls.push({url,opts});
  const data=url.endsWith('/health/ready')?{ownerBackup:true}:url.includes('signInWithPassword')?{idToken:'sample'}:{items:[{title:'Aviso',date:'2027-01-01'}]};
  return {ok:true,json:async()=>data};
 };
 const wait=()=>new Promise(resolve=>setImmediate(resolve));
 vm.runInNewContext(readFileSync('public/presidencia.js','utf8'),{document,window:{addEventListener(){}},fetch,AbortSignal,setTimeout,clearTimeout});
 await wait();assert.equal(get('login').hidden,false);
 get('pass').value='example';get('access').onsubmit({preventDefault(){}});
 await wait();
 try{
  assert.equal(get('panel').hidden,false);assert.equal(get('pass').value,'');
  assert.equal(calls.length,4);
  assert.equal(calls[1].opts.headers.Authorization,undefined);
  for(const call of calls.slice(2)){
   assert.equal(new URL(call.url).hostname,'liga-avisos-api-production-dc421c8a.up.railway.app');
   assert.equal(call.opts.headers.Authorization,'Bearer respaldo.sample');
  }
  assert.equal(get('notices').rows.length,1);
 }finally{get('close').onclick()}
 assert.equal(get('notices').rows.length,0);assert.equal(get('panel').hidden,true);
});

test('president links open the administrative panel, including the legacy address',()=>{
 const html=readFileSync('public/presidencia.html','utf8');
 assert.equal(html.split('./?panel=liga&amp;acceso=presidente').length-1,2);
 const media=readFileSync('public/media-client.js','utf8');
 assert.ok(media.includes("get('panel')==='liga'||new URLSearchParams(location.search).get('acceso')==='presidente'"));
});
test('linking checks both lists with the backup identity before declaring success',async()=>{
 for(const fail of [true,false]){
  const nodes={},get=id=>nodes[id]??={hidden:true,value:'',focus(){},reset(){},replaceChildren(){},reportValidity(){return true}};
  const document={getElementById:get,querySelectorAll:()=>[],createElement:()=>({})};
  const calls=[];
  const fetch=async(url,opts)=>{
   calls.push([url.split('/').pop(),opts.headers.Authorization]);
   return {ok:!(fail&&url.endsWith('/meetings')),json:async()=>({ownerBackup:true,actor:{owner:true},idToken:'sample',items:[]})};
  };
  vm.runInNewContext(readFileSync('public/presidencia.js','utf8'),{document,window:{addEventListener(){}},fetch,AbortSignal,setTimeout,clearTimeout,confirm:()=>true,sessionStorage:{getItem:()=> 'owner-test'}});
  const wait=()=>new Promise(resolve=>setImmediate(resolve));
  await wait();get('link').onclick();await wait();
  try{
   assert.deepEqual(calls.slice(-3),[['backup','Bearer owner-test'],['notices','Bearer respaldo.sample'],['meetings','Bearer respaldo.sample']]);
   assert.equal(get('panel').hidden,fail);
   assert.match(get('status').textContent,fail?/No se pudieron comprobar/:/vinculado y comprobado/);
  }finally{get('close').onclick()}
 }
});

test('reader or secondary cannot link or revoke even with a president display name',async()=>{
 for(const actor of [{role:'lector',name:'Presidente'},{role:'presidente',secondary:true,owner:false}]){
  const nodes={},get=id=>nodes[id]??={hidden:true,open:true,focus(){},reportValidity(){return true}};
  const calls=[];
  const fetch=async(url,options)=>{calls.push([url,options.method]);return {ok:true,json:async()=>({actor,ownerBackup:true})}};
  const document={getElementById:get,querySelectorAll:()=>[]};
  vm.runInNewContext(readFileSync('public/presidencia.js','utf8'),{document,window:{addEventListener(){}},fetch,AbortSignal,setTimeout,clearTimeout,confirm:()=>true,sessionStorage:{getItem:()=> 'session-test'}});
  const wait=()=>new Promise(resolve=>setImmediate(resolve));
  await wait();await get('check').onclick();
  assert.equal(get('controls').hidden,true);
  assert.match(get('authority').textContent,/propietario/);
  get('link').onclick();await wait();get('revoke').onclick();await wait();
  assert.equal(calls.length,4);
  for(const [url,method] of calls.slice(1)){assert.ok(url.endsWith('/admin/me'));assert.equal(method,'GET')}
 }
});

test('temporary owner authorization checks server, keeps reader and closes only the separate session',async()=>{
 for(const verified of [true,false]){
  const nodes={},get=id=>nodes[id]??={hidden:true,open:true,focus(){},reset(){},replaceChildren(){},reportValidity(){return true}};
  const document={getElementById:get,querySelectorAll:()=>[],createElement:()=>({})};
  const calls=[];
  const fetch=async(url,options)=>{
   calls.push({url,options});
   const data=url.endsWith('/login')?{token:'separate',admin:{owner:true}}:url.endsWith('/admin/me')?{actor:{owner:verified}}:{ownerBackup:true};
   return {ok:true,json:async()=>data};
  };
  const sessionStorage={getItem:()=> 'saved-reader'};
  vm.runInNewContext(readFileSync('public/presidencia.js','utf8'),{document,window:{addEventListener(){}},fetch,AbortSignal,setTimeout,clearTimeout,sessionStorage,crypto:{randomUUID:()=> 'test-device'}});
  const wait=()=>new Promise(resolve=>setImmediate(resolve));
  await wait();get('owner-user').value='mock';get('owner-pass').value='mock';
  get('owner-form').onsubmit({preventDefault(){}});
  await wait();
  try{
   assert.equal(get('owner-pass').value,'');
   assert.equal(get('controls').hidden,!verified);
   assert.equal(JSON.parse(calls[1].options.body).remember,false);
   assert.equal(calls[2].options.headers.Authorization,'Bearer separate');
   assert.equal(calls.length,verified?3:4);
  }finally{get('disconnect').onclick()}
  await wait();
  assert.ok(calls[3].url.endsWith('/logout'));
  assert.equal(calls[3].options.headers.Authorization,'Bearer separate');
  assert.equal(get('controls').hidden,true);
  assert.equal(sessionStorage.getItem(),'saved-reader');
 }
});

test('identifies only the current reader and never grants access using a username',async()=>{
 for(const owner of [true,false,undefined]) for(const id of ['same','other']){
  const nodes={},get=id=>nodes[id]??={hidden:true,open:true,focus(){}};
  const document={getElementById:get,querySelectorAll:()=>[]};
  const fetch=async (url,init)=>({ok:true,json:async()=>url.endsWith('/api/me')&&!('X-Firebase-Locale' in init.headers)?{admin:{id,username:'presidente',owner}}:{ownerBackup:true,actor:{id:'same',role:'lector',owner:false}}});
  vm.runInNewContext(readFileSync('public/presidencia.js','utf8'),{document,window:{addEventListener(){}},fetch,AbortSignal,setTimeout,clearTimeout,sessionStorage:{getItem:()=> 'mock'}});
  await get('check').onclick();
  assert.equal(get('authority').textContent.includes('«presidente»'),id==='same');
  assert.match(get('authority').textContent,/lector/);
  assert.match(get('authority').textContent,id!=='same'?/No se pudo confirmar/:owner===true?/sí confirma la propiedad/:owner===false?/no es propietaria/:/no confirmó el cargo/);
  assert.equal(get('controls').hidden,true);
 }
});
