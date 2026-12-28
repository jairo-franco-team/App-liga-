import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

// Never commit, print, or expose the Firebase Android config or FCM device tokens.
// This preflight checks project identity; it does NOT enable FCM delivery.
export const ANDROID_APP_ID='mx.ligajuventino.app';
export const LEAGUE_FIREBASE_PROJECT='liga-juventino-rosas-avisos';
export const LEAGUE_FIREBASE_NUMBER='780257730759';
export const LEAGUE_FIREBASE_APP='1:780257730759:android:90d1e1d0bf3c5046a09ee2';
export function validateAndroidFirebaseConfig(config, appId=ANDROID_APP_ID){
  if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Configuración Firebase Android inválida.');
  if(!/^[a-z][a-z0-9-]{2,80}$/.test(String(config.project_info?.project_id||'')))throw Error('Firebase project_id inválido.');
  if(!/^\d{4,25}$/.test(String(config.project_info?.project_number||'')))throw Error('Firebase project_number inválido.');
  if(!Array.isArray(config.client))throw Error('Firebase client ausente.');
  const matches=config.client.filter(item=>item?.client_info?.android_client_info?.package_name===appId);
  if(matches.length!==1)throw Error('Firebase debe contener exactamente una app Android con paquete '+appId+'.');
  const client=matches[0];
  if(!/^1:\d+:android:[a-fA-F0-9]+$/.test(String(client.client_info?.mobilesdk_app_id||'')))throw Error('Firebase mobilesdk_app_id inválido.');
  if(!Array.isArray(client.api_key)||!client.api_key.length||!client.api_key.every(x=>typeof x?.current_key==='string'&&/^[A-Za-z0-9_-]{20,128}$/.test(x.current_key)))throw Error('Firebase Android api_key ausente o inválida.');
  return {valid:true,appId,projectId:String(config.project_info.project_id)};
}
export function validateLeagueFirebaseConfig(config){
  const result=validateAndroidFirebaseConfig(config);
  const client=config.client.find(c=>c?.client_info?.android_client_info?.package_name===ANDROID_APP_ID);
  if(result.projectId!==LEAGUE_FIREBASE_PROJECT||String(config.project_info.project_number)!==LEAGUE_FIREBASE_NUMBER||client.client_info.mobilesdk_app_id!==LEAGUE_FIREBASE_APP)
    throw Error('La configuración no corresponde al proyecto Firebase Spark registrado de la Liga.');
  return result;
}
// Both protected secret formats work; never show values in logs or errors.
export function parseAndroidFirebaseSecret({encoded='',json=''}={}){
  const base64=String(encoded||'').trim(),raw=String(json||'').trim();
  if(base64&&raw)throw Error('Configura exactamente un secreto Firebase Android (JSON o Base64).');
  if(!base64&&!raw)return null;
  if(base64&&(base64.length>655360||!/^[A-Za-z0-9+/=\s]+$/.test(base64)))
    throw Error('El secreto Firebase Android no tiene formato Base64 válido.');
  if(Buffer.byteLength(raw,'utf8')>49152)throw Error('El secreto JSON de Firebase Android supera 48 KiB.');
  let parsed;
  try{parsed=JSON.parse(raw||Buffer.from(base64,'base64').toString('utf8'))}
  catch{throw Error('El secreto Firebase Android no es JSON válido.');}
  if(parsed?.type==='service_account'||parsed?.private_key||parsed?.client_secret)
    throw Error('Usa google-services.json de Android. No se admiten credenciales de servidor.');
  validateLeagueFirebaseConfig(parsed);
  // FCM only needs the sender, project, app and Android API key.
  // Never copy unrelated apps or additional credentials into Gradle.
  const client=parsed.client.find(c=>c?.client_info?.android_client_info?.package_name===ANDROID_APP_ID);
  return {
    project_info:{project_number:LEAGUE_FIREBASE_NUMBER,project_id:LEAGUE_FIREBASE_PROJECT},
    client:[{
      client_info:{mobilesdk_app_id:LEAGUE_FIREBASE_APP,android_client_info:{package_name:ANDROID_APP_ID}},
      api_key:client.api_key.map(({current_key})=>({current_key}))
    }]
  };
}
export function reportReadiness({configured=false,receiver=false,sender=false,enrollment=false}={}){
  return configured&&receiver&&sender&&enrollment
    ? 'Configuración y código de integración FCM detectados; falta confirmar recepción física con APK cerrada y despliegue'
    : configured?'Configuración Android Firebase válida; Push remoto APK aún requiere integración FCM y prueba física'
    : 'Push remoto APK con app cerrada pendiente de Firebase/FCM; avisos locales siguen disponibles';
}
function main(){
  const parsed=parseAndroidFirebaseSecret({
    encoded:process.env.FIREBASE_ANDROID_CONFIG_B64,
    json:process.env.FIREBASE_ANDROID_CONFIG_JSON
  });
  const configured=Boolean(parsed);
  if(configured){
    console.log('Firebase Android: configuración validada para '+ANDROID_APP_ID+'; no se muestran claves ni identificadores del proyecto.');
  }else{
    console.log('Firebase Android: aún no se configuró FIREBASE_ANDROID_CONFIG_JSON ni FIREBASE_ANDROID_CONFIG_B64 en GitHub Actions.');
  }
  const receiver=fs.existsSync('native/android/LigaFirebaseMessagingService.java');
  // Detectar preparación de código, no credenciales privadas ni despliegue.
  const sender=fs.existsSync('server/notifications/fcm-subscriptions.mjs')&&
    fs.readFileSync('server/notifications/index.mjs','utf8').includes('dispatchFcmNotice({pool,transport:fcmTransport');
  // Esta detección es de código, no confirma ni compilación ni entrega real.
  const enrollment=fs.existsSync('native/android/LigaFcmEnrollment.java')&&
    fs.existsSync('native/android/LigaFcmPlugin.java')&&fs.readFileSync('src/v1082-push-notifications.js','utf8').includes('LigaFcm');
  const status=reportReadiness({configured,receiver,sender,enrollment});
  console.log('Estado real APK: '+status);
  // Only simple public status is propagated to release notes; never any Firebase values.
  if(process.env.GITHUB_ENV)fs.appendFileSync(process.env.GITHUB_ENV,'LJR_APK_FCM_STATUS='+status+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
