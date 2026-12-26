/* Publicidad propia de Liga Juventino. Sin SDK, cobros, seguimiento ni anuncios de terceros.
 * El CMS existente autoriza la escritura; GitHub Pages ofrece un catálogo público gratuito.
 * Esta capa no toca el encabezado, navegación ni la pantalla de carga. */
(()=>{
'use strict';
if(window.LJR_ADVERTISEMENTS)return;
const PREFIX='content:ad-', CATALOG='data/advertisements.json';
const PUBLIC_CATALOG='https://jairo-franco-team.github.io/App-liga-/'+CATALOG;
const EDIT_CATALOG='https://github.com/jairo-franco-team/App-liga-/edit/main/public/'+CATALOG;
const FREE_EDITOR='https://jairo-franco-team.github.io/App-liga-/anuncios.html';
const ROUTES=['home','news','competition'];
const ROUTE_NAMES={home:'Inicio',news:'Noticias',competition:'Partidos',all:'Inicio, noticias y partidos'};
const LIMIT=3;
const $=(s,r=document)=>r.querySelector(s);
const media=()=>window.LJR_MEDIA;
const cms=()=>window.LJR_CMS;
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function safeUrl(value){
 try{const u=new URL(clean(value,1000));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function validDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');
 return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===value;
}
function leagueDay(now=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function normalize(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=clean(raw.id,100),title=clean(raw.title,100),body=clean(raw.body,240),image=safeUrl(raw.image),url=safeUrl(raw.url);
 const from=clean(raw.from,10),to=clean(raw.to,10),placement=raw.placement;
 if(!id||!title||(!body&&!image)||!Object.hasOwn(ROUTE_NAMES,placement)||raw.enabled!==true)return null;
 if((from&&!validDate(from))||(to&&!validDate(to))||(from&&to&&from>to))return null;
 if((raw.url&&!url)||(raw.image&&!image))return null;
 const priority=Math.max(0,Math.min(99,Math.trunc(Number(raw.priority)||0)));
 return {id,title,body,image,url,placement,from,to,priority,enabled:true};
}
function eligible(items,route,day=leagueDay()){
 // La pestaña Partidos de PC utiliza una ruta nativa distinta de móvil.
 if(route==='pc-fixtures')route='competition';
 if(!ROUTES.includes(route))return [];
 const seen=new Set();
 return items.map(normalize).filter(x=>x&&(x.placement==='all'||x.placement===route)&&(!x.from||x.from<=day)&&(!x.to||x.to>=day))
 .sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id)).filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true}).slice(0,LIMIT);
}
const isAdRecord=x=>typeof x?.id==='string'&&x.id.startsWith(PREFIX)&&x.kind==='news';
function sharedRecords(items){
 return (Array.isArray(items)?items:[]).filter(x=>isAdRecord(x)&&x.published===true).map(x=>({...x.payload,id:x.id,enabled:x.payload?.enabled===true}));
}
let catalog=[],scheduled=false,fetching=false;
const route=()=>String(location.hash||'').replace(/^#\/?/,'').split('?')[0]||'home';
function element(tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;
}
function card(ad){
 const art=element('article','ljr-ad-card');
 if(ad.image){
  const im=element('img','ljr-ad-image');im.alt='';im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.src=ad.image;
  im.addEventListener('error',()=>im.remove(),{once:true});art.append(im);
 }
 const copy=element('div','ljr-ad-copy');
 copy.append(element('small','ljr-ad-label','Publicidad'),element('h3','ljr-ad-title',ad.title));
 if(ad.body)copy.append(element('p','ljr-ad-body',ad.body));
 if(ad.url){const a=element('a','ljr-ad-link','Más información');a.href=ad.url;a.target='_blank';a.rel='noopener noreferrer sponsored';a.referrerPolicy='no-referrer';copy.append(a)}
 art.append(copy);return art;
}
function render(){
 const screen=$('#screen');if(!screen)return;
 const ads=eligible([...sharedRecords(cms()?.advertisements),...catalog],route());
 let section=$('[data-ljr-advertisements]',screen);
 if(!ads.length){section?.remove();return}
 const sig=JSON.stringify(ads);
 if(!section){section=element('section','ljr-advertisements');section.id='ljr-public-advertisements';section.dataset.ljrAdvertisements='';section.setAttribute('aria-label','Publicidad de patrocinadores');screen.append(section)}
 if(section.dataset.signature!==sig){section.dataset.signature=sig;section.replaceChildren(...ads.map(card))}
}
function catalogUrl(){
 const native=window.Capacitor?.isNativePlatform?.()||['capacitor:','file:'].includes(location.protocol);
 return native?PUBLIC_CATALOG:new URL(CATALOG,document.baseURI).href;
}
async function refreshCatalog(){
 if(fetching)return;fetching=true;
 try{
  const r=await fetch(catalogUrl(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Catálogo no disponible');
  const x=await r.json();
  if(x.version!==1||!Array.isArray(x.items)||x.items.length>100)throw Error('Catálogo inválido');
  catalog=x.items;queue();
 }catch{catalog=[];queue()}finally{fetching=false}
}
function queue(){
 if(scheduled)return;scheduled=true;
 requestAnimationFrame(()=>{scheduled=false;render();mountAdmin()});
}
function formPayload(form){
 const f=new FormData(form);const p={title:clean(f.get('title'),100),body:clean(f.get('body'),240),image:clean(f.get('image'),1000),url:clean(f.get('url'),1000),placement:f.get('placement'),from:clean(f.get('from'),10),to:clean(f.get('to'),10),priority:Number(f.get('priority'))||0,enabled:f.get('enabled')==='on'};
 if(!normalize({...p,id:'preview',enabled:true}))throw Error('Completa título y texto o imagen HTTPS; revisa las fechas y enlaces.');
 return p;
}
function editor(record,onSaved){
 if(!media()?.admin)return;
 const m=media().modal(record?'Editar anuncio':'Nuevo anuncio',
 '<form class="cms-form ljr-ad-form"><label>Título o negocio<input name="title" required maxlength="100"></label>'+
 '<label>Texto del anuncio<textarea name="body" maxlength="240" rows="3"></textarea></label>'+
 '<label>Enlace HTTPS de la imagen (opcional)<input name="image" type="url" maxlength="1000"></label>'+
 '<label>Enlace HTTPS del negocio (opcional)<input name="url" type="url" maxlength="1000"></label>'+
 '<label>Pantalla<select name="placement"><option value="home">Inicio</option><option value="news">Noticias</option><option value="competition">Partidos</option><option value="all">Todas las anteriores</option></select></label>'+
 '<label>Desde (opcional)<input name="from" type="date"></label><label>Hasta (opcional)<input name="to" type="date"></label>'+
 '<label>Prioridad (0–99)<input name="priority" type="number" min="0" max="99" value="0"></label>'+
 '<label class="liga-remember"><input name="enabled" type="checkbox"> Publicar anuncio</label>'+
 '<button type="submit">Guardar anuncio</button><button type="button" data-ad-preview>Vista previa</button></form><div data-ad-preview-box></div>');
 const form=$('form',m),status=$('[data-status]',m),p=record?.payload||{};
 for(const k of ['title','body','image','url','placement','from','to','priority'])if(p[k]!=null)form.elements[k].value=p[k];
 form.elements.enabled.checked=Boolean(record?.published&&p.enabled);
 $('[data-ad-preview]',m).onclick=()=>{try{const ad=normalize({...formPayload(form),id:'preview',enabled:true});$('[data-ad-preview-box]',m).replaceChildren(card(ad));status.textContent='Vista previa; todavía no se ha publicado.'}catch(e){status.textContent=e.message}};
 form.onsubmit=async ev=>{
  ev.preventDefault();const b=$('[type=submit]',form);if(!media()?.admin){status.textContent='Inicia sesión de administración.';return}
  b.disabled=true;status.textContent='Guardando…';
  try{
   const payload=formPayload(form),id=record?.id||PREFIX+crypto.randomUUID();
   await media().api('content/'+encodeURIComponent(id),{method:'PUT',body:{kind:'news',payload,revision:record?.revision||0,published:payload.enabled}});
   await cms()?.refresh?.();queue();status.textContent='Guardado en el servidor. '+(payload.enabled?'Se mostrará según la vigencia elegida.':'Anuncio desactivado.');
   b.textContent='Guardado';onSaved?.();
  }catch(e){status.textContent='No se guardó: '+e.message+'. Puedes usar el catálogo de GitHub sin contratar otro servicio.';b.disabled=false}
 };
}
function manager(){
 if(!media()?.admin)return media()?.login?.(manager);
 const m=media().modal('Anuncios y publicidad','<div class="ljr-ad-admin">'+
 '<p>Coloca publicidad propia en la app y en la web. No se contrata ninguna red de anuncios. Los anuncios aparecen solo durante su vigencia.</p>'+
 '<button type="button" data-ad-new>Crear anuncio</button><div data-ad-list aria-live="polite"></div>'+
 '<p>Alternativa gratuita: <a data-ad-free-editor target="_blank" rel="noopener noreferrer">Editor de publicidad sin código</a>. Prepara y copia tu catálogo; solo la cuenta autorizada en GitHub puede publicarlo.</p><p><a data-ad-github target="_blank" rel="noopener noreferrer">Abrir archivo en GitHub</a></p></div>');
 $('[data-ad-github]',m).href=EDIT_CATALOG;
 $('[data-ad-free-editor]',m).href=FREE_EDITOR;
 const list=$('[data-ad-list]',m),status=$('[data-status]',m);
 $('[data-ad-new]',m).onclick=()=>editor(null,load);
 async function load(){
  list.textContent='Consultando anuncios…';
  try{
   const result=await media().api('content?admin=1');if(!m.isConnected||!media()?.admin)return;
   if(!Array.isArray(result?.items))throw Error('Respuesta inválida');
   const records=result.items.filter(isAdRecord);list.replaceChildren();
   if(!records.length)list.textContent='Aún no hay anuncios registrados en el CMS.';
   for(const x of records){
    const row=element('div','ljr-ad-admin-row'),edit=element('button','','Editar'),del=element('button','','Retirar');
    edit.type=del.type='button';row.append(element('strong','',clean(x.payload?.title,100)||'Anuncio'),element('small','',x.published&&x.payload?.enabled?'Publicado (sujeto a vigencia)':'Desactivado'),edit,del);
    edit.onclick=()=>editor(x,load);
    del.onclick=async()=>{if(!media()?.admin||!confirm('¿Retirar este anuncio para todos?'))return;del.disabled=true;
     try{await media().api('content/'+encodeURIComponent(x.id),{method:'DELETE',body:{revision:x.revision}});await cms()?.refresh?.();queue();await load()}
     catch(e){status.textContent='No se pudo retirar: '+e.message;del.disabled=false}
    };
    list.append(row);
   }
  }catch(e){if(m.isConnected)list.textContent='No se pudo consultar el CMS: '+e.message+'. Usa GitHub como alternativa.'}
 }
 load();
}
function mountAdmin(){
 for(const panel of document.querySelectorAll('.sp-page[data-sp-page="advertising"]')){
  if($('[data-ljr-ad-sponsor]',panel))continue;
  const b=element('button','sp-btn sp-primary','Gestionar anuncios públicos');b.type='button';b.dataset.ljrAdSponsor='';b.onclick=manager;panel.append(b);
 }
 if(!media()?.admin){document.querySelectorAll('[data-ljr-ad-admin]').forEach(n=>n.remove());return}
 for(const grid of document.querySelectorAll('.liga-media-modal > section.ljr-admin-manage .ljr-editor-hub-grid')){
  if($('[data-ljr-ad-admin]',grid))continue;
  const b=element('button');b.type='button';b.dataset.ljrAdAdmin='';const t=element('span','','Anuncios y publicidad');t.append(element('small','','Publicar para PC, móvil y APK'));b.append(element('b','','▣'),t);b.onclick=manager;grid.append(b);
 }
}
function start(){
 if(!$('#screen'))return; // En el editor independiente solo se usan validadores.
 const obs=new MutationObserver(queue);obs.observe(document.body,{subtree:true,childList:true});
 for(const event of ['hashchange','liga:content','liga:admin'])window.addEventListener(event,queue);
 window.addEventListener('online',()=>{refreshCatalog();cms()?.refresh?.()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshCatalog();cms()?.refresh?.();queue()}});
 setInterval(()=>{if(!document.hidden){refreshCatalog();queue()}},5*60*1000);
 refreshCatalog();queue();
}
window.LJR_ADVERTISEMENTS={open:manager,refresh:refreshCatalog,normalize,eligible,sharedRecords,leagueDay,catalogUrl};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
