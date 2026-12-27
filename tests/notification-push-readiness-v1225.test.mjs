import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../src/v1082-push-notifications.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const begin=source.indexOf('async function syncState(root){');
const end=source.indexOf('async function enable(root){',begin);
assert.ok(begin!==-1&&end>begin,'Debe existir el diagnóstico Web Push');
const extracted=source.slice(begin,end);
// Include the real Android state function and its plugin detector; no stub can
// accidentally bypass the native/Web Push boundary.
const nativeBegin=source.indexOf('function nativeFcm(){');
const nativeEnd=source.indexOf('function supported(){',nativeBegin);
assert.ok(nativeBegin>=0&&nativeEnd>nativeBegin);
const nativeHelpers=source.slice(nativeBegin,nativeEnd);

function setup({supported=true,sub=null,serverError=false,permission='granted',native=false,serverStatus=0}={}){
 const label={textContent:''},toggle={disabled:false,textContent:'',dataset:{}},testButton={disabled:false},saveButton={disabled:false};
 const messages=[];
 let queriedServer=0,queriedSubscription=0;
 const fn=new Function('$','supported','apiBase','server','subscription','keyMatches','status','Notification','window','isNativeApk',
    nativeHelpers+'\n'+extracted+'\nreturn syncState;')(
    s=>s==='[data-v1082-state]'?label:s==='[data-v1082-self-test]'?testButton:s==='[data-v1082-save]'?saveButton:toggle,
    ()=>supported,
    async()=> 'https://push.example.test',
    async(path)=>{queriedServer++;assert.equal(path,'public-key');if(serverError){const e=Error('unavailable');e.status=serverStatus;throw e;}return {publicKey:'vapid-public-key'};},
    async()=>{queriedSubscription++;return sub;},
    ()=>true,
    (_root,message)=>messages.push(message),
    {permission},
    {Capacitor:{isNativePlatform:()=>native}},
    ()=>native
 );
 return {check:()=>fn({}),label,toggle,testButton,saveButton,messages,get requests(){return {server:queriedServer,subscription:queriedSubscription}}};
}

test('Push: comprueba el servidor incluso si no existe una suscripción previa',async()=>{
 const x=setup();
 await x.check();
 assert.equal(x.requests.server,1);
 assert.equal(x.requests.subscription,1);
 assert.match(x.label.textContent,/Servidor Push disponible/);
 assert.match(x.messages.join(' '),/falta activar este dispositivo|Activa avisos/i);
});

test('Push: no dice activo si el servidor no responde',async()=>{
 const x=setup({serverError:true,sub:{endpoint:'https://dummy.example.test'}});
 await x.check();
 assert.match(x.label.textContent,/Servidor Push no disponible/);
 assert.equal(x.toggle.disabled,false);
 assert.equal(x.toggle.dataset.retry,'true');
 assert.equal(x.toggle.textContent,'Reintentar conexión');
 assert.equal(x.testButton.disabled,true);
 assert.equal(x.requests.subscription,0);
});

test('Push: suscripción local no equivale a entrega Android confirmada',async()=>{
 const x=setup({sub:{endpoint:'https://dummy.example.test'}});
 await x.check();
 assert.match(x.label.textContent,/suscripción en este navegador/);
 assert.match(x.messages.join(' '),/prueba real/);
 assert.doesNotMatch(x.label.textContent,/entrega confirmada/i);
});

test('Push: permisos denegados muestran bloqueo y desactivan alta',async()=>{
 const x=setup({permission:'denied'});
 await x.check();
 assert.match(x.label.textContent,/bloqueadas/);
 assert.equal(x.toggle.disabled,true);
});

