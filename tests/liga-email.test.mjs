import test from 'node:test';
import assert from 'node:assert/strict';
import {emailClient} from '../src/liga-email.js';
const email='liga@example.org',password='example-test',profile={name:'José',alias:'jose',phone:'5555555555',owner:true};
function mock(verified=true){
 const calls=[];
 const client=emailClient(async(url,options)=>{
  const action=new URL(url).pathname.split(':')[1],body=JSON.parse(options.body);
  assert.equal(new URL(url).origin,'https://identitytoolkit.googleapis.com');
  assert.equal(options.credentials,'omit');
  calls.push([action,body]);
  const data=action==='lookup'?{users:[{localId:'uid',email,emailVerified:verified,displayName:'["José","jose"]',owner:true}]}:{idToken:'token',localId:'uid'};
  return {ok:true,json:async()=>data};
 });
 return {client,calls};
}
test('Registro manda verificación y solo nombre y alias en el perfil',async()=>{
 const {client,calls}=mock();
 assert.deepEqual(await client.create(email,password,profile),{uid:'uid',email,sent:true,uploaded:true});
 assert.deepEqual(calls[1][1],{idToken:'token',displayName:'["José","jose"]',returnSecureToken:false});
 assert.deepEqual(calls[2],['sendOobCode',{requestType:'VERIFY_EMAIL',idToken:'token'}]);
});
test('Recuperación sin contraseña ni información de existencia',async()=>{
 const {client,calls}=mock();
 await client.reset(email);
 assert.deepEqual(calls,[['sendOobCode',{requestType:'PASSWORD_RESET',email}]]);
 await emailClient(async()=>({ok:false,json:async()=>({error:{message:'EMAIL_NOT_FOUND'}})})).reset(email);
});
test('Verificación obligatoria para importar y actualizar, reenvío disponible',async()=>{
 const {client,calls}=mock(false);
 await assert.rejects(client.access(email,password),{code:'UNVERIFIED'});
 await assert.rejects(client.access(email,password,'upload',profile),{code:'UNVERIFIED'});
 assert.ok(!calls.some(([op])=>op==='update'));
 assert.ok((await client.access(email,password,'resend')).sent);
});
test('Sin roles ni tokens en el perfil devuelto y sin cruce de identificadores',async()=>{
 const {client}=mock();
 assert.deepEqual(await client.access(email,password),{uid:'uid',email,name:'José',alias:'jose'});
 await assert.rejects(client.access(email,password,'upload',{cloud:{uid:'different'}}));
});
import {readFileSync} from 'node:fs';
test('Cambio de formulario sin recargar y conservación del texto en la misma ruta',()=>{
 const src=readFileSync('src/v569-account-auth.js','utf8');
 const mount=src.slice(src.indexOf('function mountPage()'),src.indexOf('function schedule()',src.indexOf('function mountPage()')));
 let page,paints=0,path='accountRegister';
 const screen={set innerHTML(v){page={dataset:{v569Page:v}};paints++}};
 const get=sel=>sel==='#screen'?screen:sel==='[data-v569-page]'?page:null;
 const run=Function('$','route','authShell','const ROUTES=new Set(["accountRegister","accountLogin"]);let showRecovery=false;'+mount+';return mountPage')(get,()=>path,r=>r==='accountRegister'?'register':'login');
 run();page.draft='texto';run();assert.equal(page.draft,'texto');
 path='accountLogin';run();assert.equal(page.dataset.v569Page,'login');
 path='accountRegister';run();assert.equal(page.dataset.v569Page,'register');
 assert.equal(paints,3);
});
