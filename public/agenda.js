'use strict';
const loginURL='https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyBBEtWQfLSN0DRz6fBn2HuKG7iWn4iFsMg';
const url='https://liga-avisos-api-production-dc421c8a.up.railway.app/private/agenda';
const $=id=>document.getElementById(id);
let token='',timer,epoch=0,items=[],editing,busy=false;
const message=s=>{$('status').textContent=s;if(s)$('status').focus()};
function clearDraft(){
 editing={id:crypto.randomUUID(),revision:0};
 $('draft').reset();$('heading').textContent='Nuevo borrador';
}
function closeAgenda(s=''){
 epoch++;clearTimeout(timer);token='';items=[];editing=null;
 $('items').replaceChildren();$('draft').reset();$('access').reset();
 $('workspace').hidden=true;$('signin').hidden=false;message(s);
}
async function run(fn){
 if(busy)return;
 busy=true;const current=epoch;
 const fields=document.querySelectorAll('button:not(#exit),input,select,textarea');
 fields.forEach(x=>x.disabled=true);
 try{await fn(current)}
 catch(e){if(current===epoch)message(e.publicMessage||'Sin respuesta del servicio. Comprueba la conexión y vuelve a intentarlo.')}
 finally{busy=false;fields.forEach(x=>x.disabled=false)}
}
async function request(current,body,login=false){
 const r=await fetch(login?loginURL:url,{method:body?'POST':'GET',cache:'no-store',credentials:'omit',redirect:'error',
  signal:AbortSignal.timeout(15000),headers:{...(body?{'Content-Type':'application/json'}:{}),...(!login?{Authorization:'Bearer agenda.'+token}:{})},
  body:body?JSON.stringify(body):undefined});
 const data=await r.json();
 if(epoch!==current)throw Error();
 if(!login&&r.status===401){closeAgenda(data.error);throw Error()}
 if(!r.ok)throw {publicMessage:login?'Revisa tu correo y contraseña del perfil de la Liga.':data.error||'No se pudo guardar el cambio.'};
 return data;
}
function render(){
 $('items').replaceChildren();$('export').hidden=!items.length;
 if(!items.length)$('items').textContent='Aún no hay borradores.';
 for(const row of items){
  const card=document.createElement('article');
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;card.append(el);return el};
  add('small',(row.kind==='junta'?'Junta':'Aviso')+' · '+new Date(row.when).toLocaleString('es-MX'));
  add('h3',row.title);add('p',row.body);
  add('button','Editar').onclick=()=>{
   if(busy)return;
   if(($('title').value||$('body').value)&&!confirm('¿Reemplazar el texto del formulario por este borrador?'))return;
   editing={id:row.id,revision:row.revision};
   for(const key of ['title','body','kind'])$(key).value=row[key];
   const d=new Date(row.when);
   $('when').value=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
   $('heading').textContent='Editar borrador';$('title').focus();
  };
  $('items').append(card);
 }
}
async function refresh(current){const result=await request(current);if(current!==epoch)return;items=result.items;render()}
$('access').onsubmit=e=>{
 e.preventDefault();run(async current=>{
  const password=$('pass').value;$('pass').value='';
  message('Verificando tu perfil…');
  const r=await request(current,{email:$('email').value.trim(),password,returnSecureToken:true},true);
  if(!r.idToken||current!==epoch)throw Error();
  token=r.idToken;
  timer=setTimeout(()=>closeAgenda('La sesión de 15 minutos terminó. Vuelve a entrar.'),900000);
  try{await refresh(current)}catch(err){token='';clearTimeout(timer);throw err}
  if(current!==epoch)return;
  $('workspace').hidden=false;$('signin').hidden=true;clearDraft();message('Sesión privada de 15 minutos.');
 });
};
$('draft').onsubmit=e=>{
 e.preventDefault();run(async current=>{
  const data=await request(current,{...editing,kind:$('kind').value,title:$('title').value,body:$('body').value,when:new Date($('when').value).toISOString()});
  if(current!==epoch)return;
  items=[data.item,...items.filter(x=>x.id!==data.item.id)];render();clearDraft();message('Borrador guardado en privado.');
 });
};
$('refresh').onclick=()=>run(async current=>{await refresh(current);if(current===epoch)message('Lista actualizada.')});
$('clear').onclick=clearDraft;
$('exit').onclick=()=>closeAgenda('Sesión cerrada.');
window.addEventListener('pagehide',()=>closeAgenda());
$('export').onclick=()=>{
 const a=document.createElement('a');a.download='Agenda-Liga.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
