(()=>{
'use strict';
const api='https://liga-avisos-api-production-dc421c8a.up.railway.app';
const $=id=>document.getElementById(id), msg=text=>{$('status').textContent=text;$('status').focus()};
const media='https://liga-juventino-media.ruchiz27mb0698.chatgpt.site/api/';
let ticket='',timer,busy=false,epoch=0;
let temporary='',expires=0,expiry,attempt=0;
function savedSession(){
 return sessionStorage.getItem('liga-media-session')||localStorage.getItem('liga-media-session')||'';
}
async function endSession(value){
 if(!value||value===savedSession())return;
 try{
  await fetch(media+'logout',{method:'POST',headers:{Authorization:'Bearer '+value},credentials:'omit',cache:'no-store',redirect:'error',keepalive:true,signal:AbortSignal.timeout(7000)});
 }catch{}
}
function release(){
 const previous=temporary;
 temporary='';expires=0;clearTimeout(expiry);attempt++;
 $('controls').hidden=true;$('disconnect').hidden=true;$('alternate').hidden=false;
 $('owner-pass').value='';$('owner-user').value='';
 $('authority').textContent='Comprueba los permisos antes de continuar.';
 if(previous)void endSession(previous);
}
function closePanel(){
 release();epoch++;ticket='';clearTimeout(timer);$('panel').hidden=true;$('login').hidden=false;
 $('access').reset();$('draft').reset();$('notices').replaceChildren();$('meetings').replaceChildren();
}
window.addEventListener('pagehide',closePanel);
async function run(fn){
 if(busy)return;
 busy=true;const current=epoch;
 document.querySelectorAll('button:not(#close)').forEach(b=>b.disabled=true);
 $('status').textContent='Consultando…';
 try{const result=await fn(current);if(epoch===current)msg(result)}
 catch(e){if(epoch===current){if((e.status===401||e.status===403)&&ticket)closePanel();msg(e.message||'No se pudo completar la operación.')}}
 finally{busy=false;document.querySelectorAll('button:not(#close)').forEach(b=>b.disabled=false)}
}
async function request(url,method='GET',body,auth){
 const headers={'X-Firebase-Locale':'es'};
 if(url.startsWith(api)||url.startsWith(media))delete headers['X-Firebase-Locale'];
 if(body)headers['Content-Type']='application/json';
 if(auth)headers.Authorization='Bearer '+auth;
 const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(14000)});
 const data=await r.json().catch(()=>({}));
 if(!r.ok){
  if(!url.startsWith(api)&&data.error?.message==='EMAIL_NOT_FOUND'&&body.requestType==='PASSWORD_RESET')return {};
  throw Object.assign(Error(url.startsWith(api)?data.error||'Servicio no disponible.':'Revisa tu correo y contraseña de la Liga. Si olvidaste la contraseña, solicita un enlace.'),{status:r.status});
 }
 return data;
}
const firebase=(action,data)=>request('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key=AIzaSyBBEtWQfLSN0DRz6fBn2HuKG7iWn4iFsMg','POST',data);
async function signIn(){
 const email=$('email').value.trim(),password=$('pass').value;
 $('pass').value='';
 const result=await firebase('signInWithPassword',{email,password,returnSecureToken:true});
 if(!result.idToken)throw Error('No se pudo confirmar la identidad.');
 return result.idToken;
}
function owner(){
 if(temporary){
  if(Date.now()>=expires){release();throw Error('La autorización temporal venció.')}
  return temporary;
 }
 const session=savedSession();
 if(!session)throw Error('Entra con la cuenta propietaria desde Administración o pulsa «Comprobar otra cuenta administrativa».');
 return session;
}
async function verifyOwner(){
 $('controls').hidden=true;
 const session=owner();
 const {actor}=await request(api+'/admin/me','GET',null,session);
 if(session!==owner())throw Error('Cambió la sesión. Comprueba los permisos otra vez.');
 if(actor?.owner!==true){
  const role=actor?.role==='lector'?'El servidor te reconoce como lector. ':'';
  let account='',reason='No se pudo confirmar el cargo de propietario en el servidor original. Conserva tu sesión y vuelve a comprobar los permisos.';
  if(!temporary&&actor?.id){
   try{
    const {admin}=await request(media+'me','GET',null,session);
    if(String(admin?.id??admin?.username??'').trim()===String(actor.id)&&typeof admin?.username==='string'&&admin.username.trim()){
     reason=admin.owner===true
      ?'El servidor original sí confirma la propiedad, pero el servicio de avisos no. Conserva tu sesión y revisa la conexión entre los dos servicios antes de vincular.'
      :admin.owner===false
       ?'El servidor original indica que esta cuenta no es propietaria. Usa «Comprobar otra cuenta administrativa» si tienes otra cuenta propietaria. Si esta es la única, revisa el cargo en liga-juventino-media.'
       :'El servidor original no confirmó el cargo de propietario. Revisa el registro de la cuenta en liga-juventino-media.';
     account='Usuario de la Liga «'+admin.username.trim().slice(0,254)+'». ';
    }
   }catch{}
   if(session!==owner())throw Error('Cambió la sesión. Comprueba los permisos otra vez.');
  }
  throw Error(account+role+reason+' Cambiar la contraseña no cambia el cargo.');
 }
 return session;
}
$('owner-form').onsubmit=e=>{
 e.preventDefault();
 if(temporary||busy)return;
 run(async current=>{
  const serial=++attempt;
  const username=$('owner-user').value.trim(),password=$('owner-pass').value;
  $('owner-pass').value='';$('controls').hidden=true;
  if(!username||!password)return 'Escribe el usuario y la contraseña de administración.';
  const response=await fetch(media+'login',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
   signal:AbortSignal.timeout(14000),headers:{'Content-Type':'application/json'},
   body:JSON.stringify({username,password,remember:false,device:crypto.randomUUID(),label:'Comprobación temporal de presidencia'})});
  if(response.status===429)return 'El servidor limitó los intentos. Espera antes de volver a entrar.';
  if(!response.ok)return response.status===401?'Usuario o contraseña de administración incorrectos.':'No se pudo verificar la cuenta de administración.';
  const result=await response.json();
  const value=typeof result?.token==='string'?result.token.trim():'';
  if(!value)return 'El servidor no confirmó la sesión.';
  try{
   if(serial!==attempt||current!==epoch||!$('setup').open)return 'Comprobación cancelada.';
   const {actor}=await request(api+'/admin/me','GET',null,value);
   if(serial!==attempt||current!==epoch||!$('setup').open)return 'Comprobación cancelada.';
   if(actor?.owner!==true){
    $('authority').textContent='La otra cuenta no tiene permiso de propietario.';
    return 'La cuenta comprobada no es propietaria. Se conserva el acceso habitual.';
   }
   temporary=value;expires=Date.now()+300000;
   expiry=setTimeout(()=>{release();msg('Terminó la autorización temporal.')},300000);
   $('alternate').open=false;$('alternate').hidden=true;$('disconnect').hidden=false;
   $('controls').hidden=false;
   $('authority').textContent='Propietario verificado temporalmente.';
   return 'Tienes cinco minutos para vincular el correo verificado o revocar el respaldo.';
  }finally{if(value!==temporary)await endSession(value)}
 });
};
$('disconnect').onclick=()=>{release();msg('Autorización temporal retirada de este panel.')};
async function inspect(){
 const serial=++attempt;
 $('authority').textContent='Comprobando la sesión del propietario…';
 try{
  await verifyOwner();
  if(serial!==attempt||!$('setup').open)return;
  $('authority').textContent='Propietario confirmado. Ya puedes vincular o revocar el respaldo.';
  $('controls').hidden=false;
 }catch(err){if(serial!==attempt)return;$('authority').textContent=err.status===401?'Tu sesión administrativa venció. Vuelve a entrar en Administración.':err.message}
}
$('check').onclick=inspect;
$('setup').ontoggle=()=>{if($('setup').open)inspect();else release()};
function list(id,items,describe){
 const rows=(items.length?items.map(describe):['Sin registros.']).map(text=>{const li=document.createElement('li');li.textContent=text;return li});
 $(id).replaceChildren(...rows);
}
async function refresh(current,token){
 const [a,b]=await Promise.all(['notices','meetings'].map(path=>request(api+'/admin/'+path,'GET',null,token)));
 if(current!==epoch)return;
 const states={draft:'Borrador',queued:'En espera',published:'Publicado',sent:'Enviado',cancelled:'Cancelado'};
 list('notices',a.items,x=>x.title+' · '+(states[x.status]||x.status)+' · '+new Date(x.send_at).toLocaleString('es-MX')+' — '+x.body);
 list('meetings',b.items,x=>x.date+' · Versión '+x.revision);
 return 'Listas actualizadas.';
}
async function openBackup(current,idToken){
 if(current!==epoch)return;
 const token='respaldo.'+idToken;
 await refresh(current,token);if(epoch!==current)return;
 release();ticket=token;$('panel').hidden=false;$('login').hidden=true;
 timer=setTimeout(()=>{closePanel();msg('La sesión terminó. Vuelve a entrar.')},15*60000);
 return 'Acceso de respaldo activo.';
}
$('access').onsubmit=e=>{e.preventDefault();run(async current=>openBackup(current,await signIn()))};
$('close').onclick=()=>{closePanel();msg('Respaldo cerrado.')};
$('reload').onclick=()=>run(current=>refresh(current,ticket));
$('reset').onclick=()=>{if($('email').reportValidity())run(async()=>{
 await firebase('sendOobCode',{email:$('email').value.trim(),requestType:'PASSWORD_RESET'});
 const alta=$('alta');if(alta)alta.open=true;
 return 'La solicitud no confirma el envío. Solo se envía un enlace si el correo ya está registrado. Revisa las opciones de acceso debajo del formulario.';
})};
$('link').onclick=()=>{if($('access').reportValidity()&&confirm('¿Vincular el perfil verificado al respaldo de presidencia?'))run(async current=>{
 const session=await verifyOwner();if(current!==epoch)return;
 const idToken=await signIn();
 if(current!==epoch||owner()!==session)return 'Sesión cambiada. Vuelve a entrar.';
 await request(api+'/admin/backup','POST',{idToken},session);
 release();
 try{
  await openBackup(current,idToken);
  return 'Respaldo vinculado y comprobado. Ya puedes consultar los avisos y las juntas.';
 }catch{
  $('notices').replaceChildren();$('meetings').replaceChildren();
  return 'Vinculación guardada. No se pudieron comprobar las dos listas. Vuelve a entrar al respaldo sin repetir la vinculación.';
 }
})};
$('revoke').onclick=()=>{if(confirm('¿Revocar el acceso de respaldo en todos los dispositivos?'))run(async()=>{
 const session=await verifyOwner();await request(api+'/admin/backup','DELETE',null,session);release();return 'Solicitud de revocación procesada.';
})};
$('draft').onsubmit=e=>{e.preventDefault();run(async current=>{
 const when=new Date($('when').value);
 if(!(when.getTime()>Date.now()+60000))return 'Selecciona una fecha futura con más de un minuto de margen.';
 const title=$('title').value.trim(),body=$('body').value.trim();
 if(!title||!body)return 'Escribe un título y un mensaje.';
 await request(api+'/admin/notices','POST',{title,body,channels:['app'],category:'Todas',sendAt:when.toISOString()},ticket);
 if(current!==epoch)return;
 $('draft').reset();
 return 'Borrador guardado sin enviar. Actualiza la lista para consultarlo.';
})};
$('login').hidden=true;
request(api+'/health/ready').then(r=>{
 if(r.ownerBackup===true){$('login').hidden=false;if(window.location?.hash==='#setup')$('setup').open=true;}
 else msg('El respaldo aún no está habilitado en el servidor. Conserva tu acceso habitual.');
}).catch(()=>msg('No se pudo contactar al servidor. Conserva tu acceso habitual.'));
})();