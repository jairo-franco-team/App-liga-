/* V1082 — Suscripciones Web Push reales, opcionales.
   Sin servidor configurado no se prometen avisos con la aplicación cerrada. */
(()=>{
'use strict';
if(window.__LJR_V1082_PUSH__)return;
window.__LJR_V1082_PUSH__=true;
const KEY='ljr-push-preferences-v1082';
const CATEGORIES=[['all','Todas'],['3','Primera'],['5','Intermedia'],['4','Segunda'],['2','Veteranos 35+'],['1','Veteranos 50+']];
const FIELDS=['','Campo 1','Campo 2','Campo 3','Campo 4','Fraccionamiento','Romerillo','San Julián','Franco Tavera','Cuenda','Campo de Fútbol de Pozos','Campo Cerrito de Gasca','Campo San José de la Montaña','Campo San Juan de la Cruz','Campo Rincón de Centeno'];
const TYPES=[['suspension','Suspensiones'],['cancha','Cambios de cancha'],['horario','Cambios de horario'],['jornada','Jornadas'],['partido','Partidos'],['resultados','Resultados'],['junta','Juntas'],['registro','Inscripciones'],['clima','Clima']];
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}};
const $=(s,root=document)=>root.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const path=()=>String(location.hash||'').replace(/^#\/?/,'').split('?')[0];
let basePromise,working=false,renderQueued=false;
async function apiBase(){
 if(basePromise)return basePromise;
 basePromise=(async()=>{
  try{
   // La misma URL HTTPS sirve para avisos globales, Push y envíos de la directiva.
   const r=await fetch('./data/notifications-client.json',{cache:'no-store',signal:AbortSignal.timeout?.(10000)});
   const v=r.ok?await r.json():{};
   let address=String(v.apiBaseUrl||'').trim();
   if(!address){
    const fallback=await fetch('./push-config.json',{cache:'no-store',signal:AbortSignal.timeout?.(10000)});
    const legacy=fallback.ok?await fallback.json():{};
    address=String(legacy.apiBase||'').trim();
   }
   if(!address)return '';
   const u=new URL(address);
   if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return '';
   return u.origin+u.pathname.replace(/\/+$/,'');
  }catch{return ''}
 })();
 const base=await basePromise;
 // Un fallo de red no debe bloquear los intentos posteriores hasta reiniciar la página.
 if(!base)basePromise=null;
 return base;
}
async function server(path,opts={}){
 const base=await apiBase();if(!base)throw Error('El servidor de notificaciones todavía no está configurado.');
 const res=await fetch(base+'/api/push/'+path,{...opts,headers:{'Content-Type':'application/json'},cache:'no-store',signal:opts.signal||AbortSignal.timeout?.(12000)});
 let data;try{data=await res.json()}catch{data={}}
 if(!res.ok){const err=Error(data.error||'Error del servidor ('+res.status+')');err.status=res.status;throw err;}
 return data;
}
function isNativeApk(){return window.Capacitor?.isNativePlatform?.()===true;}
function nativeFcm(){
 return isNativeApk()&&window.Capacitor?.isPluginAvailable?.('LigaFcm')===true
  ?window.Capacitor.Plugins?.LigaFcm:null;
}
async function nativeEnable(root,plugin){
 const next=getValues(root);
 if(!next.types.length)throw Error('Selecciona al menos un tipo de aviso.');
 const permission=window.Capacitor.Plugins?.LigaNotifications;
 if(!permission)throw Error('Permisos Android no disponibles.');
 let state=await permission.checkPermission();
 if(!state?.granted&&!state?.blocked)state=await permission.requestPermission();
 if(!state?.granted)throw Error('Permite las notificaciones en los ajustes de Android.');
 const ack=await plugin.enable({consent:true,preferences:next});
 if(!ack?.active)throw Error('El servidor no confirmó el alta Android.');
 save(next);
 status(root,'Suscripción Android confirmada. Aún falta comprobar la recepción de un aviso real.');
}
async function nativeDisable(root,plugin){
 const ack=await plugin.disable();
 if(ack?.pendingRevocation){
  status(root,'Avisos bloqueados en este teléfono. No se confirmó la baja del servidor; pulsa Completar baja cuando tengas conexión.');
 }else{
  if(ack?.consented!==false||ack?.active!==false)throw Error('No se confirmó la baja Android.');
  status(root,'Avisos desactivados y baja del servidor confirmada.');
 }
}
async function nativeSave(root,plugin){
 const next=getValues(root);
 if(!next.types.length)throw Error('Selecciona al menos un tipo de aviso.');
 const state=await plugin.state();
 if(state?.pendingRevocation)throw Error('Completa la baja pendiente antes de activar avisos.');
 if(state?.consented&&!state?.active){await nativeEnable(root,plugin);return;}
 if(state?.active){
  const ack=await plugin.update({preferences:next});
  if(!ack?.active)throw Error('No se confirmó la actualización de filtros Android.');
  save(next);status(root,'Filtros confirmados por el servidor Android.');
 }else{save(next);status(root,'Filtros guardados en el dispositivo; activa avisos para registrarlos.');}
}
async function syncNativeState(root,label,toggle,testButton){
 const plugin=nativeFcm(),saveButton=$('[data-v1082-save]',root);
 if(testButton){testButton.hidden=true;testButton.disabled=true;}
 if(saveButton){saveButton.textContent='Guardar filtros';saveButton.disabled=false;}
 if(!plugin){
  label.textContent='APK Android · Push remoto no configurado';
  toggle.disabled=true;
  status(root,'Esta compilación conserva los avisos locales. Falta la configuración Firebase de Android; no se confirma recepción al cerrar la APK.');
  return;
 }
 try{
  const state=await plugin.state();
  if(state?.pendingRevocation){
   label.textContent='Baja del servidor pendiente';toggle.textContent='Completar baja';
   toggle.dataset.nativeAction='disable';toggle.disabled=false;
   if(saveButton)saveButton.disabled=true;
   status(root,'Avisos bloqueados localmente. Completa la baja cuando el servidor esté disponible.');
  }else if(state?.consented){
   label.textContent=state.active?'Suscripción Android guardada':'Alta Android sin confirmar';
   toggle.dataset.nativeAction='disable';toggle.textContent='Desactivar avisos';toggle.disabled=false;
   if(saveButton){saveButton.textContent=state.active?'Guardar filtros':'Reintentar alta';saveButton.disabled=!state.available;}
   status(root,!state.permission?'Permiso de Android bloqueado; puedes desactivar la suscripción.':
    !state.available?'Servidor remoto no disponible; puedes desactivar localmente.':
    state.active?'Registro confirmado; la recepción con APK cerrada requiere prueba real.':'Reintenta el alta o desactiva el registro.');
  }else{
   label.textContent=state?.available?'Android Firebase disponible':'Servidor Android aún no disponible';
   toggle.textContent=state?.available?'Activar avisos':'Reintentar conexión';
   toggle.dataset.nativeAction=state?.available?'enable':'retry';toggle.disabled=false;
   status(root,state?.available?'Activa voluntariamente el registro de este teléfono para recibir avisos oficiales.':'Los avisos locales siguen disponibles. No se registrará el teléfono hasta activar el servicio.');
  }
 }catch{
  label.textContent='No se pudo comprobar el estado Android';toggle.textContent='Reintentar conexión';
  toggle.dataset.nativeAction='retry';toggle.disabled=false;
  if(saveButton)saveButton.disabled=true;
  status(root,'Comprueba la conexión; no se confirmó ningún cambio de suscripción.');
 }
}
function supported(){return !isNativeApk()&&isSecureContext&&'Notification'in window&&'serviceWorker'in navigator&&'PushManager'in window;}
function keyBytes(str){
 const padding='='.repeat((4-str.length%4)%4),bin=atob((str+padding).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from(bin,c=>c.charCodeAt(0));
}
function keyMatches(sub,key){
 const current=sub?.options?.applicationServerKey;
 if(!current)return false;
 const a=new Uint8Array(current),b=keyBytes(key);
 return a.length===b.length&&a.every((value,i)=>value===b[i]);
}
function preferences(){
 const p=read();
 return {category:CATEGORIES.some(x=>x[0]===p.category)?p.category:'all',
  team:String(p.team||'').slice(0,90),field: FIELDS.includes(p.field)?p.field:'',
  types:Array.isArray(p.types)?p.types.filter(t=>TYPES.some(x=>x[0]===t)):TYPES.map(x=>x[0])};
}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}}
function routeHost(){
 const r=path();
 if(!['notifications','venues','weatherFields','news'].includes(r))return null;
 if(r==='notifications'){
  return $('#screen [data-v1073-center]')||$('#screen [data-v66-notifications]')||$('#screen');
 }
 if(r==='news')return $('#screen [data-news-list]')?.parentElement||null;
 return $('#screen .v921-field-page');
}
function markup(){
 const p=preferences();
 return '<section class="v1082-push" data-v1082-push>'+
 '<header class="v1082-head"><span><small>ALERTAS OFICIALES</small><strong>Notificaciones de la Liga</strong><em data-v1082-state>Comprobando servicio…</em></span><span class="v1082-signal" aria-hidden="true">♧</span></header>'+
 '<div class="v1082-filters">'+
 '<label>Categoría<select data-v1082-category>'+CATEGORIES.map(([id,label])=>'<option value="'+id+'" '+(id===p.category?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>'+
 '<label>Equipo favorito (opcional)<input data-v1082-team maxlength="90" type="text" value="'+esc(p.team)+'" placeholder="Todos los equipos"></label>'+
 '<label>Cancha (opcional)<select data-v1082-field>'+FIELDS.map(f=>'<option value="'+esc(f)+'" '+(p.field===f?'selected':'')+'>'+(f?esc(f):'Todas las canchas')+'</option>').join('')+'</select></label>'+
 '</div>'+
 '<details class="v1082-types"><summary>Elegir tipos de aviso</summary><div>'+
 TYPES.map(([id,label])=>'<label><input type="checkbox" value="'+id+'" data-v1082-type '+(p.types.includes(id)?'checked':'')+'>'+esc(label)+'</label>').join('')+
 '</div></details>'+
 '<div class="v1082-actions"><button type="button" data-v1082-toggle>Activar avisos</button><button type="button" data-v1082-save>Guardar filtros</button><button type="button" data-v1082-self-test disabled>Probar Push con la página cerrada · 15 s</button></div>'+
 '<p class="v1082-status" data-v1082-status aria-live="polite">Publicaciones oficiales de la Liga, verificadas antes del envío.</p>'+
 '<small class="v1082-note">La Liga decide oficialmente los cambios; el pronóstico del tiempo no cancela partidos. Solo se envían avisos si el administrador los publica en el sistema oficial.</small>'+
 '</section>';
}
function status(root,s){const el=$('[data-v1082-status]',root);if(el)el.textContent=s;}
function getValues(root){
 const types=Array.from(root.querySelectorAll('[data-v1082-type]:checked'),el=>el.value);
 return {category:$('[data-v1082-category]',root)?.value||'all',
  team:$('[data-v1082-team]',root)?.value.trim().slice(0,90)||'',
  field:$('[data-v1082-field]',root)?.value||'',types};
}
async function registration(){
 // Esta ruta utiliza el service worker existente (sw.js) sin reemplazar su cache de la app.
 return await navigator.serviceWorker.register('./sw.js');
}
async function subscription(){
 if(!supported())return null;
 const reg=await registration();return reg.pushManager.getSubscription();
}
async function syncState(root){
 const label=$('[data-v1082-state]',root),toggle=$('[data-v1082-toggle]',root);
 const testButton=$('[data-v1082-self-test]',root);
 if(!label||!toggle)return;
 // Do not leave a stale "active" action available while checking the server.
 toggle.disabled=true;toggle.textContent='Activar avisos';delete toggle.dataset.active;delete toggle.dataset.retry;delete toggle.dataset.nativeAction;
 if(testButton)testButton.disabled=true;
 if(isNativeApk()){await syncNativeState(root,label,toggle,testButton);return;}
 if(!supported()){
  const native=isNativeApk();
  label.textContent=native?'APK Android · falta Push remoto nativo':'Web Push no compatible con este navegador';
  toggle.disabled=true;
  if(native){
   status(root,'La APK permite avisos locales mediante Android, pero aún no recibe Push remoto al cerrarse: falta integrar Firebase Cloud Messaging (FCM). Para probar el aviso LOCAL usa «Probar aviso» en Actividad reciente. Para probar Push REMOTO abre esta misma sección en Chrome Android. Una prueba local no demuestra entrega con la APK cerrada.');
  }else{
   status(root,'Puedes consultar los avisos en la página. Para notificaciones con la app cerrada se requiere un navegador compatible y permiso del dispositivo.');
  }
  return;
 }
 const base=await apiBase();
 if(!base){
  label.textContent='Servidor de envío no configurado';
  toggle.dataset.retry='true';toggle.textContent='Reintentar conexión';toggle.disabled=false;
  status(root,'Los avisos locales siguen disponibles. El envío con la app cerrada requiere configurar el servidor. Puedes volver a comprobarlo.');
  return;
 }
 // Verificar primero el backend aunque este navegador todavía no esté suscrito.
 // Una suscripción local nunca prueba por sí sola que el servidor pueda entregar avisos.
 let config;
 try{
  config=await server('public-key');
  if(!config?.publicKey)throw Error('Sin clave pública VAPID');
 }catch(error){
  label.textContent='Servidor Push no disponible';
  toggle.dataset.retry='true';toggle.textContent='Reintentar conexión';toggle.disabled=false;
  status(root,error?.status===404
   ?'El servicio de notificaciones no está publicado en la dirección configurada (HTTP 404). Los avisos de la página siguen disponibles; puedes volver a comprobar el servidor.'
   :'No se pudo conectar al servidor de notificaciones. Los avisos de la página siguen disponibles. Pulsa Reintentar conexión para comprobarlo sin activar ni enviar avisos.');
  return;
 }
 try{
  const sub=await subscription();
  if(sub&&!keyMatches(sub,config.publicKey)){
   label.textContent='Suscripción de otro servicio detectada';
   status(root,'El navegador ya tiene una suscripción con otra clave. No se cambiará ni eliminará sin tu autorización.');
   toggle.disabled=true;return;
  }
  const enabled=!!sub;
  toggle.disabled=false;
  if(testButton)testButton.disabled=!enabled||Notification.permission!=='granted';
  toggle.dataset.active=String(enabled);
  toggle.textContent=enabled?'Desactivar avisos':'Activar avisos';
  if(Notification.permission==='denied'){
   label.textContent='Notificaciones bloqueadas en el navegador';
   status(root,'Abre los permisos de este sitio en Chrome o Android y permite las notificaciones. La suscripción guardada no garantiza recepción.');
   if(!enabled)toggle.disabled=true;
  }else{
   label.textContent=enabled?'Servidor disponible · suscripción en este navegador':'Servidor Push disponible · falta activar este dispositivo';
   status(root,enabled
    ?'Hay una suscripción del navegador y el servidor responde. La entrega con la app cerrada aún requiere una prueba real en este teléfono y un aviso oficial publicado.'
    :'El servidor está accesible. Activa avisos para autorizar este dispositivo; no se enviará ningún mensaje de prueba automáticamente.');
  }
 }catch(_){
  label.textContent='No fue posible comprobar la suscripción';
  toggle.dataset.retry='true';toggle.textContent='Reintentar conexión';toggle.disabled=false;
  status(root,'Comprueba tu conexión y permisos de Chrome antes de volver a intentar.');
 }
}
async function enable(root){
 if(!getValues(root).types.length)throw Error('Selecciona al menos un tipo de aviso.');
 if(!supported())throw Error('Las notificaciones push no son compatibles con este navegador.');
 const info=await server('public-key');
 if(!info.publicKey)throw Error('Servidor sin clave pública VAPID');
 let permission=Notification.permission;
 if(permission==='default')permission=await Notification.requestPermission();
 if(permission!=='granted')throw Error('Debes permitir las notificaciones en el navegador.');
 const reg=await registration();
 const ready=await navigator.serviceWorker.ready;
 const manager=(ready?.scope===reg.scope?ready:reg).pushManager;
 let sub=await manager.getSubscription(),created=false;
 if(sub&&!keyMatches(sub,info.publicKey))throw Error('Ya hay otro servicio Push activo. Desactívalo desde sus ajustes antes de cambiar de servidor.');
 if(!sub){sub=await manager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(info.publicKey)});created=true;}
 try{
  const ack=await server('subscribe',{method:'POST',body:JSON.stringify({subscription:sub.toJSON(),preferences:getValues(root)})});
  if(!ack.active)throw Error('El servidor no confirmó la suscripción');
 }catch(err){if(created)await sub.unsubscribe().catch(()=>{});throw err;}
 save(getValues(root));
 status(root,'✓ Suscripción confirmada. Llegarán avisos solo después de una publicación oficial.');
}
async function disable(root){
 const sub=await subscription();
 if(sub){
  // El servidor borra la suscripción antes de quitarla del navegador.
  await server('unsubscribe',{method:'POST',body:JSON.stringify({subscription:{endpoint:sub.endpoint}})});
  await sub.unsubscribe();
 }
 status(root,'Avisos desactivados en este dispositivo.');
}
async function saveFilters(root){
 const next=getValues(root);
 if(!next.types.length)throw Error('Selecciona al menos un tipo de aviso.');
 const sub=await subscription();
 if(sub){
  const config=await server('public-key');
  if(!config?.publicKey||!keyMatches(sub,config.publicKey))throw Error('La suscripción utiliza otra clave Push. No se guardaron cambios en el servidor.');
  const ack=await server('subscribe',{method:'POST',body:JSON.stringify({subscription:sub.toJSON(),preferences:next})});
  if(!ack?.active)throw Error('El servidor no confirmó la actualización de filtros Push.');
  save(next);
  status(root,'✓ Filtros Push confirmados por el servidor para este dispositivo. La entrega real aún requiere un aviso oficial.');
 }else{
  save(next);
  status(root,'Filtros guardados solo en este dispositivo. Pulsa Activar avisos para sincronizarlos con el servidor.');
 }
}

