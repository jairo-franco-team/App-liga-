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
