/* Campeones publicados por Liga Juventino Rosas. Datos separados de su presentación. */
(function(){
'use strict';
if(window.LJR_CURRENT_CHAMPIONS)return;
const categories={'3':'Primera Fuerza','5':'Intermedia','4':'Segunda Fuerza','2':'Veteranos 35+','1':'Veteranos 50+'};
const order=['3','5','4','2','1'];
const routes=new Set(['home','competition','standings','positions','pc-fixtures','pc-standings','bracket','pc-bracket']);
const publicUrl='https://jairo-franco-team.github.io/App-liga-/data/current-champions.json';
const route=()=>String(location.hash||'').replace(/^#\/?/,'').split('?')[0]||'home';
const desktop=()=>document.documentElement.classList.contains('ljpc-unified-pc')&&document.body.classList.contains('lj-desktop');
const get=(area,key)=>{try{return window[area].getItem(key)||''}catch{return ''}};
const put=(area,key,value)=>{try{window[area].setItem(key,value)}catch{}};
const valid=id=>order.includes(String(id));
const localUrl=path=>new URL(path,document.baseURI).href;
const native=()=>window.Capacitor?.isNativePlatform?.()||['capacitor:','file:'].includes(location.protocol);
const blueAsset=path=>new URL(path,'https://jairo-franco-team.github.io/App-liga-/').href;
function imageFallback(img,path,failed){
 let retried=false;
 img.addEventListener('error',()=>{if(native()&&!retried){retried=true;img.src=blueAsset(path);return}failed()});
}
function categoryFor(r,isPC){
 if(r==='home'){const own=get('localStorage','ljr-champion-category');return valid(own)?own:'3'}
 const stored=isPC?get('sessionStorage','ljpc-selected-category'):
  get('localStorage','v12-fixture-cat')||get('localStorage','v62-category');
 return valid(stored)?stored:'3';
}
function normalise(raw){
 if(raw?.version!==1||!Array.isArray(raw.items))return null;
 const list=new Map();
 for(const x of raw.items){
  if(!valid(x?.categoryId)||typeof x.team!=='string'||!x.team.trim()||!x.tournament||!x.description)continue;
  try{
   const source=new URL(x.source),poster=new URL(x.poster);
   if(source.protocol!=='https:'||poster.protocol!=='https:'||source.host!=='www.juventinorosasliga.com'||poster.host!=='www.juventinorosasliga.com'||!/^assets\/season-2026\/[a-z0-9-]+\.webp$/i.test(x.logo)||!/^assets\/season-2026\/champions\/[a-z0-9-]+\.png$/i.test(x.posterLocal))continue;
   list.set(String(x.categoryId),{...x,source:source.href,poster:poster.href});
  }catch{}
 }
 return list;
}
let catalogue=new Map(),loaded=false,failed=false,refreshing=false,queued=false,lastRoute='',lastCategory='',choice='',observer;
const element=(tag,klass,txt)=>{const e=document.createElement(tag);if(klass)e.className=klass;if(txt!==undefined)e.textContent=txt;return e};
function buildContent(id){
 const box=element('article','ljr-champion-card');
 const item=catalogue.get(id);
 if(!loaded){box.append(element('p','ljr-champion-status',failed?'No se pudo consultar el catálogo de campeones.':'Cargando campeones publicados…'));return box}
 if(!item){
  box.append(element('h3','ljr-champion-name','Campeón pendiente de publicación'),element('p','ljr-champion-desc','La liga todavía no muestra un campeón oficial para esta categoría.'));
  return box;
 }
 // Original poster kept as a bundled image; source and original URL are provenance only.
 const visual=element('div','ljr-champion-poster-frame');
 const poster=element('img','ljr-champion-poster');poster.src=localUrl(item.posterLocal);poster.alt='Cartel de campeón: '+item.team+' · '+item.tournament;poster.loading='lazy';poster.decoding='async';
 imageFallback(poster,item.posterLocal,()=>visual.replaceChildren(element('span','ljr-champion-status','Cartel no disponible.')));
 visual.append(poster);
 const details=element('div','ljr-champion-info');const lockup=element('div','ljr-champion-lockup');
 const logo=element('img','ljr-champion-logo');logo.src=localUrl(item.logo);logo.alt='Escudo '+item.team;logo.loading='lazy';imageFallback(logo,item.logo,()=>logo.remove());
 const text=element('div','ljr-champion-text');text.append(element('p','ljr-champion-label','CAMPEÓN · '+categories[id]),element('h3','ljr-champion-name',item.team),element('p','ljr-champion-tournament',item.tournament));
 lockup.append(logo,text);
 details.append(lockup,element('p','ljr-champion-desc',item.description));
 box.append(visual,details);return box;
}
function updateRegion(region,id){
 const sig=id+'|'+loaded+'|'+failed+'|'+JSON.stringify(catalogue.get(id)||null);
 if(region.dataset.championSignature===sig)return;
 region.dataset.championSignature=sig;
 const header=element('div','ljr-champion-head');
 const title=element('h2','ljr-champion-heading','Campeones por torneo');title.id='ljr-champions-heading';
 const label=element('label','ljr-champion-select-label','Categoría');const select=element('select','ljr-champion-select');select.setAttribute('aria-label','Categoría del campeón');
 for(const c of order){const opt=element('option','',categories[c]);opt.value=c;select.append(opt)}
 select.value=id;label.append(select);header.append(title,label);
 select.addEventListener('change',()=>{choice=select.value;put('localStorage','ljr-champion-category',choice);updateRegion(region,choice);region.querySelector('select')?.focus()});
 region.replaceChildren(header,buildContent(id));
}
function render(){
 const r=route(),screen=document.getElementById('screen');
 let region=document.getElementById('ljr-current-champions');
 if(!screen||!routes.has(r)||document.documentElement.classList.contains('ljr-preboot')||!screen.firstElementChild){region?.remove();return}
 const pc=desktop(),selected=categoryFor(r,pc);
 if(r!==lastRoute||selected!==lastCategory){choice=valid(selected)?selected:'3';lastRoute=r;lastCategory=selected}
 if(!valid(choice))choice='3';
 if(!region){region=element('section','ljr-champions');region.id='ljr-current-champions';region.setAttribute('aria-labelledby','ljr-champions-heading')}
 updateRegion(region,choice);
 if(pc){
  const ads=document.getElementById('ljr-pc-public-extras'),footer=document.getElementById('ljpc-unified-pc-footer');
  const anchor=ads||footer;
  if(region.parentElement!==document.body){if(anchor?.parentElement===document.body)anchor.before(region);else document.body.append(region)}
 }else{
  const ad=screen.querySelector('#ljr-public-advertisements');
  const anchor=screen.querySelector(':scope > .v114-upcoming-slot, :scope > .section.hero, :scope > .hero');
  if(ad){if(region.parentElement!==screen||!(region.compareDocumentPosition(ad)&Node.DOCUMENT_POSITION_FOLLOWING))ad.before(region)}
  else if(region.parentElement!==screen){if(r==='home'&&anchor)anchor.after(region);else screen.append(region)}
 }
}
function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})}
async function refresh(){
 if(refreshing)return;refreshing=true;
 const native=window.Capacitor?.isNativePlatform?.()||['capacitor:','file:'].includes(location.protocol);
 const urls=native?[publicUrl,localUrl('data/current-champions.json')]:[localUrl('data/current-champions.json')];
 for(const url of urls){try{const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)});if(!res.ok)continue;const data=normalise(await res.json());if(data){catalogue=data;loaded=true;failed=false;break}}catch{}}
 // Distinguish absence of a published champion from network failure.
 if(!loaded)failed=true;
 refreshing=false;queue();
}
function start(){
 observer=new MutationObserver(queue);observer.observe(document.body,{childList:true,subtree:true});
 const modeObserver=new MutationObserver(queue);modeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 modeObserver.observe(document.body,{attributes:true,attributeFilter:['class','data-app-route']});
 for(const name of ['hashchange','storage','liga:content','liga:category','focus'])window.addEventListener(name,queue);
 document.addEventListener('change',queue);document.addEventListener('click',queue);
 refresh();queue();
}
window.LJR_CURRENT_CHAMPIONS={refresh,normalise,categories,categoryFor};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