test('APK Android: no confundir avisos locales y Push remoto FCM',async()=>{
 const x=setup({supported:false,native:true});
 await x.check();
 assert.match(x.label.textContent,/APK Android/);
 assert.match(x.messages.join(' '),/Firebase Cloud Messaging/);
 assert.match(x.messages.join(' '),/Una prueba local no demuestra entrega/);
 assert.equal(x.toggle.disabled,true);
 assert.equal(x.requests.server,0);
 assert.equal(x.requests.subscription,0);
 assert.equal(x.testButton.hidden,true);
 assert.equal(x.testButton.disabled,true);
 assert.equal(x.saveButton.disabled,false);
});

test('APK WebView: Web Push no se activa aunque exponga APIs de navegador',()=>{
 const client=readFileSync(new URL('../src/v1082-push-notifications.js',import.meta.url),'utf8');
 assert.match(client,/function supported\(\)\{return !isNativeApk\(\)/);
 const from=client.indexOf('function isNativeApk(){');
 const to=client.indexOf('function keyBytes(',from);
 assert.ok(from>=0&&to>from);
 const compiled=new Function('window','navigator','isSecureContext',client.slice(from,to)+'return supported();');
 const web={Notification:function(){},PushManager:function(){},Capacitor:{isNativePlatform:()=>false}};
 const navigator={serviceWorker:{}};
 assert.equal(compiled(web,navigator,true),true);
 assert.equal(compiled({...web,Capacitor:{isNativePlatform:()=>true}},navigator,true),false);
});

test('Push: mantiene compatibilidad y cache bust en HTML',()=>{
 assert.doesNotThrow(()=>new Function(source));
 assert.match(html,/v1082-push-notifications\.js\?v=20261010-v1331-native-webview-guard/);
 assert.match(extracted,/server\('public-key'\)/);
 assert.match(extracted,/Notification\.permission==='denied'/);
});

test('Push: distinguish an unpublished 404 service, keep test disabled and allow a safe retry',async()=>{
 const x=setup({serverError:true,serverStatus:404});
 await x.check();
 assert.match(x.messages.join(' '),/HTTP 404/);
 assert.equal(x.toggle.dataset.retry,'true');
 assert.equal(x.toggle.dataset.active,undefined);
 assert.equal(x.testButton.disabled,true);
});
test('Push: retry button only checks server state; it never subscribes, disables or sends',async()=>{
 const source=readFileSync(new URL('../src/v1082-push-notifications.js',import.meta.url),'utf8');
 const begin=source.indexOf("document.addEventListener('click',async event=>{");
 const finish=source.indexOf('\nfunction mount(){',begin);
 const handler=source.slice(begin,finish);
 let listener,checks=0;const toggle={dataset:{retry:'true'},disabled:false,hasAttribute(q){return q==='data-v1082-toggle'},closest(){return panel}};
 const label={textContent:''},panel={querySelectorAll(){return [toggle]},querySelector(){return label}};
 const noAction=()=>assert.fail('A retry must not perform a subscription or delivery action');
 new Function('document','$','status','saveFilters','subscription','disable','enable','syncState','selfTest','isNativeApk',
  'let working=false,basePromise=true;\n'+handler)(
   {addEventListener(_e,cb){listener=cb;}},
   ()=>label,
   (_root,message)=>{label.textContent=message;},
   noAction,noAction,noAction,noAction,
   async()=>{checks++;label.textContent='Servidor no disponible';},
   noAction,()=>false
 );
 await listener({target:{closest(){return toggle}},preventDefault(){}});
 assert.equal(checks,1);
 assert.equal(label.textContent,'Servidor no disponible');
});


test('Push: URL única de Railway para fuente, web compilada, demo y APK',()=>{
 const primary=['data/notifications-client.json','public/data/notifications-client.json','demo/data/notifications-client.json'];
 const fallback=['public/push-config.json','demo/push-config.json'];
 const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
 const expected="https://liga-avisos-api-production.up.railway.app";
 for(const path of primary)assert.equal(read(path).apiBaseUrl,expected,path);
 for(const path of fallback)assert.equal(read(path).apiBase,expected,path);
});
