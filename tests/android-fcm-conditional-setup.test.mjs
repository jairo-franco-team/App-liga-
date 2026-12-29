import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {configureOptionalFirebase} from '../native/android/configure-fcm.mjs';

function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ljr-fcm-'));
 const android=path.join(root,'android'),app=path.join(android,'app');
 fs.mkdirSync(path.join(app,'src/main'),{recursive:true});
 fs.mkdirSync(path.join(root,'native/android'),{recursive:true});
 fs.writeFileSync(path.join(android,'build.gradle'),
   "buildscript { repositories { google() } dependencies { classpath 'com.android.tools.build:gradle:8.7.2' } }");
 fs.writeFileSync(path.join(app,'build.gradle'),
   "apply plugin: 'com.android.application'\nandroid { namespace 'mx.ligajuventino.app' }\ndependencies { implementation 'androidx.core:core:1.13.1' }");
 fs.writeFileSync(path.join(app,'src/main/AndroidManifest.xml'),
   '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:label="Liga"></application></manifest>');
 for(const name of ['LigaFirebaseMessagingService','LigaFcmEnrollment','LigaFcmPlugin'])
  fs.writeFileSync(path.join(root,'native/android',name+'.java'),'package mx.ligajuventino.app; public class '+name+' {}');
 const javaDir=path.join(app,'src/main/java/mx/ligajuventino/app');
 fs.mkdirSync(javaDir,{recursive:true});
 fs.writeFileSync(path.join(javaDir,'MainActivity.java'),'class MainActivity { void onCreate(){ registerPlugin(LigaNotificationsPlugin.class); }}');
 const files=[
  'android/build.gradle',
  'android/app/build.gradle',
  'android/app/src/main/AndroidManifest.xml'];
 const read=f=>fs.readFileSync(path.join(root,f),'utf8');
 return {root,read,files,clean:()=>fs.rmSync(root,{recursive:true,force:true})};
}
const fake=()=>({
 project_info:{project_number:'780257730759',project_id:'liga-juventino-rosas-avisos'},
 client:[{client_info:{mobilesdk_app_id:'1:780257730759:android:90d1e1d0bf3c5046a09ee2',
  android_client_info:{package_name:'mx.ligajuventino.app'}},
  api_key:[{current_key:'synthetic-key-only-for-unit-tests'}]}]
});
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64');

test('Sin configuración Firebase: no se modifica el proyecto Android ni se registra token',()=>{
 const f=fixture();try{
  const before=f.files.map(f.read);
  assert.deepEqual(configureOptionalFirebase({root:f.root}),{configured:false,autoRegistration:false});
  assert.deepEqual(f.files.map(f.read),before);
  assert.equal(fs.existsSync(path.join(f.root,'android/app/google-services.json')),false);
 }finally{f.clean()}
});

test('Firebase de otro paquete o JSON corrupto falla sin escribir ficheros',()=>{
 const f=fixture();try{
  const before=f.files.map(f.read);
  const wrong=fake();wrong.client[0].client_info.android_client_info.package_name='mx.otra.app';
  assert.throws(()=>configureOptionalFirebase({root:f.root,encoded:encode(wrong)}),/mx\.ligajuventino\.app/);
  assert.throws(()=>configureOptionalFirebase({root:f.root,encoded:'broken?'}),/Base64/);
  const wrongProject=fake();wrongProject.project_info.project_id='liga-distinta';
  assert.throws(()=>configureOptionalFirebase({root:f.root,encoded:encode(wrongProject)}),/proyecto Firebase Spark/);
  assert.deepEqual(f.files.map(f.read),before);
  assert.equal(fs.existsSync(path.join(f.root,'android/app/google-services.json')),false);
 }finally{f.clean()}
});

