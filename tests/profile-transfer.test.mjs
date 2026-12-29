import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync('src/v569-account-auth.js','utf8');
function fixture(){
 const map=new Map(),fields={};
 const get=k=>fields[k]??={value:'',dataset:{},focus(){}};
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const start=source.slice(source.indexOf('const AUTH_KEY'),source.indexOf('function currentDeviceId')).replace(/const \$=.*\n/,'');
 const security=source.slice(source.indexOf('async function pbkdf2'),source.indexOf('async function platformAuthAvailable'));
 const register=source.slice(source.indexOf('async function registerFromPage'),source.indexOf('function showCredentials'));
 const edit=source.slice(source.indexOf('async function saveProfile'),source.indexOf('async function changePassword'));
 const api=Function('localStorage','$','setTimeout',start+security+register+edit+
 'function toast(msg){return msg} function updateMainStoreAccount(){} function setAppUser(){} function showCredentials(){};return {saveProfile,registerFromPage,restoreKit,findAccount,sealProfile,unpackProfile,authState,saveAuth,newPasswordRecord,passwordOk,currentAccount}')(
 storage,get,()=>{});
 const root={isConnected:true,dataset:{},querySelectorAll:()=>[]};
 const field=k=>get('[data-'+k+']');
 async function signup(email,phone){
  for(const [k,v] of Object.entries({email,phone,name:'Lola',password:'test123456',confirm:'test123456'}))field('v569-'+k).value=v;
  field('v569-remember-device').checked=false;
  field('v569-terms').checked=true;
  return api.registerFromPage(root);
 }
 async function reset(code,packet=''){
  field('v569-login-id').value='lola@example.org';
  field('private-code').value=code;
  field('packet').value=packet;
  field('reset-first').value=field('reset-again').value='test567890';
  await api.restoreKit({closest:()=>root});
 }
 return {...api,field,signup,reset,root};
}
test('Alta por correo o teléfono, alias, edición y duplicados',async()=>{
 const a=fixture();
 await a.signup('Lola@example.org','');
 assert.equal(a.findAccount('lola@example.org').name,'Lola');
 for(const [k,v] of Object.entries({name:'Lola Dos',alias:'lola2',phone:'',email:'lola@example.org'}))a.field('v569-edit-'+k).value=v;
 await a.saveProfile(a.root);
 assert.equal(a.findAccount('@lola2').name,'Lola Dos');
 await a.signup('lola@example.org','');
 assert.equal(a.authState().accounts.length,1);
 await a.signup('','5512345678');
 assert.equal(a.findAccount('+52 55 1234 5678').alias,'lola5678');
});
test('Código local incorrecto, válido y ya consumido',async()=>{
 const a=fixture(),code='z'.repeat(32);
 await a.signup('lola@example.org','');
 const state=a.authState();
 state.accounts[0].recovery=await a.newPasswordRecord(code);a.saveAuth(state);
 await a.reset('x'.repeat(32));assert.deepEqual(a.authState(),state);
 await a.reset(code);assert.ok(await a.passwordOk(a.currentAccount(),'test567890'));
 assert.ok(!a.currentAccount().recovery);
 const after=a.authState();await a.reset(code);assert.deepEqual(a.authState(),after);
});
test('Respaldo cifrado entre instalaciones, sin permisos, huellas ni sobrescrituras',async()=>{
 const a=fixture(),b=fixture(),code='z'.repeat(32);
 await a.signup('lola@example.org','');
 const packet=await a.sealProfile({...a.currentAccount(),owner:true,biometric:{native:true}},code);
 assert.ok(!packet.includes('lola')&&!packet.includes(code));
 await b.reset('x'.repeat(32),packet);assert.equal(b.authState().accounts.length,0);
 await b.reset(code,packet);const copy=b.findAccount('lola@example.org');
 assert.ok(await b.passwordOk(copy,'test567890'));
 assert.ok(!copy.owner&&!copy.biometric&&!copy.recovery);
 assert.notEqual(copy.id,a.currentAccount().id);
 await b.reset(code,packet);assert.deepEqual(b.authState().accounts,[copy]);
});
