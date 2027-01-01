/* Borrador local: ninguna escritura remota, token o datos privados.
   La única publicación se hace conscientemente en GitHub. */
(()=>{
'use strict';
const ads=window.LJR_ADVERTISEMENTS;
const $=id=>document.getElementById(id),form=$('form'),list=$('list'),status=$('status');
const names=ads.ROUTE_NAMES;
const CMS_PUBLIC='https://liga-juventino-media.ruchiz27mb0698.chatgpt.site/api/content';
let revision='',checking=false,formChanged=false;
let entries=[],loaded=false,dirty=false,editing=null,baseline=null,overrides=new Map(),cmsKnown=false;
 $('media-fields').innerHTML=ads.mediaFieldsMarkup();
 $('contact-fields').innerHTML=ads.contactFieldsMarkup();
 $('placement-fields').innerHTML=ads.placementFieldsMarkup();
 const files=ads.bindMediaFields(form,()=>preview());
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node};
function checkCatalog(value){
 if(value?.version!==1||!Array.isArray(value.items)||value.items.length>100)throw Error('El catálogo debe tener versión 1 y máximo 100 anuncios.');
 const ids=new Set();
 return value.items.map(raw=>{
  if(typeof raw?.enabled!=='boolean')throw Error('Cada anuncio debe indicar si está activo.');
  const x=ads.normalize({...raw,enabled:true});
  if(!x||ids.has(x.id))throw Error('Anuncio inválido o ID repetido. No se cargó ningún cambio.');
  ids.add(x.id);return {...x,enabled:raw.enabled};
 });
}
function serialize(){return JSON.stringify({version:1,items:entries},null,2)+'\n'}
async function loadOverrides(){
 try{
  const r=await fetch(CMS_PUBLIC,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('CMS no disponible');
  const data=await r.json();if(!Array.isArray(data.items))throw Error('Respuesta inválida');
  overrides=new Map(data.items.filter(x=>x?.published===true&&x.kind==='news'&&ads.catalogId(x)).map(x=>[ads.catalogId(x),x]));
  cmsKnown=true;
 }catch{cmsKnown=false} // Keep previously detected overrides protected.
 const n=overrides.size;
 $('cms-status').textContent=cmsKnown
  ?(n?n+' anuncio(s) tienen prioridad en la administración de la Liga. Edítalos allí, no en GitHub.':'No se detectaron anuncios del catálogo administrados por el CMS.')
  :'No se pudo comprobar el CMS. Sus cambios tienen prioridad sobre GitHub; las filas ya identificadas siguen protegidas.';
}
function protectedConflicts(items){
 if(!baseline)return [];
 const current=new Map(items.map(x=>[x.id,JSON.stringify(x)]));
 return [...overrides.keys()].filter(id=>(baseline.get(id)||null)!==(current.get(id)||null));
}
function protect(items){
 if(!overrides.size)return;
 if(!baseline)throw Error('Carga primero el catálogo publicado para proteger los anuncios administrados.');
 const id=protectedConflicts(items)[0];
 if(id)throw Error('El anuncio '+id+' se administra en la Liga. Usa Restaurar filas protegidas antes de copiar.');
}
function render(){
 $('save').disabled=!loaded;$('prepare').disabled=$('verify').disabled=$('copy').disabled=!loaded||checking;$('download').disabled=!loaded;
 $('restore-protected').hidden=!loaded||!protectedConflicts(entries).length;
 $('output').value=loaded?serialize():'';
 list.replaceChildren();
 if(!loaded)return;
 if(!entries.length)list.append(el('p','No hay anuncios en este catálogo.'));
 for(const x of entries){
  const row=el('article','','ad-row');
  const override=overrides.get(x.id);
  if(override){
   const p=override.payload||{},link=el('a','Administrar en la Liga','primary');
   link.href=$('cms-link').href;link.target='_blank';link.rel='noopener noreferrer';
   row.append(el('strong',p.title||x.title),el('small','Administrado en el CMS · '+(p.enabled?'Activo':'Pausado')+' · Los cambios aquí no se publican sobre esta fila.'),link);
   list.append(row);continue;
  }
  row.append(el('strong',x.title),el('small',names[x.placement]+' · '+(x.mediaUrl?ads.MEDIA_NAMES[x.mediaType]+' · ':'')+(x.example?'Ejemplo · ':'')+(x.enabled?'Activo':'Pausado')+(x.from?' · Desde '+x.from:'')+(x.to?' · Hasta '+x.to:'')));
  const controls=el('div','','buttons'),edit=el('button','Editar'),pause=el('button',x.enabled?'Pausar':'Activar'),remove=el('button','Retirar');
  for(const b of [edit,pause,remove])b.type='button';
  edit.onclick=()=>{if(formChanged&&!confirm('¿Descartar los cambios del formulario y editar otro anuncio?'))return;formChanged=false;files.reset();editing=x.id;for(const [key,value] of Object.entries(x)){if(key!=='id'&&form.elements[key]){if(key==='enabled'||key==='example')form.elements[key].checked=value;else form.elements[key].value=value}}$('form-heading').textContent='Editar anuncio';$('save').textContent='Guardar cambio en borrador';preview();form.scrollIntoView({behavior:'smooth'})};
  pause.onclick=()=>{entries=entries.map(a=>a.id===x.id?{...a,enabled:!a.enabled}:a);if(editing===x.id)form.elements.enabled.checked=!x.enabled;changed()};
  remove.onclick=()=>{if(!confirm('¿Retirar este anuncio del borrador?'))return;entries=entries.filter(a=>a.id!==x.id);if(editing===x.id)reset();changed()};
  controls.append(edit,pause,remove);row.append(controls);list.append(row);
 }
}
function changed(){dirty=true;$('upload').hidden=true;$('publish-status').textContent='';status.textContent='Cambios en borrador; todavía no se publicaron.';render()}
function reset(){formChanged=false;editing=null;form.reset();form.elements.enabled.checked=true;$('form-heading').textContent='Nuevo anuncio';$('save').textContent='Agregar al catálogo';preview()}
function fields(){
 const f=new FormData(form);
 return {id:editing||'ad-'+crypto.randomUUID(),title:f.get('title'),body:f.get('body'),mediaType:f.get('mediaType'),mediaUrl:f.get('mediaUrl'),url:f.get('url'),locality:f.get('locality'),whatsapp:f.get('whatsapp'),placement:f.get('placement'),example:f.get('example')==='on',from:f.get('from'),to:f.get('to'),priority:Number(f.get('priority')),enabled:f.get('enabled')==='on'};
}
function preview(){
 const box=$('preview'),raw=fields(),a=ads.normalize({...raw,enabled:true});box.replaceChildren();box.hidden=!a;if(!a)return;
 box.append(el('small',a.example?'Ejemplo de referencia · Vista previa':'Publicidad local · Vista previa'));
 const visual=ads.createMediaNode(a,files.localUrl(a.mediaUrl));if(visual)box.append(visual);
 box.append(el('h3',a.title));if(a.body)box.append(el('p',a.body));if(a.locality)box.append(el('p',a.locality));if(a.url)box.append(el('p','Enlace: '+a.url));if(a.whatsapp)box.append(el('p','WhatsApp comercial: +'+a.whatsapp));
}
async function load(){
 if((dirty||formChanged)&&!confirm('Descartar los cambios sin publicar y cargar el catálogo remoto?'))return;
 $('reload').disabled=true;
 try{
  const [r]=await Promise.all([fetch(ads.catalogUrl(),{cache:'no-store',credentials:'omit'}),loadOverrides()]);
  if(!r.ok)throw Error('No se pudo leer el catálogo publicado.');
  entries=checkCatalog(await r.json());revision=r.headers.get('X-Catalog-Revision')||'';baseline=new Map(entries.map(x=>[x.id,JSON.stringify(x)]));loaded=true;dirty=false;$('upload').hidden=true;$('publish-status').textContent='';reset();render();status.textContent='Catálogo cargado. '+entries.length+' anuncio(s).';
 }catch(e){status.textContent=e.message+' Puedes importar un respaldo válido. No se sobrescribirá el borrador.'}
 finally{$('reload').disabled=false}
}
form.addEventListener('input',()=>{formChanged=true;$('upload').hidden=true;$('publish-status').textContent='';preview()});
form.onsubmit=e=>{
 e.preventDefault();if(!loaded)return;
 try{files.ensureReady();const raw=fields(),x=ads.normalize({...raw,enabled:true});if(!x)throw Error('Revisa título, texto o archivo, formato, enlaces HTTPS, vigencia y WhatsApp comercial.');
  if(overrides.has(x.id))throw Error('Este anuncio se administra en la Liga, no en el catálogo de GitHub.');
  if(!editing&&entries.length>=100)throw Error('Se alcanzó el límite de 100 anuncios.');
  const a={...x,enabled:raw.enabled};entries=editing?entries.map(old=>old.id===editing?a:old):[...entries,a];reset();changed();
 }catch(e){status.textContent=e.message}
};
$('cancel').onclick=reset;$('reload').onclick=load;
$('restore-protected').onclick=()=>{
 if(!baseline)return;
 const ids=new Set(protectedConflicts(entries));if(!ids.size)return;
 if(!confirm('¿Restaurar solo las filas protegidas? Los demás cambios se conservarán.'))return;
 entries=entries.filter(x=>!ids.has(x.id));
 for(const id of ids)if(baseline.has(id))entries.push(JSON.parse(baseline.get(id)));
 if(editing&&ids.has(editing))reset();
 changed();status.textContent='Filas protegidas restauradas. Los demás cambios siguen en el borrador.';
};
$('import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(file.size>300000)throw Error('Archivo demasiado grande.');const result=checkCatalog(JSON.parse(await file.text()));protect(result);if((dirty||formChanged)&&!confirm('¿Reemplazar el borrador con este respaldo?'))return;entries=result;loaded=true;reset();changed()}
 catch(err){status.textContent='No se importó: '+err.message}finally{e.target.value=''}
};
// Compare normalized records by stable ID. Never publish a stale full catalog.
async function reconcilePublished(snapshot,original){
 if(!baseline)throw Error('Descarga tu borrador y carga el catálogo publicado antes de copiar.');
 const response=await fetch(ads.catalogUrl(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('No se pudo comprobar el catálogo publicado.');
 const remote=checkCatalog(await response.json());
 const latestRevision=response.headers.get('X-Catalog-Revision')||'';
 if(snapshot!==serialize()||original!==baseline||formChanged)throw Error('El borrador cambió. Revísalo y vuelve a copiar.');
 revision=latestRevision;
 const map=items=>new Map(items.map(x=>[x.id,JSON.stringify(x)]));
 const latest=map(remote),local=map(entries);
 if(JSON.stringify([...latest])===JSON.stringify([...baseline]))return true;
 const value=id=>local.get(id)===baseline.get(id)?latest.get(id):local.get(id);
 const ids=new Set([...baseline.keys(),...latest.keys(),...local.keys()]);
 for(const id of ids){
  if(latest.get(id)!==baseline.get(id)&&local.get(id)!==baseline.get(id)&&local.get(id)!==latest.get(id)){
   const row=JSON.parse(local.get(id)||latest.get(id)||baseline.get(id));
   throw Error('Otra persona modificó «'+row.title+'». Descarga tu respaldo, actualiza el catálogo y revisa ese anuncio antes de copiar.');
  }
 }
 const order=new Set([...latest.keys(),...local.keys()]);
 const merged=checkCatalog({version:1,items:[...order].map(value).filter(Boolean).map(x=>JSON.parse(x))});
 entries=merged;baseline=latest;changed();
 return false;
}
async function prepare(mode){
 if(!loaded||checking)return;
 const msg=$('publish-status');
 if(formChanged){msg.textContent='Guarda el anuncio en el borrador antes de continuar.';return}
 checking=true;$('copy').disabled=$('verify').disabled=$('prepare').disabled=true;$('upload').hidden=true;
 const snapshot=serialize(),original=baseline;
 msg.textContent='Comprobando el catálogo publicado…';
 try{
  if(mode==='verify'){
   const r=await fetch(window.ligaPC?.published||ads.catalogUrl(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error('No se pudo leer el catálogo público.');
   const published=checkCatalog(await r.json());
   if(snapshot!==serialize()||original!==baseline||formChanged)throw Error('Cambió el borrador. Vuelve a comprobarlo.');
   if(JSON.stringify(published)!==JSON.stringify(entries)){
    msg.textContent='La versión pública aún no coincide. Si ya confirmaste en GitHub, espera a que termine la publicación y vuelve a comprobar. Se conserva el borrador.';
    return;
   }
   baseline=new Map(published.map(x=>[x.id,JSON.stringify(x)]));dirty=false;
   status.textContent='El catálogo público coincide con el borrador.';
   msg.textContent='Catálogo verificado en la web. La vigencia, las pausas y los anuncios administrados por la Liga determinan qué se muestra.';
   return;
  }
  await loadOverrides();render();protect(entries);
  if(!cmsKnown&&!confirm('No se pudo comprobar el CMS. Sus cambios podrían tener prioridad. ¿Quieres continuar de todos modos?')){msg.textContent='Copia cancelada.';return}
  if(snapshot!==serialize()||original!==baseline||formChanged)throw Error('El borrador cambió. Revísalo y vuelve a copiar.');
  if(!await reconcilePublished(snapshot,original)){
   msg.textContent='Se incorporaron cambios publicados. Revisa el borrador y repite la operación.';return;
  }
  if(snapshot!==serialize()||original!==baseline||formChanged)throw Error('El borrador cambió. Revísalo y vuelve a copiar.');
  if(mode==='direct'){
   if(!revision||!window.ligaPC)throw Error('Actualiza el catálogo de GitHub.');
   if(!confirm('¿Publicar el catálogo completo en la app azul? Se guardará en GitHub y se actualizará la web.')){msg.textContent='Publicación cancelada.';return}
   const result=await window.ligaPC.publish(snapshot,revision);
   if(snapshot!==serialize()||original!==baseline||formChanged){
    msg.textContent='GitHub recibió la versión anterior. Conserva tus nuevos cambios y revisa el catálogo.';return;
   }
   baseline=new Map(entries.map(x=>[x.id,JSON.stringify(x)]));revision=result.sha;
   msg.textContent='Guardado en GitHub. Cuando termine el despliegue, pulsa Comprobar publicación.';
   return;
  }
  if(mode==='file'){
   download(snapshot);$('upload').hidden=false;
   msg.textContent='Archivo preparado. En GitHub selecciona advertisements.json y confirma el cambio. Si el teléfono agregó un número al nombre, quítalo antes de subirlo.';
   return;
  }
  try{await navigator.clipboard.writeText(snapshot);msg.textContent='Catálogo copiado. Ahora abre GitHub y pega el contenido.'}
  catch{$('output').focus();$('output').select();msg.textContent='Seleccioné el texto. Cópialo manualmente antes de abrir GitHub.'}
 }catch(e){msg.textContent=(mode==='verify'?'No se pudo verificar. ':mode==='direct'?'No se publicó. ':mode==='file'?'No se preparó el archivo. ':'No se copió. ')+e.message+' Tu borrador se conserva.'}
 finally{checking=false;$('prepare').disabled=$('verify').disabled=$('copy').disabled=!loaded}
};
$('copy').onclick=()=>prepare('copy');
$('prepare').onclick=()=>prepare('file');
$('verify').onclick=()=>prepare('verify');
$('download').onclick=()=>{if(loaded)download(serialize())};
function download(snapshot){
 const url=URL.createObjectURL(new Blob([snapshot],{type:'application/json'}));const a=el('a');a.href=url;a.download='advertisements.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
window.addEventListener('beforeunload',event=>{if(dirty||formChanged){event.preventDefault();event.returnValue=''}});
if(window.ligaPC){
 const button=el('button','Publicar directamente en GitHub','primary');
 button.type='button';button.id='direct';
 button.onclick=async()=>{button.disabled=true;try{await prepare('direct')}finally{button.disabled=false}};
 $('prepare').before(button);
}
render();load();
})();
