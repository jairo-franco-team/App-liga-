/* V26 desktop-only supplemental surfaces; no authentication or sports data mutation. */
(()=>{
'use strict';
if(window.__LJR_PC_SURFACES_V26__)return;window.__LJR_PC_SURFACES_V26__=true;
const CAT={'3':'Primera Fuerza','5':'Intermedia','4':'Segunda Fuerza','2':'Veteranos 35+','1':'Veteranos 50+'},K='ljpc-selected-category';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const route=()=>String(location.hash||'').replace(/^#\/?/,'').split('?')[0]||'home';
const params=()=>new URLSearchParams(String(location.hash||'').split('?')[1]||'');
const pc=()=>{const m=new URLSearchParams(location.search).get('mode');return !['mobile','apk'].includes(m)&&(m==='desktop'||innerWidth>=1024)};
const cat=()=>{try{const id=sessionStorage.getItem(K);return CAT[id]?id:'3'}catch(_){return '3'}};
let localData=null,loading=false;const source=()=>window.LJR_OFFICIAL_DATA||window.LJR_OFFICIAL_API?.getData?.()||localData;function load(){if(source()||loading)return;loading=true;fetch('./data/official-live.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d?.categories){localData=d;schedule()}}).catch(()=>{}).finally(()=>{loading=false})}
const account=()=>{try{return window.LJR_V569_AUTH?.currentAccount?.()||null}catch(_){return null}};
const go=r=>{location.hash='#/'+r};
const btn=(r,label)=>'<button type="button" data-v26-go="'+esc(r)+'">'+esc(label)+'</button>';
const picker=()=>'<label class="ljpc-v26-cat">Categoría <select data-v26-cat aria-label="Categoría">'+Object.entries(CAT).map(([id,label])=>'<option value="'+id+'"'+(id===cat()?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
let pending=false,gameTab='summary';
function menu(){
 const header=document.getElementById('ljpc-unified-pc-header');if(!header||header.querySelector('[data-v26-open-menu]'))return;
 const button=document.createElement('button');button.type='button';button.dataset.v26OpenMenu='';button.className='v26-menu-toggle';button.textContent='Liga Juventino Rosas ▾';button.setAttribute('aria-expanded','false');
 const row=document.createElement('div');row.className='v26-global-bar';row.append(button);const login=header.querySelector('.ljpc-u-login');if(login)row.append(login);header.prepend(row);
}
const menuBadges={'1':'assets/categories/veteranos-50.webp','2':'assets/categories/veteranos-35-user.png','3':'assets/branding/primera-fuerza-hd.png','4':'assets/categories/segunda-fuerza.webp','5':'assets/categories/intermedia.webp'};
const menuIcons={
 gamingPortal:'<path d="M12 3 3 6v6c0 4 4 7 9 9 5-2 9-5 9-9V6z"/>',
 video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
 'pc-fixtures':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h2m3 0h2m3 0h2"/>',
 'club-store':'<rect x="4" y="8" width="16" height="13" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
 'pc-data':'<path d="M5 20v-7m7 7V4m7 16v-11"/>',
 'profile?gaming=1':'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 teams:'<path d="m12 3 9 4v5c0 4-4 7-9 9-5-2-9-5-9-9V7z"/>',
 'pc-scorers':'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-2 5h-4l-2-5z"/>',
 'safe-performance':'<path d="m3 17 5-5 4 4 9-10m-6 0h6v6"/>',
 'pc-tools':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};
const menuIcon=r=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(menuIcons[r]||menuIcons['pc-tools'])+'</svg>';
const menuTile=(r,label)=>'<button type="button" data-v26-go="'+esc(r)+'">'+menuIcon(r)+'<span>'+esc(label)+'</span></button>';
function openMenu(){
 let dialog=document.getElementById('v26-global-menu');
 if(!dialog){
  dialog=document.createElement('dialog');dialog.id='v26-global-menu';dialog.setAttribute('aria-label','Menú general de la Liga');
  dialog.innerHTML='<div class="v26-menu-top"><b>Liga Juventino Rosas <span aria-hidden="true">▴</span></b><div class="v26-menu-actions"><button type="button" data-v26-menu-account></button><button type="button" data-v26-close aria-label="Cerrar menú">×</button></div></div>'+
   '<div class="v26-menu-grid"><section aria-label="Liga y accesos"><div class="v26-menu-intro"><h2>Liga Juventino Rosas</h2><div>'+[['home','Inicio'],['about','Sobre'],['news','Noticias'],['rulebook','Reglamento'],['venues','Sedes y campos'],['history','Historia']].map(x=>btn(...x)).join('')+'</div></div>'+
   '<div class="v26-menu-links v26-menu-utilities">'+[['gamingPortal','Gaming'],['video','Liga TV'],['pc-fixtures','Calendario de partidos'],['club-store','Tienda de clubes'],['pc-data','Rankings y estadísticas'],['profile?gaming=1','Perfil de juegos']].map(x=>menuTile(...x)).join('')+'</div></section>'+
   '<section aria-label="Competiciones y servicios"><h1>Competiciones de la Liga</h1><h2>Categorías</h2><div class="v26-menu-cats">'+['3','5','4','2','1'].map(id=>'<button type="button" data-v26-category-go="'+id+'"><img src="./'+menuBadges[id]+'" alt="" decoding="async"><span>'+esc(CAT[id])+'</span></button>').join('')+'</div><h2>Servicios</h2><div class="v26-menu-links v26-menu-services">'+[['teams','Equipos'],['pc-scorers','Goleadores'],['safe-performance','Performance Zone'],['pc-tools','Más']].map(x=>menuTile(...x)).join('')+'</div></section></div>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{document.querySelector('[data-v26-open-menu]')?.setAttribute('aria-expanded','false');document.querySelector('[data-v26-open-menu]')?.focus({preventScroll:true})});
 }
 const a=account(),profile=dialog.querySelector('[data-v26-menu-account]');
 profile.dataset.v26Go=a?'accountEdit':'accountLogin';
 profile.innerHTML='<span>'+esc(a?(a.name||a.alias||'Mi cuenta'):'Iniciar sesión')+'</span>'+menuIcon('profile?gaming=1');
 if(!dialog.open){dialog.showModal();dialog.scrollTop=0;document.querySelector('[data-v26-open-menu]')?.setAttribute('aria-expanded','true')}
}
function book(){return '<article class="v26-book"><h1>Libro de estadísticas de la Liga Juventino Rosas</h1><p class="v26-lead">Consulta el calendario, las cifras publicadas y los registros históricos de la competición municipal.</p>'+picker()+'<figure><img src="./deportiva-sur-partido.jpg" alt="Campo de la Liga"><figcaption>Archivo de la Liga Juventino Rosas</figcaption></figure><p>El libro reúne los apartados disponibles de la liga. Las cifras se consultan por categoría; no se presentan estadísticas que no hayan sido publicadas.</p><figure><img src="./assets/home-players-user.png" alt="Fútbol municipal"></figure><h2>'+btn('pc-data','Cifras y datos')+'</h2><p>Clasificación, goles, partidos y registros oficiales de la categoría seleccionada.</p><h2>'+btn('pc-draws','Finales')+'</h2><p>Consulta el cuadro de competición y los encuentros registrados.</p><h2>'+btn('history','Récords y archivo histórico')+'</h2><p>Temporadas y palmarés conservados en el archivo de la liga.</p></article>'}
// The same authorized migration table used by PC player statistics.
let scorerPhotoMap=Object.create(null),scorerPhotoMapRequested=false;
function loadScorerPhotoMap(){
 if(scorerPhotoMapRequested)return;scorerPhotoMapRequested=true;
 fetch('./data/pc-player-photos.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
  if(d?.version!==1||!d.replacements||typeof d.replacements!=='object'||Array.isArray(d.replacements))return;
  scorerPhotoMap=d.replacements;
  if(Object.keys(scorerPhotoMap).length)schedule();
 }).catch(()=>{});
}
function migratedScorerPhoto(original){
 if(!original||!Object.prototype.hasOwnProperty.call(scorerPhotoMap,original))return '';
 const v=scorerPhotoMap[original];
 return typeof v==='string'&&/^(?:https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/[^?#]+|\.\/media\/players\/[\w.-]+\.(?:webp|jpg|jpeg|png))$/i.test(v)?v:'';
}
function scorers(){
 const c=source()?.categories?.[cat()],rs=(c?.scorers?.[0]?.rows||[]).filter(r=>Array.isArray(r)&&r[1]&&r[2]&&r[3]!=null&&String(r[3]).trim()!==''&&Number.isFinite(Number(r[3]))&&!/goles en temporada/i.test(String(r[2]))).sort((a,b)=>Number(b[3])-Number(a[3]));
 const key=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const img=(r)=>{
  const matches=Object.entries(c?.player_profiles||{}).filter(([team])=>key(team)===key(r[2])).flatMap(([,list])=>Array.isArray(list)?list:[]).filter(p=>key(p.name)===key(r[1]));
  const raw=matches.length===1?String(matches[0]?.photo||'').trim():'';
  const url=migratedScorerPhoto(raw)||(/^https:\/\//i.test(raw)?raw:/^(?:\.\/)?assets\//.test(raw)?'https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/'+raw.replace(/^\.\//,''):'');
  return url?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(url)+'" alt="'+esc(r[1])+'" data-v26-portrait="'+esc(String(r[1]).slice(0,1))+'">':'<span class="v26-initial" title="Fotografía no disponible">'+esc(String(r[1]).slice(0,1))+'</span>';
 };
 const row=(r,i)=>'<div class="v26-scorer-row"><small>#'+(rs.findIndex(x=>Number(x[3])===Number(r[3]))+1)+'</small>'+img(r)+'<span><b>'+esc(r[1])+'</b><small>'+esc(r[2])+'</small></span><strong>'+esc(r[3])+'<small>Goles</small></strong></div>';
 return '<section class="v26-scorers"><header><h1>Máximo goleador</h1>'+picker()+'</header>'+(rs.length?'<div class="v26-scorer-hero"><img src="./deportiva-sur-partido.jpg" alt="Campo de la Liga">'+row(rs[0],0)+'</div><div class="v26-scorer-list">'+rs.slice(1).map(row).join('')+'</div>':'<p class="v26-empty">No hay tabla de goleo publicada para esta categoría.</p>')+'</section>';
}
function gaming(){
 const a=account();if(!a)return '<section class="v26-gaming"><h1>Mi perfil de juegos</h1><p>Inicia sesión para consultar tu perfil de Gaming.</p>'+btn('accountLogin','Iniciar sesión')+'</section>';
 return '<section class="v26-gaming"><header><h1>'+esc(a.alias||a.name||'Mi perfil de juegos')+'</h1>'+btn('accountEdit','Editar perfil')+'<nav>'+[['summary','Resumen'],['achievements','Logros'],['ranking','Clasificación general']].map(([id,label])=>'<button type="button" data-v26-game-tab="'+id+'" aria-pressed="'+(gameTab===id)+'">'+label+'</button>').join('')+'</nav></header><div class="v26-game-grid">'+(gameTab==='ranking'?'<article><h2>Clasificación general</h2><p>Clasificación global y XP no publicados.</p></article>':gameTab==='achievements'?'<article><h2>Logros</h2><p>No hay un registro central de logros disponible.</p>'+btn('fantasy','Fantasy Football')+btn('predictorSix','Pronostica Seis')+'</article>':'<article><h2>Logros</h2>'+btn('fantasy','Fantasy Football')+btn('predictorSix','Pronostica Seis')+'<p>Consulta tu progreso en cada juego.</p></article><article><h2>Clasificación general</h2><p>XP y posición global no disponibles.</p></article>')+'</div></section>';
}
function mount(){
 if(!pc()){document.getElementById('v26-surface')?.remove();document.getElementById('screen')?.classList.remove('v26-owned');document.getElementById('v26-global-menu')?.remove();return;}menu();const screen=document.getElementById('screen');if(!screen)return;
 const r=route(),kind=r==='pc-data'&&params().get('book')==='1'?'book':r==='pc-scorers'?'scorers':r==='profile'&&params().get('gaming')==='1'?'gaming':'';
 let root=screen.querySelector(':scope > #v26-surface');
 if(!kind){root?.remove();screen.classList.remove('v26-owned');}
 else{if(kind==='scorers'){load();loadScorerPhotoMap();}const markup=kind==='book'?book():kind==='scorers'?scorers():gaming();if(!root){root=document.createElement('section');root.id='v26-surface';screen.prepend(root)}if(root.dataset.markup!==markup){root.dataset.markup=markup;root.innerHTML=markup}screen.classList.add('v26-owned')}
 if(r==='safe-performance'){
 const perf=screen.querySelector('.v20-performance');if(perf&&!perf.querySelector('[data-v26-cat]')){const section=document.createElement('div');section.className='v26-performance-controls';section.innerHTML=picker()+'<div>'+btn('pc-fixtures','Partidos')+btn('pc-standings','Clasificación')+btn('pc-data','Datos')+btn('pc-scorers','Goleadores')+'</div>';perf.querySelector('.v20-performance-hero')?.after(section)}
 if(perf){const title=perf.querySelector('.v20-performance-brand h1');if(title&&title.textContent!=='Performance Zone · Liga Juventino Rosas')title.textContent='Performance Zone · Liga Juventino Rosas';const label=perf.querySelector('.v20-card-america strong');const text='Clasificación oficial · '+CAT[cat()];if(label&&label.textContent!==text)label.textContent=text;const select=perf.querySelector('[data-v26-cat]');if(select)select.value=cat();}
 }
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mount()})}
document.addEventListener('error',e=>{
 const img=e.target;
 if(!pc()||route()!=='pc-scorers'||!img?.matches?.('#v26-surface .v26-scorer-row img[data-v26-portrait]'))return;
 const fallback=document.createElement('span');
 fallback.className='v26-initial';
 fallback.title='Fotografía no disponible';
 fallback.textContent=img.dataset.v26Portrait||'J';
 img.replaceWith(fallback);
},true);
document.addEventListener('click',e=>{if(!pc())return;const native=route()==='safe-performance'&&e.target.closest?.('.v20-performance [data-safe-route]');if(native){const routes={competition:'pc-fixtures',leagueData:'pc-data',scorers:'pc-scorers',teams:'teams'};const r=routes[native.dataset.safeRoute];if(r){e.preventDefault();e.stopImmediatePropagation();go(native.classList.contains('v20-card-america')?'pc-standings':r);return}}const b=e.target.closest?.('[data-v26-open-menu],[data-v26-close],[data-v26-go],[data-v26-category-go],[data-v26-game-tab]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const dialog=document.getElementById('v26-global-menu');if(b.hasAttribute('data-v26-open-menu'))openMenu();else if(b.hasAttribute('data-v26-close'))dialog?.close();else if(b.dataset.v26GameTab){gameTab=b.dataset.v26GameTab;mount()}else if(b.dataset.v26CategoryGo){try{sessionStorage.setItem(K,b.dataset.v26CategoryGo)}catch(_){}dialog?.close();go('pc-standings')}else{dialog?.close();if(b.dataset.v26Go==='gamingPortal'){location.assign('./gaming/index.html?mode=desktop');return}go(b.dataset.v26Go)}},true);
document.addEventListener('change',e=>{if(!pc()||!e.target.matches?.('[data-v26-cat]')||!CAT[e.target.value])return;try{sessionStorage.setItem(K,e.target.value)}catch(_){}mount()});
for(const ev of ['hashchange','resize','ljr:official-data','ljr:profile-updated'])window.addEventListener(ev,schedule);
function start(){const screen=document.getElementById('screen');if(screen)new MutationObserver(schedule).observe(screen,{childList:true,subtree:false});new MutationObserver(schedule).observe(document.body,{childList:true});schedule();setTimeout(schedule,1000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