test('Firebase válido configura SDK y receptor pero deshabilita auto-registro',()=>{
 const f=fixture();try{
  const secret=encode(fake());
  assert.deepEqual(configureOptionalFirebase({root:f.root,encoded:secret}),
   {configured:true,autoRegistration:false});
  assert.match(f.read('android/build.gradle'),/google-services:4\.4\.4/);
  assert.match(f.read('android/app/build.gradle'),/firebase-bom:34\.11\.0/);
  assert.match(f.read('android/app/build.gradle'),/firebase-messaging/);
  assert.match(f.read('android/app/build.gradle'),/apply plugin: 'com\.google\.gms\.google-services'/);
  const manifest=f.read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest,/firebase_messaging_auto_init_enabled" android:value="false"/);
  assert.match(manifest,/firebase_analytics_collection_enabled" android:value="false"/);
  assert.match(manifest,/android:exported="false"/);
  assert.match(manifest,/com\.google\.firebase\.MESSAGING_EVENT/);
  assert.ok(fs.existsSync(path.join(f.root,'android/app/google-services.json')));
  assert.ok(fs.existsSync(path.join(f.root,'android/app/src/main/java/mx/ligajuventino/app/LigaFirebaseMessagingService.java')));
  const java='android/app/src/main/java/mx/ligajuventino/app/';
  assert.match(f.read(java+'MainActivity.java'),/registerPlugin\(LigaFcmPlugin.class\)/);
  assert.ok(fs.existsSync(path.join(f.root,java+'LigaFcmPlugin.java')));
  assert.ok(fs.existsSync(path.join(f.root,java+'LigaFcmEnrollment.java')));
  configureOptionalFirebase({root:f.root,encoded:secret});
  assert.equal(f.read(java+'MainActivity.java').split('registerPlugin(LigaFcmPlugin.class);').length,2);
  assert.equal(f.read('android/build.gradle').split('com.google.gms:google-services:').length,2);
  assert.equal(f.read('android/app/build.gradle').split('com.google.firebase:firebase-messaging').length,2);
  assert.equal(manifest.includes('firebase_messaging_auto_init_enabled'),true);
 }finally{f.clean()}
});


test('Plantilla Capacitor con Google Services preincluido normaliza una sola versión',()=>{
 const f=fixture();try{
  const rootGradle='android/build.gradle';
  const appGradle='android/app/build.gradle';
  fs.writeFileSync(path.join(f.root,rootGradle), f.read(rootGradle).replace('dependencies {','dependencies { classpath "com.google.gms:google-services:4.4.2"\n'));
  fs.appendFileSync(path.join(f.root,appGradle),"\ntry { if (file('google-services.json').text) { apply plugin: 'com.google.gms.google-services' } } catch(Exception e) {}\n");
  assert.deepEqual(configureOptionalFirebase({root:f.root,encoded:encode(fake())}),{configured:true,autoRegistration:false});
  assert.match(f.read(rootGradle),/classpath 'com\.google\.gms:google-services:4\.4\.4'/);
  assert.equal(f.read(rootGradle).match(/com\.google\.gms:google-services:/g).length,1);
  assert.equal(f.read(appGradle).match(/apply plugin: 'com\.google\.gms\.google-services'/g).length,1);
  configureOptionalFirebase({root:f.root,encoded:encode(fake())});
  assert.equal(f.read(rootGradle).match(/com\.google\.gms:google-services:/g).length,1);
 }finally{f.clean()}
});

test('Declaraciones Google Services ambiguas no modifican el proyecto',()=>{
 const f=fixture();try{
  const rootGradle='android/build.gradle';
  fs.writeFileSync(path.join(f.root,rootGradle), f.read(rootGradle).replace('dependencies {',"dependencies { classpath 'com.google.gms:google-services:4.4.2'\nclasspath 'com.google.gms:google-services:4.4.3'\n"));
  const before=f.files.map(f.read);
  assert.throws(()=>configureOptionalFirebase({root:f.root,encoded:encode(fake())}),/ambigua/);
  assert.deepEqual(f.files.map(f.read),before);
  assert.equal(fs.existsSync(path.join(f.root,'android/app/google-services.json')),false);
 }finally{f.clean()}
});

test('Receptor de origen solo recibe avisos oficiales data-only con consentimiento vigente',()=>{
 const source=fs.readFileSync(new URL('../native/android/LigaFirebaseMessagingService.java',import.meta.url),'utf8');
 assert.match(source,/FirebaseMessagingService/);
 assert.match(source,/"official"\.equals\(data\.get\("type"\)\)/);
 assert.match(source,/"notifications"\.equals\(data\.get\("route"\)\)/);
 assert.match(source,/POST_NOTIFICATIONS/);
 assert.match(source,/putExtra\("ljr_route", "notifications"\)/);
 assert.match(source,/LigaFcmEnrollment.mayDisplay/);
 assert.match(source,/message.getNotification\(\) != null/);
 assert.match(source,/LigaFcmEnrollment.refresh/);
 assert.doesNotMatch(source,/Log\.|getToken\(|https?:\/\/|\.send\(|FirebaseMessaging\.getInstance/);
});

test('La configuración JSON directa instala receptor sin auto-alta y rechaza dos secretos',()=>{
 const f=fixture();try{
  const json=JSON.stringify(fake(),null,2);
  const before=f.files.map(f.read);
  assert.throws(()=>configureOptionalFirebase({root:f.root,json,encoded:encode(fake())}),/exactamente un secreto/);
  assert.deepEqual(f.files.map(f.read),before);
  assert.equal(fs.existsSync(path.join(f.root,'android/app/google-services.json')),false);
  assert.deepEqual(configureOptionalFirebase({root:f.root,json}),{configured:true,autoRegistration:false});
  assert.deepEqual(JSON.parse(f.read('android/app/google-services.json')),fake());
  assert.match(f.read('android/app/src/main/AndroidManifest.xml'),/firebase_messaging_auto_init_enabled" android:value="false"/);
 }finally{f.clean()}
});
