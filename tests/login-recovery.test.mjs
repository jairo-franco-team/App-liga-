import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const source=readFileSync('src/v569-account-auth.js','utf8');
const media=readFileSync('public/media-client.js','utf8');
test('Recuperación disponible en ambos formularios y en administración',()=>{
  assert.equal(source.match(/\+recoveryMarkup\(\)/g).length,2);
  assert.match(media,/data(set\.adminRecovery|-admin-recovery)/);
  assert.match(media,/err.status===401.*help.open=true/);
  assert.match(source,/loginHelp\(root,'Contraseña incorrecta/);
});
test('Solo la biometría ya registrada permite cambiar la contraseña local',async()=>{
  let verified=false,writes=0;
  const profile={id:'test',password:{hash:'old'}};
  const fields={};
  const get=k=>fields[k]??={focus(){}};
  const root={isConnected:true,querySelectorAll:()=>[]};
  const button={};
  get('[data-v569-login-id]').value='test';
  get('[data-reset-first]').value='example-test';
  get('[data-reset-again]').value='example-test';
  const code=source.slice(source.indexOf('async function recoverLocal'),source.indexOf('function profileLoginMarkup'));
  const recover=Function('env','const {$,findAccount,biometricEnabled,confirmBiometric,newPasswordRecord,authState,saveAuth,nowIso,closeOverlay}=env;'+code+';return recoverLocal')({
    $:get,findAccount:()=>structuredClone(profile),biometricEnabled:a=>!!a.biometric?.native,
    confirmBiometric:async()=>{if(!verified)throw Error('cancelled')},
    newPasswordRecord:async()=>({hash:'changed'}),authState:()=>({accounts:[profile]}),
    saveAuth:()=>writes++,nowIso:()=>'',closeOverlay:()=>{}
  });
  await recover(root,button);
  assert.equal(writes,0);
  profile.biometric={native:true};
  await recover(root,button);
  assert.equal(writes,0);
  assert.equal(profile.password.hash,'old');
  verified=true;
  get('[data-reset-again]').value='wrong';
  await recover(root,button);
  assert.equal(writes,0);
  get('[data-reset-again]').value='example-test';
  await recover(root,button);
  assert.equal(writes,1);
  assert.equal(profile.password.hash,'changed');
  assert.equal(button.disabled,false);
});
test('Cambiar huella usa los ajustes del sistema y conserva el acceso al cancelar',async()=>{
  const body=source.slice(source.indexOf('async function openSecuritySettings'),source.indexOf('function fingerprintHelp'));
  const make=Function('isNative','nativeBiometric',body+';return openSecuritySettings');
  let calls=0;
  const plugin={openSecuritySettings:async()=>{calls++}};
  assert.equal(await make(()=>false,plugin)(),false);
  assert.equal(calls,0);
  assert.equal(await make(()=>true,plugin)(),true);
  assert.equal(calls,1);
  assert.equal(await make(()=>true,{openSecuritySettings:async()=>{throw Error('cancelled')}})(),false);
  assert.match(media,/deviceFingerprintControls\(n\);try/);
  assert.match(media,/admin-setup" target="_blank" rel="noopener noreferrer">Recuperar acceso del presidente/);
});

test('El acceso por correo abre la ayuda sin enviar enlaces automáticamente',async()=>{
 const part=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
 let error,requests=0;
 const fields={},get=k=>fields[k]??={};
 const root={dataset:{v569Page:'accountLogin'},isConnected:true};
 const btn={dataset:{mail:'login'},closest:()=>root};
 const mail=Function('$','normalizeEmail','emailAuth',
   part('function cloudMessage','function cloudNotice')+
   part('function recoveryAddress','async function cloudLogin')+
   part('async function mailAction','function recoveryMarkup')+
   part('function loginHelp','async function recoverLocal')+';return mailAction'
 )(get,x=>x,{access:async()=>{throw {code:error}},reset:async()=>{requests++}});
 get('[data-v569-login-id]').value='perfil@example.org';
 const help=get('[data-ljr-help]');
 for(error of ['INVALID_PASSWORD','EMAIL_NOT_FOUND','INVALID_LOGIN_CREDENTIALS','SHORT','NETWORK']){
  help.open=false;
  get('[data-v569-login-password]').value=error==='SHORT'?'':'example-pass';
  await mail(btn);
  assert.equal(help.open,error!=='NETWORK');
  assert.equal(btn.disabled,false);
  assert.equal(requests,0);
 }
 btn.dataset.mail='reset';
 await mail(btn);
 assert.equal(requests,1);
 assert.match(get('[data-mail-reset-status]').textContent,/Si la cuenta/);
});

test('Después del enlace pide correo completo sin revelar la dirección desde un alias',()=>{
 const code=source.slice(source.indexOf('function afterEmailReset('),source.indexOf('function loginHelp('));
 const fields={};let focus='';
 const get=k=>fields[k]??={focus(){focus=k}};
 const resume=Function('$',code+';return afterEmailReset')(get);
 const id=get('[data-v569-login-id]'),pass=get('[data-v569-login-password]');
 for(const value of ['@alias','5512345678','perfil@example.org']){
  id.value=value;pass.value='obsoleta';
  resume({});
  assert.equal(id.value,value);assert.equal(pass.value,'');
  assert.equal(focus,value==='perfil@example.org'?'[data-v569-login-password]':'[data-v569-login-id]');
  assert.equal(get('[data-ljr-help]').open,false);
  assert.match(get('[data-mail="login"]').textContent,/Entrar con correo/);
 }
});
