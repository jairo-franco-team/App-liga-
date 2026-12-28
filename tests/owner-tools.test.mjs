import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Cambiar la sesión durante la verificación no concede acceso',async()=>{
 const src=source('public/media-client.js');
 const ctx={AbortSignal,admin:{id:1,owner:true},message(){},setAdmin(v){ctx.admin=v}};
 vm.runInNewContext(src.slice(src.indexOf('async function confirmOwner'),src.indexOf('async function openOwnerPanel')),ctx);
 ctx.api=async()=>({admin:{id:1,owner:true}});
 assert.equal(await ctx.confirmOwner(),true);
 ctx.api=async()=>{ctx.admin={id:2,owner:true};return {admin:{id:1,owner:true}}};
 assert.equal(await ctx.confirmOwner(),false);
 ctx.api=async()=>({admin:{id:2,owner:false}});
 assert.equal(await ctx.confirmOwner(),false);
 assert.equal(ctx.admin,null);
});

test('No se acepta una identidad vacía, un rol de texto, otra cuenta o una consulta fallida',async()=>{
 const src=source('public/media-client.js');
 const ctx={AbortSignal,message(){},setAdmin(v){ctx.admin=v}};
 vm.runInNewContext(src.slice(src.indexOf('async function confirmOwner'),src.indexOf('async function openOwnerPanel')),ctx);
 for(const id of [null,undefined,'','  ']){
  ctx.admin={id,owner:true};ctx.api=async()=>({admin:ctx.admin});
  assert.equal(await ctx.confirmOwner(),false);
 }
 for(const reply of [{id:1,owner:'true'},{id:2,owner:true},null]){
  ctx.admin={id:1,owner:true};ctx.api=async()=>({admin:reply});
  assert.equal(await ctx.confirmOwner(),false);
  assert.equal(ctx.admin,null);
 }
 ctx.admin={id:1,owner:true};ctx.api=async()=>{throw Error('offline')};
 assert.equal(await ctx.confirmOwner(),false);
 assert.equal(ctx.admin,null);
});
