/* Borrador local: ninguna escritura remota, token o datos privados.
   La única publicación se hace conscientemente en GitHub. */
(()=>{
'use strict';
const ads=window.LJR_ADVERTISEMENTS;
const $=id=>document.getElementById(id),form=$('form'),list=$('list'),status=$('status');
const names=ads.ROUTE_NAMES;
let entries=[],loaded=false,dirty=false,editing=null;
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
function render(){
 $('save').disabled=!loaded;$('copy').disabled=$('download').disabled=!loaded;
 $('output').value=loaded?serialize():'';
 list.replaceChildren();
 if(!loaded)return;
 if(!entries.length)list.append(el('p','No hay anuncios en este catálogo.'));
 for(const x of entries){
  const row=el('article','','ad-row');
  row.append(el('strong',x.title),el('small',names[x.placement]+' · '+(x.mediaUrl?ads.MEDIA_NAMES[x.mediaType]+' · ':'')+(x.example?'Ejemplo · ':'')+(x.enabled?'Activo':'Pausado')+(x.from?' · Desde '+x.from:'')+(x.to?' · Hasta '+x.to:'')));
  const controls=el('div','','buttons'),edit=el('button','Editar'),pause=el('button',x.enabled?'Pausar':'Activar'),remove=el('button','Retirar');
  for(const b of [edit,pause,remove])b.type='button';
  edit.onclick=()=>{files.reset();editing=x.id;for(const [key,value] of Object.entries(x)){if(key!=='id'&&form.elements[key]){if(key==='enabled'||key==='example')form.elements[key].checked=value;else form.elements[key].value=value}}$('form-heading').textContent='Editar anuncio';$('save').textContent='Guardar cambio en borrador';preview();form.scrollIntoView({behavior:'smooth'})};
  pause.onclick=()=>{entries=entries.map(a=>a.id===x.id?{...a,enabled:!a.enabled}:a);if(editing===x.id)form.elements.enabled.checked=!x.enabled;changed()};
  remove.onclick=()=>{if(!confirm('¿Retirar este anuncio del borrador?'))return;entries=entries.filter(a=>a.id!==x.id);if(editing===x.id)reset();changed()};
  controls.append(edit,pause,remove);row.append(controls);list.append(row);
 }
}
function changed(){dirty=true;status.textContent='Cambios en borrador; todavía no se publicaron.';render()}
function reset(){editing=null;form.reset();form.elements.enabled.checked=true;$('form-heading').textContent='Nuevo anuncio';$('save').textContent='Agregar al catálogo';preview()}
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
 if(dirty&&!confirm('Descartar los cambios sin publicar y cargar el catálogo remoto?'))return;
 $('reload').disabled=true;
 try{
  const r=await fetch(ads.catalogUrl(),{cache:'no-store',credentials:'omit'});
  if(!r.ok)throw Error('No se pudo leer el catálogo publicado.');
  entries=checkCatalog(await r.json());loaded=true;dirty=false;reset();render();status.textContent='Catálogo cargado. '+entries.length+' anuncio(s).';
 }catch(e){status.textContent=e.message+' Puedes importar un respaldo válido. No se sobrescribirá el borrador.'}
 finally{$('reload').disabled=false}
}
form.addEventListener('input',preview);
form.onsubmit=e=>{
 e.preventDefault();if(!loaded)return;
 try{files.ensureReady();const raw=fields(),x=ads.normalize({...raw,enabled:true});if(!x)throw Error('Revisa título, texto o archivo, formato, enlaces HTTPS, vigencia y WhatsApp comercial.');
  if(!editing&&entries.length>=100)throw Error('Se alcanzó el límite de 100 anuncios.');
  const a={...x,enabled:raw.enabled};entries=editing?entries.map(old=>old.id===editing?a:old):[...entries,a];reset();changed();
 }catch(e){status.textContent=e.message}
};
$('cancel').onclick=reset;$('reload').onclick=load;
$('import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(file.size>300000)throw Error('Archivo demasiado grande.');const result=checkCatalog(JSON.parse(await file.text()));if(dirty&&!confirm('¿Reemplazar el borrador con este respaldo?'))return;entries=result;loaded=true;reset();changed()}
 catch(err){status.textContent='No se importó: '+err.message}finally{e.target.value=''}
};
$('copy').onclick=async()=>{
 if(!loaded)return;
 try{await navigator.clipboard.writeText(serialize());$('publish-status').textContent='Catálogo copiado. Ahora abre GitHub y pega el contenido.'}
 catch{$('output').focus();$('output').select();$('publish-status').textContent='Seleccioné el texto. Cópialo manualmente antes de abrir GitHub.'}
};
$('download').onclick=()=>{
 if(!loaded)return;
 const url=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}));const a=el('a');a.href=url;a.download='advertisements.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
render();load();
})();
