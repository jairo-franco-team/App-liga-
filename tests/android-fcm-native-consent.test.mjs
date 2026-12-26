import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const enrollment=source('native/android/LigaFcmEnrollment.java'),pluginCode=source('native/android/LigaFcmPlugin.java');
function harness(plugin,permission){
 const storage=new Map(),elements={
  '[data-v1082-state]':{},'[data-v1082-toggle]':{dataset:{}},'[data-v1082-save]':{},
  '[data-v1082-self-test]':{},'[data-v1082-status]':{},'[data-v1082-category]':{value:'all'},
  '[data-v1082-field]':{value:''},'[data-v1082-team]':{value:''}
 };
 const root={querySelector:s=>elements[s],querySelectorAll:()=>[{value:'jornada'}]};
 const window={Capacitor:{isNativePlatform:()=>true,isPluginAvailable:()=>!!plugin,
  Plugins:{LigaFcm:plugin,LigaNotifications:permission}},addEventListener(){}};
 const document={querySelector:()=>null,addEventListener(){},readyState:'loading'};
 const code=source('src/v1082-push-notifications.js').replace(/\}\)\(\);\s*$/, 
  'window.__test={syncState,nativeEnable,nativeDisable,nativeSave};})();');
 vm.runInNewContext(code,{window,document,localStorage:{getItem:k=>storage.get(k),
  setItem:(k,v)=>storage.set(k,v)},location:{hash:'#/notifications'}});
 return {methods:window.__test,root,elements};
}
test('Native panel only reads state on mount; no permission, token or opt-in requested',async()=>{
 let reads=0;
 const h=harness({state:async()=>{reads++;return {available:true,consented:false}}});
 await h.methods.syncState(h.root);
 assert.equal(reads,1);
 assert.equal(h.elements['[data-v1082-toggle]'].dataset.nativeAction,'enable');
 assert.equal(h.elements['[data-v1082-self-test]'].hidden,true);
});
test('APK without optional Firebase does not fall back to browser subscription',async()=>{
 const h=harness(null);
 await h.methods.syncState(h.root);
 assert.equal(h.elements['[data-v1082-toggle]'].disabled,true);
 assert.match(h.elements['[data-v1082-state]'].textContent,/no configurado/);
});
test('Android opt-in requests OS permission then sends explicit consent and filters, not secrets',async()=>{
 const calls=[];
 const p={checkPermission:async()=>({granted:false}),requestPermission:async()=>{calls.push('permission');return {granted:true}}};
 const plugin={enable:async args=>{calls.push(args);return {active:true}}};
 const h=harness(plugin,p);
 await h.methods.nativeEnable(h.root,plugin);
 assert.equal(calls[0],'permission');
 assert.equal(calls[1].consent,true);
 assert.deepEqual(Object.keys(calls[1]).sort(),['consent','preferences']);
 assert.match(h.elements['[data-v1082-status]'].textContent,/falta comprobar/);
});
test('Denied OS permission prevents native enrollment',async()=>{
 let calls=0;
 const p={checkPermission:async()=>({granted:false,blocked:true})};
 const plugin={enable:async()=>{calls++;return {active:true}}};
 const h=harness(plugin,p);
 await assert.rejects(()=>h.methods.nativeEnable(h.root,plugin),/Permite/);
 assert.equal(calls,0);
});
test('Offline revocation stays visibly pending and may be completed without a new subscription',async()=>{
 const plugin={disable:async()=>({pendingRevocation:true}),state:async()=>({pendingRevocation:true,available:false})};
 const h=harness(plugin);
 await h.methods.nativeDisable(h.root,plugin);
 assert.match(h.elements['[data-v1082-status]'].textContent,/No se confirmó la baja/);
 await h.methods.syncState(h.root);
 assert.equal(h.elements['[data-v1082-toggle]'].dataset.nativeAction,'disable');
 assert.equal(h.elements['[data-v1082-toggle]'].textContent,'Completar baja');
 assert.equal(h.elements['[data-v1082-save]'].disabled,true);
});
test('Native credential never exported to UI; persisted encrypted in no-backup storage and no redirects',()=>{
 assert.match(enrollment,/AndroidKeyStore/);
 assert.match(enrollment,/AES\/GCM\/NoPadding/);
 assert.match(enrollment,/getNoBackupFilesDir/);
 assert.match(enrollment,/new SecureRandom\(\).nextBytes/);
 assert.match(enrollment,/setInstanceFollowRedirects\(false\)/);
 const summary=enrollment.slice(enrollment.indexOf('private static JSONObject summary'),enrollment.indexOf('// All state writes'));
 assert.doesNotMatch(summary,/"secret"|"token"|tokenHash/);
 assert.match(pluginCode,/AlertDialog\.Builder/);
 assert.match(pluginCode,/call.getBoolean\("consent", false\)/);
});
test('Local opt-out is saved before network revocation; refresh requires existing consent and never auto-enrolls',()=>{
 const disable=enrollment.slice(enrollment.indexOf('static synchronized JSONObject disable'),enrollment.indexOf('static synchronized boolean mayDisplay'));
 assert.ok(disable.indexOf('write(ctx, stored)')<disable.indexOf('request("/api/fcm/unsubscribe"'));
 const refresh=enrollment.slice(enrollment.indexOf('static synchronized void refresh'),enrollment.indexOf('static synchronized JSONObject disable'));
 assert.match(refresh,/optBoolean\("consent", false\)/);
 assert.match(refresh,/optBoolean\("confirmed", false\)/);
 assert.doesNotMatch(enrollment,/setAutoInitEnabled\(true\)|Log\./);
});
test('Receiver uses data-only privacy gate, service project and native endpoint match repo',()=>{
 const cfg=JSON.parse(source('data/notifications-client.json'));
 assert.ok(enrollment.includes('"'+cfg.apiBaseUrl+'"'));
 assert.match(source('native/android/LigaFirebaseMessagingService.java'),/LigaFcmEnrollment.mayDisplay/);
 const outbound=source('server/notifications/fcm-delivery.mjs');
 assert.match(outbound,/data:\{route:'notifications',[^\n]+title:n.title,body:n.body/);
 assert.doesNotMatch(outbound,/notification:\{title:n.title/);
});