// Probar desde el servidor el Push de ESTE teléfono. No publica avisos oficiales.
async function selfTest(root){
 if(!supported()||Notification.permission!=='granted')
  throw Error('Primero concede el permiso de notificaciones de Chrome.');
 const sub=await subscription();
 if(!sub)throw Error('Este teléfono aún no tiene suscripción Push. Pulsa Activar avisos.');
 const answer=await server('self-test',{method:'POST',body:JSON.stringify({subscription:sub.toJSON()})});
 if(!answer?.scheduled)throw Error('El servidor no confirmó la prueba privada.');
 status(root,'✓ Prueba privada programada en 15 segundos. Cierra esta pestaña ahora y revisa si llega el aviso. Si no aparece, revisa los permisos de Chrome y batería de Android. El servidor solo confirma el intento, no su recepción.');
}

/* Reutilizar el panel Push existente dentro del registro, sin segundo proveedor
   ni solicitar permiso del navegador automáticamente. */
window.LJR_V1082_PUSH_PANEL={
 // Cambiar selección visual no activa Push ni envía preferencias al servidor.
 syncSelection(host,profile={}){
  const panel=host?.querySelector?.('[data-v1082-push]');
  if(!panel)return false;
  const cat=$('[data-v1082-category]',panel),team=$('[data-v1082-team]',panel);
  if(cat&&CATEGORIES.some(([id])=>id===String(profile.category||'')))cat.value=String(profile.category);
  if(team&&profile.team!==undefined)team.value=String(profile.team||'').slice(0,90);
  const note=$('[data-v1082-status]',panel);
  if(note)note.textContent='Selección sincronizada con tu formulario. Pulsa “Guardar filtros” para actualizar una suscripción Push existente.';
  return true;
 },
 async mountInto(host,profile={}){
  if(!host)return false;
  let panel=host.querySelector('[data-v1082-push]');
  if(!panel){
   const fragment=document.createElement('div');
   fragment.innerHTML=markup();
   panel=fragment.firstElementChild;
   host.replaceChildren(panel);
  }
  await syncState(panel);
  this.syncSelection(host,profile);
  return true;
 }
};

