import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,generateKeyPairSync} from 'node:crypto';
import {initLeagueFcm,installationKey,createFcmEnrollment,dispatchFcmNotice,FCM_PROJECT_ID} from '../server/notifications/fcm-subscriptions.mjs';

const secret=()=>randomBytes(32).toString('base64url');
const auth='Bearer '+secret(),other='Bearer '+secret(),token='sample-token-'.repeat(5);
const preferences={category:'Todas',types:[]};
const normalize=()=>preferences;
const enrolled={installation_key:installationKey(auth),token,category:'Todas',preferences};
const notice={id:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',status:'processing',title:'Aviso',body:'Mensaje',
 approved_by:'presidente',approved_at:new Date().toISOString(),category:'Todas',notice_type:'general'};
const job={...notice,revision:2,channels:['push']};
function account(project=FCM_PROJECT_ID){
 return JSON.stringify({type:'service_account',project_id:project,client_email:'test@'+project+'.iam.gserviceaccount.com',
 token_uri:'https://oauth2.googleapis.com/token',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})});
}
test('FCM opt-in de servidor: apagado por defecto y limitado al proyecto Spark registrado',()=>{
 assert.equal(initLeagueFcm({}),null);
 assert.equal(initLeagueFcm({ENABLE_FCM:'true'}),null);
 assert.equal(initLeagueFcm({ENABLE_FCM:'true',FIREBASE_SERVICE_ACCOUNT_JSON:'{}'}),null);
 assert.equal(initLeagueFcm({ENABLE_FCM:'true',FIREBASE_SERVICE_ACCOUNT_JSON:account('proyecto-equivocado')}),null);
 assert.equal(typeof initLeagueFcm({ENABLE_FCM:'true',FIREBASE_SERVICE_ACCOUNT_JSON:account()},()=>{throw Error('No debe acceder a la red')}).sendApproved,'function');
});
test('Credencial específica por instalación: no se acepta contraseña débil o formato no canónico',()=>{
 assert.match(installationKey(auth),/^[a-f0-9]{64}$/);
 assert.notEqual(installationKey(auth),installationKey(other));
 assert.equal(installationKey('Bearer abc'),null);
 assert.equal(installationKey('Bearer '+'A'.repeat(42)+'B'),null);
});
test('Alta: requiere consentimiento, token válido y no guarda el secreto de instalación',async()=>{
 const calls=[];const pool={query:async(...args)=>{calls.push(args);return {rowCount:1}}};
 const enrollment=createFcmEnrollment({pool,enabled:true,normalizePreferences:normalize});
 assert.equal((await enrollment.subscribe(auth,{token})).status,400);
 assert.equal((await enrollment.subscribe('Bearer invalid',{token,consent:true})).status,401);
 assert.equal((await enrollment.subscribe(auth,{token:'bad',consent:true})).status,400);
 assert.equal((await enrollment.subscribe(auth,{token,consent:true,preferences:[]})).status,400);
 assert.equal(calls.length,0);
 assert.equal((await enrollment.subscribe(auth,{token,consent:true})).status,201);
 assert.equal(calls[0][1][0],installationKey(auth));
 assert.equal(calls[0][1][1],token);
 assert.ok(!JSON.stringify(calls).includes(auth));
});
test('Alta deshabilitada no toca base; baja autenticada sigue disponible',async()=>{
 const calls=[];const pool={query:async(...args)=>{calls.push(args);return {rowCount:1}}};
 const enrollment=createFcmEnrollment({pool,enabled:false,normalizePreferences:normalize});
 assert.equal((await enrollment.subscribe(auth,{token,consent:true})).status,503);
 assert.equal((await enrollment.unsubscribe('')).status,401);
 assert.equal(calls.length,0);
 assert.equal((await enrollment.unsubscribe(auth)).status,200);
 assert.match(calls[0][0],/DELETE FROM ljr_fcm_subscriptions WHERE installation_key=\$1/);
 assert.deepEqual(calls[0][1],[installationKey(auth)]);
});
test('No toma control de token asignado ni devuelve detalles privados',async()=>{
 const enrollment=createFcmEnrollment({pool:{query:async()=>{throw Object.assign(Error(token),{code:'23505'})}},enabled:true,normalizePreferences:normalize});
 const result=await enrollment.subscribe(other,{token,consent:true});
 assert.equal(result.status,409);assert.ok(!JSON.stringify(result).includes(token));
});
function worker({approved=notice,active=enrolled,duplicate=false,failTransport=false,unregistered=false}={}){
 const trace=[],logs=[],sends=[];
 const pool={
  query:async(sql,args)=>{trace.push({sql,args});return {rowCount:1,rows:[enrolled]}},
  connect:async()=>({
   query:async(sql,args)=>{trace.push({sql,args});
    if(sql.includes('FROM ljr_scheduled_notices'))return {rows:approved?[approved]:[]};
    if(sql.includes('FOR UPDATE'))return {rows:active?[active]:[]};
    return {rows:[]};
   },
   release(){trace.push({released:true})}
  })
 };
 const transport={sendApproved:async(payload)=>{
  sends.push(payload);
  if(failTransport)throw Object.assign(Error(token),{status:404,unregistered});
  return {accepted:true};
 }};
 const dependencies={pool,transport,job,matchPreferences:()=>true,
  onceLog:async()=>({inserted:!duplicate,key:'hash'}),
  logStatus:async(...args)=>logs.push(args)};
 return {trace,logs,sends,dependencies};
}
test('Despachador exige aprobación auditada de revisión vigente y consentimiento actual',async()=>{
 const w=worker();assert.equal(await dispatchFcmNotice(w.dependencies),1);
 assert.equal(w.sends.length,1);assert.equal(w.sends[0].approvalVerified,true);
 assert.equal(w.sends[0].subscriptionVerified,true);
 assert.equal(w.logs[0][3],'sent');
 const verification=w.trace.find(x=>x.sql?.includes('FROM ljr_scheduled_notices'));
 assert.match(verification.sql,/n\.revision=\$2/);
 assert.match(verification.sql,/notices:approve/);
 assert.match(verification.sql,/a\.actor=n\.approved_by/);
 assert.deepEqual(verification.args,[job.id,job.revision]);
 assert.ok(w.trace.some(x=>x.sql?.includes('FOR UPDATE')));
 assert.ok(w.trace.some(x=>x.sql==='COMMIT'));
});
test('Aviso no aprobado, suscripción revocada o entrega repetida nunca invocan FCM',async()=>{
 for(const options of [{approved:null},{active:null},{duplicate:true}]){
  const w=worker(options);assert.equal(await dispatchFcmNotice(w.dependencies),0);assert.equal(w.sends.length,0);
 }
 const w=worker();w.dependencies.transport=null;assert.equal(await dispatchFcmNotice(w.dependencies),0);assert.equal(w.trace.length,0);
});
test('El fallo del proveedor no registra tokens; solo UNREGISTERED elimina la suscripción',async()=>{
 for(const unregistered of [false,true]){
  const w=worker({failTransport:true,unregistered});
  await dispatchFcmNotice(w.dependencies);
  assert.equal(w.logs[0][3],'failed');assert.ok(!JSON.stringify(w.logs).includes(token));
  assert.equal(w.trace.some(x=>x.sql?.startsWith('DELETE FROM ljr_fcm_subscriptions')),unregistered);
 }
});
