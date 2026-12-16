import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fingerprint,checkSigner,packageInfo,verifyUpgrade} from '../native/android/release-signing.mjs';
const A='a'.repeat(64), B='b'.repeat(64), app='mx.ligajuventino.app';
test('normalize certificate pin; fail closed on missing, bogus or multiple verified signers',()=>{
 assert.equal(fingerprint(A.toUpperCase().match(/../g).join(':')),A);
 assert.throws(()=>fingerprint(''),/SHA-256/);
 assert.equal(checkSigner('Signer #1 certificate SHA-256 digest: '+A+'\n'),A);
 assert.throws(()=>checkSigner('Signer #1 certificate SHA-256 digest: '+A+'\nSigner #2 certificate SHA-256 digest: '+B),/exactamente un/);
});
test('Android package and version are checked independently from signing',()=>{
 const old={...packageInfo("package: name='"+app+"' versionCode='10' versionName='test'"),cert:A};
 assert.throws(()=>packageInfo("package: name='different.app' versionCode='11'"),/identificador/);
 assert.doesNotThrow(()=>verifyUpgrade(old,{...old,version:11n},A));
 assert.throws(()=>verifyUpgrade(old,{...old,version:9n},A),/retrocedió/);
 assert.throws(()=>verifyUpgrade(old,{...old,cert:B},A),/firmas no coinciden/);
});
test('process signs privately, blocks incompatible stable and yields an unpublished preview',()=>{
 const d=mkdtempSync(join(tmpdir(),'test-liga-sign-'));
 try{
  const baseline=join(d,'baseline.apk'), input=join(d,'input.apk'), temp=join(d,'tmp');
  mkdirSync(temp);
  writeFileSync(baseline,JSON.stringify({cert:A,version:10}));writeFileSync(input,JSON.stringify({version:11}));
  const fakeSign=join(d,'apksigner'), fakeAapt=join(d,'aapt2');
  writeFileSync(fakeSign,`#!/usr/bin/env node
const fs=require('node:fs'); const a=process.argv.slice(2),c=a[0];
if(process.env.LJR_ANDROID_KEYSTORE_B64)process.exit(5);
if(c==='sign'){
 const f=a[a.indexOf('--ks')+1];
 if((fs.statSync(f).mode&0o777)!==0o600||!process.env.LJR_ANDROID_KEY_PASSWORD||a.some(x=>x==='test-password'))process.exit(6);
 const p=JSON.parse(fs.readFileSync(a.at(-1),'utf8'));p.cert=process.env.TEST_CERT;
 fs.writeFileSync(a[a.indexOf('--out')+1],JSON.stringify(p));
}else{
 if(process.env.LJR_ANDROID_KEY_PASSWORD||process.env.LJR_ANDROID_STORE_PASSWORD)process.exit(7);
 const p=JSON.parse(fs.readFileSync(a.at(-1),'utf8'));console.log('Signer #1 certificate SHA-256 digest: '+p.cert);
}
`,{mode:0o755});
  writeFileSync(fakeAapt,`#!/usr/bin/env node
const p=JSON.parse(require('node:fs').readFileSync(process.argv.at(-1),'utf8'));
console.log("package: name='mx.ligajuventino.app' versionCode='"+p.version+"'");
`,{mode:0o755});
  let out=join(d,'out.apk');
  const env={...process.env,TMPDIR:temp,APKSIGNER:fakeSign,AAPT2:fakeAapt,LJR_ANDROID_SIGNING_SHA256:A,LJR_ANDROID_KEYSTORE_B64:'YWJj',LJR_ANDROID_KEY_ALIAS:'TEST-ONLY',LJR_ANDROID_KEY_PASSWORD:'test-password',LJR_ANDROID_STORE_PASSWORD:'test-password',TEST_CERT:A};
  const cli=(p,more={})=>spawnSync(process.execPath,[new URL('../native/android/release-signing.mjs',import.meta.url).pathname,input,out,p],{encoding:'utf8',env:{...env,...more}});
  const baseBefore=readFileSync(baseline,'utf8');
  let r=cli(baseline,{LJR_ANDROID_KEYSTORE_B64:''});assert.equal(r.status,1);assert.match(r.stderr,/clave de publicación configurada/);assert.ok(!existsSync(out));
  r=cli(baseline,{LJR_ANDROID_SIGNING_SHA256:B,TEST_CERT:B});assert.equal(r.status,1);assert.match(r.stderr,/no coincide/);assert.ok(!existsSync(out));
  r=cli(baseline,{TEST_CERT:B});assert.equal(r.status,1);assert.match(r.stderr,/candidata no coincide/);assert.ok(!existsSync(out));
  r=cli(baseline);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(readFileSync(out)).cert,A);
  assert.equal(readFileSync(baseline,'utf8'),baseBefore);
  out=join(d,'preview.apk');r=cli('--preview',{LJR_ANDROID_SIGNING_SHA256:B,TEST_CERT:B});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/No publicar/);
  assert.equal(JSON.parse(readFileSync(out)).cert,B);
  assert.deepEqual(readdirSync(temp),[]);
  assert.ok(!r.stderr.includes('test-password'));
 }finally{rmSync(d,{recursive:true,force:true});}
});