document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-v1082-toggle],[data-v1082-save],[data-v1082-self-test]');
 if(!button||working)return;
 const root=button.closest('[data-v1082-push]');if(!root)return;
 event.preventDefault();working=true;
 const retry=button.hasAttribute('data-v1082-toggle')&&(button.dataset?.retry==='true'||button.dataset?.nativeAction==='retry');
 root.querySelectorAll('button').forEach(b=>b.disabled=true);
 status(root,retry?'Comprobando conexión…':'Guardando preferencias…');
 let message='',failed=false;
 try{
  if(isNativeApk()){
   const plugin=nativeFcm();
   if(button.hasAttribute('data-v1082-save')){
    if(plugin)await nativeSave(root,plugin);
    else{save(getValues(root));status(root,'Filtros guardados localmente; Push remoto no configurado.');}
   }else if(button.dataset.nativeAction==='retry'){/* syncState will recheck without enrolment */}
   else if(plugin&&button.dataset.nativeAction==='disable')await nativeDisable(root,plugin);
   else if(plugin&&button.dataset.nativeAction==='enable')await nativeEnable(root,plugin);
   else throw Error('Push remoto Android no disponible.');
  }
  else if(retry){basePromise=null;}
  else if(button.hasAttribute('data-v1082-self-test'))await selfTest(root);
  else if(button.hasAttribute('data-v1082-save'))await saveFilters(root);
  else{
   const sub=await subscription();
   if(sub)await disable(root);else await enable(root);
  }
  if(!retry)message=$('[data-v1082-status]',root)?.textContent||'';
 }catch(err){
  failed=true;
  message='⚠ '+String(err?.message||'No se pudo completar. Revisa conexión y permisos.');
 }
 finally{
  root.querySelectorAll('button').forEach(b=>b.disabled=false);
  try{await syncState(root)}catch(_){}
  working=false;
  // Mostrar al usuario el resultado de SU acción; la consulta de estado no lo borra.
  if(failed||(message&&!$('[data-v1082-toggle]',root)?.disabled))status(root,message);
 }
});
function mount(){
 if(renderQueued)return;renderQueued=true;
 setTimeout(async()=>{
  renderQueued=false;
  const host=routeHost();if(!host||host.querySelector('[data-v1082-push]'))return;
  const template=document.createElement('div');template.innerHTML=markup();
  const panel=template.firstElementChild;
  // Se coloca antes de la lista, sin duplicar barras ni ocupar espacio entre tarjetas.
  const anchor=host.querySelector('[data-v1073-list],.v921-field-list,[data-news-list]');
  if(anchor)anchor.before(panel);else host.append(panel);
  await syncState(panel);
 },110);
}
window.addEventListener('hashchange',mount);
window.addEventListener('pageshow',mount);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')mount();});
const screen=document.querySelector('#screen');
if(screen)new MutationObserver(mount).observe(screen,{childList:true,subtree:false});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
