import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {can} from '../server/notifications/authorization.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('El formulario respeta la espera del servidor sin inventar un plazo',()=>{
 const source=read('public/media-client.js');
 const retry=vm.runInNewContext('('+source.slice(source.indexOf('function loginRetrySeconds'),source.indexOf('async function login(after)'))+')');
 assert.equal(retry({retryAfter:'300'}),300);
 assert.equal(retry({retryAfter:'900'}),900);
 assert.equal(retry({retrySeconds:45}),45);
 assert.equal(retry({retryAfter:new Date(300000).toUTCString()},0),300);
 assert.equal(retry({retryAfter:'invalid'}),0);
 assert.equal(retry({message:'Demasiados intentos'}),0);
});
test('Moderación permite revisar pero no administrar o publicar',()=>{
 assert.equal(can('disciplina','cedulas:review'),true);
 assert.equal(can('disciplina','notices:read'),true);
 for(const permission of ['roles:write','notices:write','cedulas:publish','notices:approve'])assert.equal(can('disciplina',permission),false);
});
test('El panel de permisos distingue al administrador adicional y evita una segunda solicitud',async()=>{
 const src=read('src/v1081-global-admin-notices.js');
 const create=()=>({children:[],append(...els){this.children.push(...els)},replaceChildren(){this.children=[]},setAttribute(){},get options(){return this.children},get selectedOptions(){return this.children.filter(x=>x.value===this.value)}});
 const box=create(),requests=[];
 let result='';
 const ctx={active:()=>true,dialog:create,$:()=>box,document:{createElement:create},message:(_,s)=>result=s,confirm:()=>true,
  media:()=>({api:async()=>({admins:['owner','second','reviewer'].map(id=>({id,active:true,owner:id==='owner'}))})}),
  call:async(path,opts)=>{
   if(path==='/admin/me')return {actor:{id:'owner',permissions:['roles:write']}};
   if(path==='/admin/principals')return {secondary:{subject:'second'}};
   if(path==='/admin/roles')return {roles:[],allowedRoles:['lector','disciplina','presidente']};
   requests.push(path);return {ok:true,subject:'reviewer',role:opts.body.role};
  }};
 vm.runInNewContext(src.slice(src.indexOf('async function showRoles()'),src.indexOf('async function showAudit()')),ctx);
 await ctx.showRoles();
 assert.equal(box.children[0].children.length,1);
 const [,pick,save]=box.children[1].children;
 assert.deepEqual(pick.options.map(x=>x.value),['lector','disciplina']);
 pick.value='disciplina';pick.onchange();
 await Promise.all([save.onclick(),save.onclick()]);
 assert.deepEqual(requests,['/admin/roles/reviewer']);
 assert.match(result,/actualizado/);
});
