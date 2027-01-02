import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync('public/media-client.js','utf8');
const fn=src.slice(src.indexOf('function displayAdminAccess('),src.indexOf('async function manage(){',src.indexOf('function displayAdminAccess(')));
for(const [mode,actor,label] of [
 ['reader',{role:'lector',owner:false},'Lector'],
 ['owner',{role:'presidente',owner:true},'Propietario original'],
 ['second',{role:'presidente',secondary:true},'Administrador adicional'],
 ['delegate',{role:'delegado'},'Delegado'],
 ['unknown',{role:'otro'},'Permisos sin confirmar'],
 ['offline',null,'Permisos sin confirmar'],
 ['changed',{role:'presidente',owner:true},'Comprobando permisos…']
]){
 test('Cargo mostrado en administración '+mode,async()=>{
  const line={setAttribute(){},textContent:''};
  const dialog={isConnected:true,querySelector:()=>line};
  const context={dialog,admin:Object.freeze({name:'Presidente de la Liga'}),token:'a',notifyAPI:async path=>{
   assert.equal(path,'/admin/me');
   if(!actor)throw Error('offline');
   return {actor};
  }};
  vm.runInNewContext(fn+';displayAdminAccess(dialog)',context);
  if(mode==='changed')context.token='b';
  await new Promise(r=>setImmediate(r));
  assert.equal(line.textContent,'Cuenta: Presidente de la Liga · Avisos y juntas: '+label);
 });
}
