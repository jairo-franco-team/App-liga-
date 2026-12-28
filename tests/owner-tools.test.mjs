import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Las rutas de gestión requieren propietario, incluso si hay un dispositivo recordado',async()=>{
 const visits=[];
 const window={LJR_MEDIA:{hasSession:()=>true},addEventListener(){},LJR_MAIN_ROUTE:{go:r=>visits.push(r)}};
 const document={addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null};
 const src=source('src/v612-public-layout.js').replace(/^import .*$/m,'');
 vm.runInNewContext(src,{window,document,Capacitor:{isNativePlatform:()=>false},setTimeout(){}});
 const api=window.LJR_ADMIN_ROUTE;
 for(const who of [null,{owner:false},{owner:'true'},{role:'presidente'}]){
  window.LJR_MEDIA.admin=who;
  for(const r of api.routes)assert.equal(await api.open(r),false);
 }
 assert.deepEqual(visits,[]);
 window.LJR_MEDIA.admin={owner:true};
 assert.equal(await api.open('jrControl'),true);
 assert.deepEqual(visits,['jrControl']);
 window.LJR_MEDIA.admin=null;
 assert.equal(await api.open('jrControl'),false);
 for(const r of ['discipline','ligaQR','standings','fixtures','news','leagueTools'])assert.ok(!api.routes.has(r));
});
test('Cambiar la sesión durante la verificación no concede acceso',async()=>{
 const src=source('public/media-client.js');
 const ctx={admin:{id:1,owner:true},message(){},setAdmin(v){ctx.admin=v}};
 vm.runInNewContext(src.slice(src.indexOf('async function confirmOwner'),src.indexOf('async function openOwnerPanel')),ctx);
 ctx.api=async()=>({admin:{id:1,owner:true}});
 assert.equal(await ctx.confirmOwner(),true);
 ctx.api=async()=>{ctx.admin={id:2,owner:true};return {admin:{id:1,owner:true}}};
 assert.equal(await ctx.confirmOwner(),false);
 ctx.api=async()=>({admin:{id:2,owner:false}});
 assert.equal(await ctx.confirmOwner(),false);
 assert.equal(ctx.admin,null);
});
