import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint,metadata,verifyMigration} from '../native/android/verify-migration-candidate.mjs';
const prior='ab'.repeat(32), next='cd'.repeat(32);
const oldApk={packageName:'mx.ligajuventino.app',version:10200,cert:prior};
const candidate={...oldApk,version:10228,cert:next};
test('acepta una firma nueva y declara que no es actualización directa',()=>{
  assert.deepEqual(verifyMigration(oldApk,candidate,next),
    {packageName:'mx.ligajuventino.app',oldVersion:10200,newVersion:10228,oldCert:prior,newCert:next,compatibleInPlace:false});
});
test('acepta huella con mayúsculas y separadores',()=>assert.equal(fingerprint(next.toUpperCase().match(/../g).join(':')),next));
test('rechaza huella ausente, caracteres añadidos y longitud incorrecta',()=>{
  for(const x of [null,'',next+' ',next.slice(1),'GG'.repeat(32)]) assert.throws(()=>fingerprint(x));
});
test('rechaza firma no autorizada',()=>assert.throws(()=>verifyMigration(oldApk,candidate,'ef'.repeat(32)),/huella autorizada/));
test('rechaza reutilizar la firma original en el proceso de migración',()=>assert.throws(()=>verifyMigration(oldApk,{...candidate,cert:prior},prior),/firma no cambió/));
test('rechaza id distinto',()=>assert.throws(()=>verifyMigration(oldApk,{...candidate,packageName:'mx.otra'},next),/Identificador/));
test('rechaza versión antigua, igual o desbordada',()=>{
  for(const version of [10199,10200,2147483648,NaN]) assert.throws(()=>verifyMigration(oldApk,{...candidate,version},next),/versión candidata/);
});
test('lee metadata realista de Android Build Tools',()=>{
  const info=metadata("package: name='mx.ligajuventino.app' versionCode='10228' versionName='V1466x'\nsdkVersion:'23'",
    "Signer #1 certificate DN: CN=Test\nSigner #1 certificate SHA-256 digest: "+next+"\n");
  assert.deepEqual(info,candidate);
});
test('rechaza varios firmantes, falta de firma o paquete incompleto',()=>{
  const pkg="package: name='mx.ligajuventino.app' versionCode='10228'";
  assert.throws(()=>metadata(pkg,"Signer #1 certificate SHA-256 digest: "+prior+"\nSigner #2 certificate SHA-256 digest: "+next));
  assert.throws(()=>metadata(pkg,''));
  assert.throws(()=>metadata('',"Signer #1 certificate SHA-256 digest: "+next));
});

test('acepta el formato de apksigner 37 sin rechazar certificados repetidos por esquema',()=>{
  const pkg="package: name='mx.ligajuventino.app' versionCode='10228'";
  const cert="V2 Signer: certificate SHA-256 digest: "+next+"\nV3 Signer #1 certificate SHA-256 digest: "+next.toUpperCase()+"\n";
  assert.deepEqual(metadata(pkg,cert),candidate);
});
test('rechaza certificados distintos aunque se declaren en diferentes esquemas',()=>{
  const pkg="package: name='mx.ligajuventino.app' versionCode='10228'";
  assert.throws(()=>metadata(pkg,"V2 Signer: certificate SHA-256 digest: "+prior+"\nV3.1 Signer: certificate SHA-256 digest: "+next),/ambigua/);
});
test('rechaza huella incompleta en formato de apksigner 37',()=>{
  const pkg="package: name='mx.ligajuventino.app' versionCode='10228'";
  assert.throws(()=>metadata(pkg,"V3 Signer: certificate SHA-256 digest: "+next.slice(1)),/SHA-256 inválida/);
});
