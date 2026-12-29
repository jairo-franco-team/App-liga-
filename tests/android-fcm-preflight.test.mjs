import test from 'node:test';
import assert from 'node:assert/strict';
import {ANDROID_APP_ID,validateAndroidFirebaseConfig,reportReadiness,parseAndroidFirebaseSecret,LEAGUE_FIREBASE_PROJECT,LEAGUE_FIREBASE_NUMBER,LEAGUE_FIREBASE_APP} from '../scripts/android-fcm-preflight.mjs';

const fakeConfig=()=>({
  project_info:{project_number:'123456789012',project_id:'liga-jr-pruebas'},
  client:[{
    client_info:{mobilesdk_app_id:'1:123456789012:android:abcdef0123456789',
      android_client_info:{package_name:ANDROID_APP_ID}},
    api_key:[{current_key:'synthetic-key-for-validation-only-1234'}]
  }]
});
test('Firebase preflight: acepta solo el paquete Android de la Liga',()=>{
  const result=validateAndroidFirebaseConfig(fakeConfig());
  assert.deepEqual(result,{valid:true,appId:ANDROID_APP_ID,projectId:'liga-jr-pruebas'});
});
test('Firebase preflight: rechaza configuración de otra app',()=>{
  const other=fakeConfig();other.client[0].client_info.android_client_info.package_name='mx.otra.app';
  assert.throws(()=>validateAndroidFirebaseConfig(other),/mx\.ligajuventino\.app/);
});
test('Firebase preflight: rechaza duplicados y archivo incompleto',()=>{
  const duplicate=fakeConfig();duplicate.client.push(structuredClone(duplicate.client[0]));
  assert.throws(()=>validateAndroidFirebaseConfig(duplicate),/exactamente una/);
  assert.throws(()=>validateAndroidFirebaseConfig({client:[]}),/project_id/);
  const missing=fakeConfig();delete missing.client[0].api_key;
  assert.throws(()=>validateAndroidFirebaseConfig(missing),/api_key/);
});
test('El informe nunca confunde APK compilada con Push remoto recibido',()=>{
  assert.match(reportReadiness(),/pendiente/);
  assert.match(reportReadiness({configured:true}),/requiere integración FCM/);
  assert.match(reportReadiness({configured:true,receiver:true,sender:true}),/requiere integración FCM/);
  assert.match(reportReadiness({configured:true,receiver:true,sender:true,enrollment:true}),/falta confirmar recepción física/);
  assert.doesNotMatch(reportReadiness(),/Push remoto confirmado/i);
});

const leagueConfig=()=>{
 const value=fakeConfig();
 value.project_info={project_number:LEAGUE_FIREBASE_NUMBER,project_id:LEAGUE_FIREBASE_PROJECT};
 value.client[0].client_info.mobilesdk_app_id=LEAGUE_FIREBASE_APP;
 return value;
};
test('Firebase: acepta JSON directo o Base64 compatible, y permite ausencia de ambos',()=>{
 const value=leagueConfig();
 const json=JSON.stringify(value,null,2);
 assert.deepEqual(parseAndroidFirebaseSecret({json}),value);
 assert.deepEqual(parseAndroidFirebaseSecret({encoded:Buffer.from(json).toString('base64')}),value);
 assert.equal(parseAndroidFirebaseSecret(),null);
});
test('Firebase: rechaza ambos secretos, JSON inválido y proyecto ajeno sin mostrar valores',()=>{
 assert.throws(()=>parseAndroidFirebaseSecret({json:'private-not-json'}),/no es JSON válido/);
 assert.throws(()=>parseAndroidFirebaseSecret({json:'{}',encoded:'e30='}),/exactamente un secreto/);
 assert.throws(()=>parseAndroidFirebaseSecret({json:JSON.stringify(fakeConfig())}),/proyecto Firebase Spark/);
 assert.throws(()=>parseAndroidFirebaseSecret({json:'x'.repeat(49153)}),/48 KiB/);
});

test('Firebase: solo pasa a Gradle la configuración de mensajería de la Liga',()=>{
 const value=leagueConfig();
 value.client[0].api_key[0].extra='omit';
 value.client[0].oauth_client=[{client_id:'omit'}];
 value.client.unshift({client_info:{android_client_info:{package_name:'mx.otra.app'}}});
 value.project_info.extra='omit';
 for(const input of [{json:JSON.stringify(value)},{encoded:Buffer.from(JSON.stringify(value)).toString('base64')}])
  assert.deepEqual(parseAndroidFirebaseSecret(input),leagueConfig());
});
test('Firebase: una clave válida posterior no oculta una primera clave inválida',()=>{
 for(const current_key of [' '.repeat(30),['x'.repeat(30)],'x'.repeat(19),null]){
  const value=leagueConfig();
  value.client[0].api_key.unshift({current_key});
  assert.throws(()=>parseAndroidFirebaseSecret({json:JSON.stringify(value)}),/api_key/);
 }
});
test('Firebase: rechaza credenciales del servidor sin imprimir su contenido',()=>{
 for(const extra of [{type:'service_account'},{private_key:'test-private'},{client_secret:'test-private'}]){
  const json=JSON.stringify({...leagueConfig(),...extra});
  assert.throws(()=>parseAndroidFirebaseSecret({json}),err=>
   /credenciales de servidor/.test(err.message)&&!err.message.includes('test-private'));
 }
});
