/* Publicidad propia de Liga Juventino. Sin SDK publicitario, cobros ni seguimiento propio; las referencias están identificadas.
 * El CMS existente autoriza la escritura; GitHub Pages ofrece un catálogo público gratuito.
 * Esta capa no toca el encabezado, navegación ni la pantalla de carga. */
(()=>{
'use strict';
if(window.LJR_ADVERTISEMENTS)return;
const PREFIX='content:ad-', CATALOG='data/advertisements.json';
// An override is a published CMS record, even when its payload is paused.
// Keeping the tombstone prevents a retired catalog example from reappearing.
const CATALOG_PREFIX=PREFIX+'catalog-';
const CATALOG_CACHE='ljr-public-ad-catalog-overrides-v1';
function catalogRecordId(id){
 return typeof id==='string'&&/^[a-z0-9][a-z0-9_-]{0,69}$/i.test(id)?CATALOG_PREFIX+id:'';
}
function catalogId(record){
 const id=typeof record?.id==='string'&&record.id.startsWith(CATALOG_PREFIX)?record.id.slice(CATALOG_PREFIX.length):'';
 return catalogRecordId(id)?id:'';
}
const PUBLIC_CATALOG='https://jairo-franco-team.github.io/App-liga-/'+CATALOG;
const EDIT_CATALOG='https://github.com/jairo-franco-team/App-liga-/edit/main/public/'+CATALOG;
const FREE_EDITOR='https://jairo-franco-team.github.io/App-liga-/anuncios.html';
const ASSET_BASE='https://jairo-franco-team.github.io/App-liga-/ads-media/';
// Catalogued examples are served from own assets, not external advertisers.
const BUNDLED_AD_MEDIA=new Map(['tupedidojr-20261227.jpg','ejemplo-tacos-cuadrado.jpg','ejemplo-deportes-banner.jpg','ejemplo-barberia-cuadrado.jpg','ejemplo-bebidas-animado.gif','ejemplo-comercio-banner.jpg','ejemplo-comercio-video.mp4','ejemplo-panaderia-banner.jpg','ejemplo-taller-banner.jpg'].map(file=>[ASSET_BASE+file,'ads-media/'+file]));
const BUNDLED_AD_SIZES=new Map([[ASSET_BASE+'tupedidojr-20261227.jpg',[900,267]],[ASSET_BASE+'ejemplo-tacos-cuadrado.jpg',[640,640]],[ASSET_BASE+'ejemplo-deportes-banner.jpg',[720,480]],[ASSET_BASE+'ejemplo-barberia-cuadrado.jpg',[640,640]],[ASSET_BASE+'ejemplo-bebidas-animado.gif',[480,320]],[ASSET_BASE+'ejemplo-comercio-banner.jpg',[720,328]],[ASSET_BASE+'ejemplo-comercio-video.mp4',[640,360]],[ASSET_BASE+'ejemplo-panaderia-banner.jpg',[900,300]],[ASSET_BASE+'ejemplo-taller-banner.jpg',[900,300]]]);
const BUNDLED_AD_POSTERS=new Map([[ASSET_BASE+'ejemplo-comercio-video.mp4','ads-media/ejemplo-comercio-video.jpg']]);
const ASSET_UPLOAD='https://github.com/jairo-franco-team/App-liga-/upload/main/public/ads-media';
const MEDIA_TYPES=['image','gif','video'];
const MEDIA_NAMES={image:'Imagen',gif:'GIF animado',video:'Video'};
const FILE_LIMIT=20*1024*1024;
const FILE_FORMATS={jpg:['image','image/jpeg'],jpeg:['image','image/jpeg'],png:['image','image/png'],webp:['image','image/webp'],gif:['gif','image/gif'],mp4:['video','video/mp4'],webm:['video','video/webm']};
const ROUTES=['home','news','competition','standings','scorers','video'];
const ROUTE_NAMES={home:'Inicio · principal','home-end':'Inicio · parte inferior',competition:'Partidos',standings:'Clasificación',scorers:'Goleadores y rankings',news:'Noticias',video:'Liga TV',all:'Todas las pantallas compatibles (principal)'};
const ROUTE_ALIASES={'pc-fixtures':'competition','pc-standings':'standings',positions:'standings','pc-scorers':'scorers',rankings:'scorers'};
function canonicalRoute(value){return Object.hasOwn(ROUTE_ALIASES,value)?ROUTE_ALIASES[value]:value}
function placementFieldsMarkup(){return '<label>Ubicación del anuncio<select name="placement">'+Object.entries(ROUTE_NAMES).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label><label class="liga-remember"><input type="checkbox" name="example"> Mostrar como ejemplo de referencia (no como patrocinador contratado)</label>'}
const LIMIT=3;
const $=(s,r=document)=>r.querySelector(s);
const media=()=>window.LJR_MEDIA;
const isGreenUrl=value=>{try{const h=new URL(value).hostname.toLowerCase().replace(/\.$/,'');return h==='juventinorosasliga.com'||h.endsWith('.juventinorosasliga.com')}catch{return false}};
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
const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'});
function leagueDay(now=new Date()){
 const p=Object.fromEntries(calendar.formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function businessWhatsApp(value){
 const raw=clean(value,30);if(!raw)return '';
 if(!/^[+\d ()-]+$/.test(raw))return '';
 let number=raw.replace(/\D/g,'');if(number.length===10)number='52'+number;
 return /^52[1-9]\d{9}$/.test(number)?number:'';
}
function contactFieldsMarkup(){
 return '<label>Localidad o dirección pública del negocio (opcional)<input name="locality" maxlength="120" placeholder="Ej. Juventino Rosas, Gto."></label>'+
 '<label>WhatsApp comercial de México (opcional)<input name="whatsapp" type="tel" maxlength="30" inputmode="tel" placeholder="10 dígitos o +52"></label>';
}
function normalize(raw){
 if(!raw||typeof raw!=='object')return null;
 const id=clean(raw.id,100),title=clean(raw.title,100),body=clean(raw.body,240),url=safeUrl(raw.url);
 const locality=clean(raw.locality,120),whatsapp=businessWhatsApp(raw.whatsapp);
 if(raw.whatsapp&&!whatsapp)return null;
 const supplied=raw.mediaUrl||raw.image||raw.video||'',mediaUrl=safeUrl(supplied);
 const inferred=raw.video?'video':/\.gif(?:[?#]|$)/i.test(String(supplied))?'gif':/\.(?:mp4|webm)(?:[?#]|$)/i.test(String(supplied))?'video':'image';
 const mediaType=raw.mediaType||inferred;
 const from=clean(raw.from,10),to=clean(raw.to,10),placement=raw.placement;
 if(!id||!title||(!body&&!mediaUrl)||!Object.hasOwn(ROUTE_NAMES,placement)||raw.enabled!==true||!MEDIA_TYPES.includes(mediaType))return null;
 if((from&&!validDate(from))||(to&&!validDate(to))||(from&&to&&from>to))return null;
 if((raw.url&&!url)||(supplied&&!mediaUrl)||(raw.image&&!safeUrl(raw.image))||(raw.video&&!safeUrl(raw.video)))return null;
 const priority=Math.max(0,Math.min(99,Math.trunc(Number(raw.priority)||0)));
 // image conserva compatibilidad con APK anteriores para imagen/GIF.
 const image=mediaType==='video'?'':mediaUrl;
 return {id,title,body,image,mediaType,mediaUrl,url,locality,whatsapp,placement,from,to,priority,example:raw.example===true,enabled:true};
}
function describeFile(file,nonce){
 if(!file||!Number.isFinite(file.size)||file.size<=0||file.size>FILE_LIMIT)throw Error('Selecciona un archivo de hasta 20 MB.');
 const ext=String(file.name||'').toLowerCase().split('.').pop(),format=FILE_FORMATS[ext];
 if(!format||file.type&&file.type!=='application/octet-stream'&&file.type!==format[1])throw Error('Formato no admitido. Usa JPG, PNG, WebP, GIF, MP4 o WebM.');
 const token=String(nonce||crypto.randomUUID()).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60);
 if(!token)throw Error('No se pudo preparar el archivo.');
 const filename='ad-'+token+'.'+(ext==='jpeg'?'jpg':ext);
 return {filename,type:format[0],mime:format[1],url:ASSET_BASE+filename};
}
function mediaFieldsMarkup(){
 return '<label>Formato del anuncio<select name="mediaType"><option value="image">Imagen</option><option value="gif">GIF animado</option><option value="video">Video MP4 / WebM</option></select></label>'+
 '<label>Enlace HTTPS del archivo propio (opcional)<input name="mediaUrl" type="url" maxlength="1000" placeholder="https://..."></label>'+
 '<label>Elegir archivo de tu dispositivo (hasta 20 MB)<input type="file" data-ad-file accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm"></label>'+
 '<div class="ljr-ad-file-tools" data-ad-file-tools hidden><p data-ad-file-status role="status" aria-live="polite"></p><p data-ad-file-help>Guarda el archivo y súbelo a GitHub para comprobarlo después.</p>'+
 '<button type="button" data-ad-file-server hidden>Subir al servidor de la Liga</button> <button type="button" data-ad-file-download>Guardar archivo preparado</button> <a data-ad-file-upload target="_blank" rel="noopener noreferrer">Subir archivo a GitHub</a> <button type="button" data-ad-file-verify>Comprobar archivo publicado</button> <button type="button" data-ad-file-clear>Quitar archivo seleccionado</button></div>';
}
function bindMediaFields(form,onChange=()=>{},options={}){
 const picker=$('[data-ad-file]',form),tools=$('[data-ad-file-tools]',form),status=$('[data-ad-file-status]',form),verify=$('[data-ad-file-verify]',form);
 const url=form.elements.mediaUrl,type=form.elements.mediaType,download=$('[data-ad-file-download]',form);
 const server=$('[data-ad-file-server]',form);
 let pending=null,objectUrl='',verified=false;
 const clear=(clearUrl=false)=>{
  if(objectUrl)URL.revokeObjectURL(objectUrl);
  if(clearUrl&&pending&&url.value===pending.url)url.value='';
  objectUrl='';pending=null;verified=false;picker.value='';tools.hidden=true;status.textContent='';download.disabled=true;verify.disabled=true;
 };
 $('[data-ad-file-upload]',form).href=ASSET_UPLOAD;
 if(server){
  server.hidden=!options.serverUpload||!media()?.admin||typeof cms()?.upload!=='function';
  if(!server.hidden)$('[data-ad-file-help]',form).textContent='Sube el archivo al servidor de la Liga o usa GitHub como alternativa.';
  server.onclick=async()=>{
   if(!pending||!media()?.admin||typeof cms()?.upload!=='function')return;
   const current=pending;server.disabled=true;verify.disabled=true;status.textContent='Subiendo al servidor de la Liga…';
   try{
    const address=current.remoteUrl||safeUrl(await cms().upload(current.file,form.elements.title?.value||'Publicidad Liga'));
    if(!address)throw Error('El servidor no devolvió un enlace HTTPS válido');
    current.remoteUrl=address;
    if(pending!==current)return;
    current.url=address;url.value=address;verified=false;
    const r=await fetch(address,{method:'HEAD',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
    if(!r.ok||(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!==current.mime)throw Error('No se pudo comprobar el archivo publicado');
    if(pending!==current)return;
    verified=true;status.textContent='Archivo subido y comprobado. Guarda el anuncio para aplicar el cambio.';onChange();
   }catch(e){if(pending===current)status.textContent='No se pudo completar la subida: '+e.message+'. Puedes reintentar o usar GitHub.'}
   finally{server.disabled=false;if(pending===current)verify.disabled=false}
  };
 }
 picker.onchange=()=>{
  const file=picker.files?.[0];clear(true);
  if(!file){onChange();return}
  try{
   const details=describeFile(file);pending={...details,file};
   objectUrl=URL.createObjectURL(file);type.value=details.type;url.value=details.url;tools.hidden=false;
   status.textContent='Archivo preparado: '+details.filename+'. Vista previa local; todavía no está publicado.';
   verify.disabled=false;download.disabled=false;
  }catch(e){tools.hidden=false;status.textContent=e.message;verify.disabled=true}
  onChange();
 };
 download.onclick=()=>{
  if(!pending)return;
  const a=element('a');a.href=objectUrl;a.download=pending.filename;document.body.append(a);a.click();a.remove();
 };
 verify.onclick=async()=>{
  if(!pending)return;
  const current=pending;verify.disabled=true;status.textContent='Comprobando archivo en GitHub Pages…';
  try{
   const r=await fetch(current.url,{method:'HEAD',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error('Aún no está disponible');
   const mime=(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   if(mime!==current.mime)throw Error('El archivo publicado no coincide con el formato elegido');
   if(pending!==current)return;
   verified=true;status.textContent='Archivo publicado y listo para anexarlo al anuncio. Ahora guarda el anuncio.';
  }catch(e){if(pending===current)status.textContent=e.message+'. Revisa el nombre del archivo y espera a que termine GitHub Pages.'}
  finally{if(pending===current)verify.disabled=false}
 };
 $('[data-ad-file-clear]',form).onclick=()=>{clear(true);onChange()};
 url.addEventListener('input',()=>{if(pending&&url.value!==pending.url)clear()});
 form.addEventListener('reset',()=>clear());
 return {reset:clear,localUrl:value=>pending&&value===pending.url?objectUrl:'',ensureReady:()=>{
  if(pending&&url.value===pending.url&&(!verified||type.value!==pending.type))throw Error('Primero sube el archivo preparado a GitHub y comprueba que esté publicado, con el formato correcto.');
 }};
}
// Give known local media its intrinsic dimensions before the lazy URL is set.
function reserveBundledSize(node,address,preview){
 const size=!preview&&BUNDLED_AD_SIZES.get(address);
 if(!size)return;
 node.width=size[0];node.height=size[1];
 node.style.setProperty('aspect-ratio','auto '+size[0]+' / '+size[1],'important');
}
function createMediaNode(ad,localPreview=''){
 const preview=typeof localPreview==='string'&&localPreview;
 const address=ad.mediaUrl||ad.image,bundled=BUNDLED_AD_MEDIA.get(address);
 const src=preview||(bundled?new URL(bundled,document.baseURI).href:address);if(!src||(!preview&&isGreenUrl(src)))return null;
 if(ad.mediaType==='video'){
  const v=element('video','ljr-ad-video');v.controls=true;v.playsInline=true;v.preload=preview?'metadata':'none';v.muted=true;
  reserveBundledSize(v,address,preview);v.src=src;const poster=BUNDLED_AD_POSTERS.get(address);if(!preview&&poster)v.poster=new URL(poster,document.baseURI).href;
  v.setAttribute('aria-label','Video publicitario: '+ad.title);
  v.addEventListener('error',()=>{const msg=element('p','ljr-ad-media-error','Video no disponible.');v.replaceWith(msg)},{once:true});
  return v;
 }
 const im=element('img','ljr-ad-image');im.alt=ad.title;im.loading=preview?'eager':'lazy';im.decoding='async';im.referrerPolicy='no-referrer';reserveBundledSize(im,address,preview);im.src=src;
 im.addEventListener('error',()=>{const msg=element('p','ljr-ad-media-error','Imagen no disponible.');im.replaceWith(msg)},{once:true});
 return im;
}
function eligible(items,route,day=leagueDay(),slot='main'){
 return eligibleNormalized(items.map(normalize),route,day,slot);
}
function eligibleNormalized(items,route,day,slot){
 route=canonicalRoute(route);
 if(!ROUTES.includes(route)||slot==='secondary'&&route!=='home')return [];
 const seen=new Set(),target=slot==='secondary'?'home-end':route;
 const candidates=items.filter(x=>x&&(x.placement===target||(slot==='main'&&x.placement==='all'))&&(!x.from||x.from<=day)&&(!x.to||x.to>=day))
 .sort((a,b)=>Number(a.example)-Number(b.example)||b.priority-a.priority||a.id.localeCompare(b.id)).filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true});
 const real=candidates.filter(x=>!x.example);return (real.length?real:candidates).slice(0,LIMIT);
}
const isAdRecord=x=>typeof x?.id==='string'&&x.id.startsWith(PREFIX)&&x.kind==='news';
function sharedRecords(items){
 return (Array.isArray(items)?items:[]).filter(x=>isAdRecord(x)&&!catalogId(x)&&x.published===true).map(x=>({...x.payload,id:x.id,enabled:x.payload?.enabled===true}));
}
function catalogOverrides(items){
 const map=new Map();
 for(const x of Array.isArray(items)?items:[]){const id=catalogId(x);if(id&&isAdRecord(x))map.set(id,x)}
 return map;
}
function cachedCatalogOverrides(){
 try{
  const rows=JSON.parse(localStorage.getItem(CATALOG_CACHE)||'[]');
  return Array.isArray(rows)?rows.filter(x=>isAdRecord(x)&&catalogId(x)&&x.published===true).slice(0,100):[];
 }catch{return []}
}
function rememberCatalogOverrides(){
 if(cms()?.loaded!==true)return;
 const rows=[];
 for(const x of catalogOverrides((cms()?.advertisements||[]).filter(r=>r.published===true)).values()){
  const p=normalize({...x.payload,id:catalogId(x),enabled:true});
  // Invalid overrides still suppress the original rather than restoring it.
  rows.push({id:x.id,kind:'news',published:true,payload:p?{...p,enabled:x.payload?.enabled===true}:{enabled:false}});
  if(rows.length>=100)break;
 }
 try{localStorage.setItem(CATALOG_CACHE,JSON.stringify(rows))}catch{}
}
function mergeAdSources(records,entries){
 const overrides=catalogOverrides((Array.isArray(records)?records:[]).filter(x=>x.published===true));
 const listed=(Array.isArray(entries)?entries:[]).map(a=>{
  const override=overrides.get(a?.id);
  return override?{...override.payload,id:a.id,enabled:override.payload?.enabled===true}:a;
 });
 return [...sharedRecords(records),...listed];
}
function adminAdRows(records,entries){
 const ads=(Array.isArray(records)?records:[]).filter(isAdRecord),overrides=catalogOverrides(ads);
 const catalogRows=(Array.isArray(entries)?entries:[]).flatMap(a=>{
  const id=catalogRecordId(a?.id);if(!id)return [];
  const old=overrides.get(a.id);
  return [{...(old||{id,kind:'news',payload:a,published:true,revision:0}),catalogId:a.id}];
 });
 return [...ads.filter(x=>!catalogId(x)),...catalogRows];
}
let catalog=[],scheduled=false,catalogRequest=null,catalogAvailable=false;
const route=()=>{const [name,query='']=String(location.hash||'').replace(/^#\/?/,'').split('?');return name==='pc-standings'&&new URLSearchParams(query).get('simulator')==='1'?'pc-simulator':canonicalRoute(name||'home')};
function element(tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;
}
function card(ad,localPreview=''){
 const art=element('article','ljr-ad-card');if(ad.example)art.classList.add('ljr-ad-example');
 const visual=createMediaNode(ad,localPreview);
 if(visual){art.classList.add('ljr-ad-has-media');art.append(visual)}
 const copy=element('div','ljr-ad-copy');
 copy.append(element('small','ljr-ad-label',ad.example?'Ejemplo de publicidad':'Publicidad local'),element('h3','ljr-ad-title',ad.title));
 if(ad.body)copy.append(element('p','ljr-ad-body',ad.body));
 if(ad.locality)copy.append(element('p','ljr-ad-locality',ad.locality));
 if(ad.url&&!ad.example&&!isGreenUrl(ad.url)){const a=element('a','ljr-ad-link','Más información');a.href=ad.url;a.target='_blank';a.rel='noopener noreferrer sponsored';a.referrerPolicy='no-referrer';copy.append(a)}
 if(ad.whatsapp&&!ad.example){const a=element('a','ljr-ad-link ljr-ad-whatsapp','Contactar por WhatsApp');a.href='https://wa.me/'+ad.whatsapp;a.target='_blank';a.rel='noopener noreferrer sponsored';a.referrerPolicy='no-referrer';copy.append(a)}
 art.append(copy);return art;
}
function showSlot(currentRoute,ads){return ROUTES.includes(canonicalRoute(currentRoute))||ads.length>0}
function emptySlot(slot='main'){
 const art=element('article','ljr-ad-empty');
 const icon=element('span','ljr-ad-empty-icon','');icon.setAttribute('aria-hidden','true');
 const copy=element('div','ljr-ad-empty-copy');
 copy.append(element('small','ljr-ad-label','Publicidad local'),element('h2','ljr-ad-empty-title',slot==='secondary'?'Otro espacio para tu negocio':'Tu negocio aquí'),element('p','ljr-ad-empty-text','Espacio disponible para comercios y patrocinadores de Juventino Rosas.'));
 art.append(icon,copy);return art;
}
function desktopPublicArea(){
 return document.documentElement.classList.contains('ljpc-unified-pc')&&document.body.classList.contains('lj-desktop');
}
function ensurePcZone(){
 let zone=document.getElementById('ljr-pc-public-extras');
 if(!zone){
  zone=element('section','ljr-pc-public-extras');zone.id='ljr-pc-public-extras';
  zone.setAttribute('aria-label','Publicidad de comercios y patrocinadores locales');
  zone.append(element('h2','ljr-ad-zone-heading','Publicidad local'));
  const footer=document.getElementById('ljpc-unified-pc-footer');
  if(footer?.parentElement===document.body)footer.before(zone);else document.body.append(zone);
 }
 return zone;
}
function positionSlot(screen,section,currentRoute,slot='main'){
 if(desktopPublicArea()){
  const zone=ensurePcZone();
  section.dataset.adPlacement=slot==='secondary'?'pc-home-secondary':'pc-public-content';
  if(section.parentElement!==zone)zone.append(section);
  return;
 }
 if(slot==='secondary'){section.dataset.adPlacement='home-end';if(section.parentElement!==screen)screen.append(section);return}
 const hero=currentRoute==='home'&&screen.querySelector(':scope > .section.hero, :scope > .hero');
 const matches=currentRoute==='home'&&screen.querySelector(':scope > .v114-upcoming-slot');
 if(matches||hero){
  const anchor=matches||hero;section.dataset.adPlacement=matches?'home-after-matches':'home-after-hero';
  if(section.parentElement!==screen||!(anchor.compareDocumentPosition(section)&Node.DOCUMENT_POSITION_FOLLOWING))anchor.after(section);
 }else{
  const previous=section.dataset.adPlacement;section.dataset.adPlacement='end';
  if(section.parentElement!==screen||previous!=='end')screen.append(section);
 }
}
// Resolve the visible ID against a fresh authenticated list before editing.
// Never use the public card as the write payload or assume revision zero.
function editVisibleAd(button,id){
 button.onclick=async event=>{
  event.stopPropagation();
  const admin=media()?.admin;
  if(!admin||button.disabled)return;
  button.disabled=true;
  button.textContent='Abriendo…';
  try{
   const result=await media().api('content?admin=1');
   if(!button.isConnected||!media()?.admin||media().admin.id!==admin.id)return;
   if(!Array.isArray(result?.items))throw Error();
   const row=adminAdRows(result.items,catalog).find(x=>(x.catalogId||x.id)===id);
   if(!row)throw Error();
   editor(row);
  }catch{
   if(button.isConnected&&media()?.admin&&media().admin.id===admin.id){
    button.textContent='Reintentar edición';
    button.disabled=false;
    return;
   }
  }
  button.disabled=false;
  button.textContent='Editar anuncio';
 };
}
function render(){
 const screen=$('#screen');if(!screen)return;
 const boot=document.documentElement.classList.contains('ljr-preboot')||!screen.firstElementChild;
 const currentRoute=route();
 const slots=boot?[]:currentRoute==='home'?['main','secondary']:showSlot(currentRoute,[])?['main']:[];
 // Offline, use only the last public overrides seen on this device.
 const records=cms()?.loaded===false?cachedCatalogOverrides():cms()?.advertisements;
 const items=slots.length?mergeAdSources(records,catalog).map(normalize).filter(Boolean):[];
 const today=slots.length?leagueDay():'';
 for(const name of ['main','secondary']){
  const id=name==='secondary'?'ljr-public-advertisements-secondary':'ljr-public-advertisements';
  let section=document.getElementById(id);
  if(!slots.includes(name)){section?.remove();continue}
  const ads=eligibleNormalized(items,currentRoute,today,name),sig=JSON.stringify(ads);
  if(!section){section=element('section','ljr-advertisements');section.id=id;section.dataset.ljrAdvertisements='';section.setAttribute('aria-label',name==='secondary'?'Publicidad local adicional':'Publicidad local de patrocinadores')}
  if(section.dataset.signature!==sig){section.dataset.signature=sig;section.classList.toggle('ljr-ad-reserved',!ads.length);section.replaceChildren(...(ads.length?ads.map(ad=>card(ad)):[emptySlot(name)]))}
  const admin=media()?.admin;
  for(const [index,copy] of section.querySelectorAll('.ljr-ad-card .ljr-ad-copy').entries()){
   const existing=$('[data-ad-quick-edit]',copy);
   if(!admin){existing?.remove();continue}
   const ad=ads[index];
   if(existing||!ad)continue;
   const edit=element('button','ljr-ad-link','Editar anuncio');
   edit.type='button';
   edit.dataset.adQuickEdit='';
   edit.setAttribute('aria-label','Editar anuncio de '+ad.title);
   editVisibleAd(edit,ad.id);
   copy.append(edit);
  }
  positionSlot(screen,section,currentRoute,name);
 }
 if(!slots.length||!desktopPublicArea())document.getElementById('ljr-pc-public-extras')?.remove();
}
function catalogUrl(){
 const native=window.Capacitor?.isNativePlatform?.()||['capacitor:','file:'].includes(location.protocol);
 return native?PUBLIC_CATALOG:new URL(CATALOG,document.baseURI).href;
}
function refreshCatalog(){
 if(catalogRequest)return catalogRequest;
 catalogRequest=(async()=>{try{
  const r=await fetch(catalogUrl(),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Catálogo no disponible');
  const x=await r.json();
  if(x.version!==1||!Array.isArray(x.items)||x.items.length>100)throw Error('Catálogo inválido');
  catalog=x.items;catalogAvailable=true;queue();return true;
 }catch{catalogAvailable=false;queue();return false}finally{catalogRequest=null}})();
 return catalogRequest;
}
function queue(){
 if(scheduled)return;scheduled=true;
 requestAnimationFrame(()=>{scheduled=false;render();mountAdmin()});
}
function formPayload(form,validateFile){
 const f=new FormData(form);const p={title:clean(f.get('title'),100),body:clean(f.get('body'),240),mediaType:f.get('mediaType'),mediaUrl:clean(f.get('mediaUrl'),1000),url:clean(f.get('url'),1000),locality:clean(f.get('locality'),120),whatsapp:clean(f.get('whatsapp'),30),placement:f.get('placement'),example:f.get('example')==='on',from:clean(f.get('from'),10),to:clean(f.get('to'),10),priority:Number(f.get('priority'))||0,enabled:f.get('enabled')==='on'};
 const n=normalize({...p,id:'preview',enabled:true});
 if(!n)throw Error('Completa título y texto o archivo HTTPS; revisa el formato, las fechas, los enlaces y el WhatsApp comercial.');
 if(validateFile)validateFile();
 const {id,...payload}=n;
 return {...payload,enabled:p.enabled};
}
async function putAd(id,payload,revision,published){
 const api=media().api;
 await api('content/'+encodeURIComponent(id),{method:'PUT',body:{kind:'news',payload,revision,published}});
 // The write may have succeeded even if the read-back fails. Never retry it
 // automatically: the next save must use the server's current revision.
 try{
  const fields={title:'título',body:'texto',mediaType:'formato',mediaUrl:'archivo',placement:'ubicación',enabled:'activación',example:'ejemplo',url:'enlace',locality:'localidad',whatsapp:'WhatsApp',from:'inicio',to:'fin',priority:'prioridad'};
  for(const delay of [0,500,1500]){
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   const result=await api('content?admin=1');
   const saved=Array.isArray(result?.items)&&result.items.find(x=>x.id===id);
   const p=saved?.payload;
   const differences=[];
   if(!p)differences.push('registro');
   else{
    if(saved.published!==published&&saved.published!==Number(published))differences.push('publicación');
    for(const [key,label] of Object.entries(fields)){
     if(!Object.hasOwn(payload,key))continue;
     if((p[key]??'')!==payload[key])differences.push(label);
    }
   }
   if(!differences.length)return saved;
   if(delay===1500)throw Error('No coincide: '+differences.join(', '));
  }
 }catch(e){throw Object.assign(Error('El servidor recibió el cambio, pero no se pudo verificar: '+e.message),{submitted:true})}
}
function editor(record,onSaved){
 if(!media()?.admin)return;
 const m=media().modal(record?'Editar anuncio':'Nuevo anuncio',
 '<form class="cms-form ljr-ad-form"><label>Título o negocio<input name="title" required maxlength="100"></label>'+
 '<label>Texto del anuncio<textarea name="body" maxlength="240" rows="3"></textarea></label>'+
 mediaFieldsMarkup()+contactFieldsMarkup()+
 '<label>Enlace HTTPS del negocio (opcional)<input name="url" type="url" maxlength="1000"></label>'+
 placementFieldsMarkup()+
 '<label>Desde (opcional)<input name="from" type="date"></label><label>Hasta (opcional)<input name="to" type="date"></label>'+
 '<label>Prioridad (0–99)<input name="priority" type="number" min="0" max="99" value="0"></label>'+
 '<label class="liga-remember"><input name="enabled" type="checkbox"> Publicar anuncio</label>'+
 '<button type="submit">Guardar anuncio</button><button type="button" data-ad-preview>Vista previa</button></form><div data-ad-preview-box></div>');
 const form=$('form',m),status=$('[data-status]',m),p=record?.payload||{};
 const existing=normalize({...p,id:record?.id||'preview',enabled:true})||p;
 for(const k of ['title','body','mediaType','mediaUrl','url','locality','whatsapp','placement','from','to','priority'])if(existing[k]!=null)form.elements[k].value=existing[k];
 if(!form.elements.mediaUrl.value&&p.image)form.elements.mediaUrl.value=p.image;
 form.elements.enabled.checked=Boolean(record?.published&&p.enabled);form.elements.example.checked=p.example===true;
 const preview=()=>{try{const ad=normalize({...formPayload(form),id:'preview',enabled:true});$('[data-ad-preview-box]',m).replaceChildren(card(ad,files.localUrl(ad.mediaUrl)));status.textContent='Vista previa; todavía no se ha publicado.'}catch(e){$('[data-ad-preview-box]',m).replaceChildren();status.textContent=e.message}};
 const files=bindMediaFields(form,preview,{serverUpload:true});
 $('[data-ad-preview]',m).onclick=preview;
 if(record)preview();
 for(const field of ['title','body','locality','example']){
  form.elements[field].addEventListener('input',()=>{
   if(!$('[type=submit]',form).disabled)preview();
  });
 }
 m.addEventListener('media-close',()=>files.reset(),{once:true});
 form.onsubmit=async ev=>{
  ev.preventDefault();const b=$('[type=submit]',form);if(!media()?.admin){status.textContent='Inicia sesión de administración.';return}
  b.disabled=true;status.textContent='Guardando…';
  try{
   const payload=formPayload(form,files.ensureReady),id=record?.id||PREFIX+crypto.randomUUID();
   // A catalog override must stay public as a tombstone when paused.
   await putAd(id,payload,record?.revision||0,record?.catalogId?true:payload.enabled);
   await cms()?.refresh?.();queue();status.textContent='Guardado en el servidor. '+(payload.enabled?'Se mostrará según la vigencia elegida.':'Anuncio desactivado.');
   b.textContent='Guardado';onSaved?.();
  }catch(e){
   if(e.submitted){status.textContent=e.message+'. Recarga la lista antes de volver a guardar.';onSaved?.();await cms()?.refresh?.();queue()}
   else{status.textContent='No se guardó: '+e.message+'. Puedes usar el catálogo de GitHub sin contratar otro servicio.';b.disabled=false}
  }
 };
}
function manager(){
 if(!media()?.admin)return media()?.login?.(manager);
 const m=media().modal('Anuncios y publicidad','<div class="ljr-ad-admin">'+
 '<p>Coloca tus propias imágenes, GIF animados y videos en la app y en la web. No se contrata ninguna red de anuncios. Los anuncios aparecen solo durante su vigencia.</p>'+
 '<button type="button" data-ad-new>Crear anuncio</button> <button type="button" data-ad-reload>Recargar anuncios</button><div data-ad-list aria-live="polite"></div>'+
 '<p>Alternativa gratuita: <a data-ad-free-editor target="_blank" rel="noopener noreferrer">Editor de publicidad sin código</a>. Prepara y copia tu catálogo; solo la cuenta autorizada en GitHub puede publicarlo.</p><p><a data-ad-github target="_blank" rel="noopener noreferrer">Abrir archivo en GitHub</a></p></div>');
 $('[data-ad-github]',m).href=EDIT_CATALOG;
 $('[data-ad-free-editor]',m).href=FREE_EDITOR;
 const list=$('[data-ad-list]',m),status=$('[data-status]',m);
 $('[data-ad-new]',m).onclick=()=>editor(null,load);
 $('[data-ad-reload]',m).onclick=load;
 async function load(){
  list.textContent='Consultando anuncios…';
  try{
   const result=await media().api('content?admin=1');if(!m.isConnected||!media()?.admin)return;
   if(!Array.isArray(result?.items))throw Error('Respuesta inválida');
   await refreshCatalog();if(!m.isConnected||!media()?.admin)return;
   const records=adminAdRows(result.items,catalogAvailable?catalog:[]);list.replaceChildren();
   if(!catalogAvailable)list.append(element('p','','No se pudo cargar el catálogo de ejemplos. Reintenta antes de editarlos.'));
   if(!records.length&&catalogAvailable)list.append(element('p','','Aún no hay anuncios registrados.'));
   for(const x of records){
    const row=element('div','ljr-ad-admin-row'),edit=element('button','','Editar'),del=element('button','','Retirar');
    edit.type=del.type='button';row.append(element('strong','',clean(x.payload?.title,100)||'Anuncio'),element('small','',(x.catalogId?'Catálogo · ':'')+(x.published&&x.payload?.enabled?'Publicado (sujeto a vigencia)':'Desactivado')),edit,del);
    edit.onclick=()=>editor(x,load);
    del.onclick=async()=>{if(!media()?.admin||!confirm('¿Retirar este anuncio para todos?'))return;del.disabled=true;
     try{
      if(x.catalogId){
       const payload={...x.payload,enabled:false};delete payload.id;
       await putAd(x.id,payload,x.revision||0,true);
      }else await media().api('content/'+encodeURIComponent(x.id),{method:'DELETE',body:{revision:x.revision}});
      await cms()?.refresh?.();queue();await load()
     }
     catch(e){status.textContent=e.submitted?e.message:'No se pudo retirar: '+e.message;del.disabled=false;if(e.submitted){await cms()?.refresh?.();queue();await load()}}
    };
    list.append(row);
   }
  }catch(e){if(m.isConnected)list.textContent='No se pudo consultar el CMS: '+e.message+'. Usa GitHub como alternativa.'}
 }
 load();
}
function mountAdmin(){
 if(!media()?.admin){
  document.querySelectorAll('[data-ljr-ad-admin],[data-ljr-ad-sponsor]').forEach(n=>n.remove());
  return;
 }
 for(const panel of document.querySelectorAll('.sp-page[data-sp-page="advertising"]')){
  if($('[data-ljr-ad-sponsor]',panel))continue;
  const b=element('button','sp-btn sp-primary','Gestionar anuncios públicos');b.type='button';b.dataset.ljrAdSponsor='';b.onclick=manager;panel.append(b);
 }

 for(const grid of document.querySelectorAll('.liga-media-modal > section.ljr-admin-manage .ljr-editor-hub-grid')){
  if($('[data-ljr-ad-admin]',grid))continue;
  const b=element('button');b.type='button';b.dataset.ljrAdAdmin='';const t=element('span','','Anuncios y publicidad');t.append(element('small','','Publicar para PC, móvil y APK'));b.append(element('b','','▣'),t);b.onclick=manager;grid.append(b);
 }
}
function start(){
 if(!$('#screen'))return; // En el editor independiente solo se usan validadores.
 const obs=new MutationObserver(queue);obs.observe(document.body,{subtree:true,childList:true});
 const modeObs=new MutationObserver(queue);modeObs.observe(document.body,{attributes:true,attributeFilter:['class','data-app-route']});
 modeObs.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const bootObs=new MutationObserver(()=>{if(!document.documentElement.classList.contains('ljr-preboot')){bootObs.disconnect();queue()}});
 if(document.documentElement.classList.contains('ljr-preboot'))bootObs.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 window.addEventListener('liga:content',rememberCatalogOverrides);
 for(const event of ['hashchange','liga:content','liga:admin'])window.addEventListener(event,queue);
 window.addEventListener('online',()=>{refreshCatalog();cms()?.refresh?.()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshCatalog();cms()?.refresh?.();queue()}});
 setInterval(()=>{if(!document.hidden){refreshCatalog();queue()}},5*60*1000);
 rememberCatalogOverrides();refreshCatalog();queue();
}
window.LJR_ADVERTISEMENTS={open:manager,refresh:refreshCatalog,normalize,eligible,sharedRecords,catalogRecordId,catalogId,mergeAdSources,adminAdRows,leagueDay,catalogUrl,describeFile,mediaFieldsMarkup,bindMediaFields,createMediaNode,card,showSlot,emptySlot,positionSlot,contactFieldsMarkup,placementFieldsMarkup,canonicalRoute,businessWhatsApp,ROUTE_NAMES,MEDIA_NAMES};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
