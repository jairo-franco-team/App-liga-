import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/agenda.js',import.meta.url),'utf8');
const email='perfil@example.org';
function setup(responses){
 const nodes={},calls=[];
 const getElementById=id=>nodes[id]??={focus(){},reportValidity:()=>true};
 const fetch=async(url,options)=>{
  calls.push([url.split('accounts:')[1].split('?')[0],JSON.parse(options.body)]);
  const data=responses.shift();
  return {ok:!data.error,json:async()=>data};
 };
 vm.runInNewContext(source,{document:{getElementById,querySelectorAll:()=>[]},window:{addEventListener(){}},fetch,AbortSignal});
 getElementById('email').value=email;getElementById('pass').value='test';
 return async action=>{
  nodes[action].onclick();await new Promise(resolve=>setImmediate(resolve));
  return {calls,status:nodes.status.textContent,password:nodes.pass.value};
 };
}
test('recuperación sin enviar contraseña ni revelar registro',async()=>{
 for(const response of [{},{error:{message:'EMAIL_NOT_FOUND'}}]){
  const r=await setup([response])('recover');
  assert.deepEqual(r.calls,[['sendOobCode',{requestType:'PASSWORD_RESET',email}]]);
  assert.equal(r.password,'');assert.match(r.status,/Solicitud recibida/);
 }
});
test('avisa de límite sin afirmar envío',async()=>{
 const r=await setup([{error:{message:'TOO_MANY_ATTEMPTS_TRY_LATER'}}])('recover');
 assert.match(r.status,/limitó/);assert.equal(r.calls.length,1);
});
test('verificación solo para el perfil autenticado que la necesita',async()=>{
 for(const [address,verified,count] of [[email,true,2],[email,false,3],['otro@example.org',false,2]]){
  const r=await setup([{idToken:'fixture',localId:'1'},{users:[{email:address,emailVerified:verified,localId:'1'}]},{}])('verify');
  assert.equal(r.calls.length,count);assert.equal(r.password,'');
  if(count===3)assert.deepEqual(r.calls[2],['sendOobCode',{requestType:'VERIFY_EMAIL',idToken:'fixture'}]);
 }
});
