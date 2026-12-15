/* Desktop-only persistent header and footer. One navigation identity across the
   original home iframe, desktop-sections pages and native desktop screens.
   NEVER touches app mobile or APK. */
(function(){
'use strict';
if(window.__LJPC_SHARED_SHELL_OCT11__)return;
window.__LJPC_SHARED_SHELL_OCT11__=true;
const NAV=[
 ['Partidos','pc-fixtures'],['Clasificación','pc-standings'],
 ['Liga TV','video'],['Sorteos','pc-draws'],['Gaming','gamingPortal'],
 ['Datos','pc-data'],['Más','pc-tools']
];
// Keep the seven-link legacy Gaming contract; the league portal now has the six visible reference tabs.
const PC_NAV=[...NAV.filter(([label])=>!['Gaming','Datos','Más'].includes(label)),['Simulador','pc-simulator'],NAV.find(([label])=>label==='Más')];
const MENUS={
 Gaming:[
  ['Todos los juegos','gamingPortal'],
  ['Fantasy Football','fantasy'],
  ['Pronostica Seis','predictorSix'],
  ['Quiniela','quiniela'],
  ['Cuadro de Liguilla','bracketBuilder'],
  ['Quiz Arena','quizArena'],
  ['Más o menos','moreLess'],
  ['Gol del Día','moments'],
  ['Jugador de la semana','vote'],
  ['Mi perfil de juegos','accountLogin']
 ],
 Datos:[
  ['Estadísticas de equipo','pc-data','data-team'],
  ['Estadísticas de jugador','pc-data','data-player'],
  ['Jugadores y plantillas','players'],
  ['Máximo goleador','pc-scorers'],
  ['Comparar clubes','pc-team-compare'],
  ['Comparar jugadores','playerCompare'],
  ['Fase de clasificación','pc-standings'],
  ['Simulador de resultados','pc-simulator'],
  ['Estadísticas históricas','history','history-link'],
  ['Performance Zone','safe-performance'],
  ['Reglamento oficial','rulebook'],['Sedes y campos','venues'],['Clima en canchas','weatherFields'],
  ['Buscador general','search'],['Notificaciones','pc-notifications'],['Descargar App / QR','ligaQR'],['Explorar Más','pc-tools']
 ],
 Más:[['Equipos','teams'],['Noticias','news'],['Historia','historia','history-toggle'],
 ['Temporadas','temporadas','history-child'],['Estadísticas históricas','estadisticas','history-child'],
 ['Vídeos','videos','history-child'],['Equipos','historicos','history-child'],
 ['Más títulos','titulos','history-child'],['Sobre','about'],['Tienda (clubes)','club-store']]
};
const logo='./assets/branding/escudo-liga-azul-sin-fondo-v1007.png';
const mode=()=>new URLSearchParams(location.search).get('mode')||'';
const standaloneGaming=/\/gaming\/(?:index|about|services|portfolio|blog|contact)\.html$/i.test(location.pathname||'');
const desktop=()=>!['mobile','apk'].includes(mode())&&(mode()==='desktop'||innerWidth>=1024);
const route=()=>{if(standaloneGaming)return 'gamingPortal';const [r,q='']=String(location.hash||'').replace(/^#\/?/,'').split('?');return r==='pc-standings'&&new URLSearchParams(q).get('simulator')==='1'?'pc-simulator':r||'home';};
const go=r=>{const target=r==='pc-simulator'?'pc-standings?simulator=1':r;if(standaloneGaming){location.assign('../index.html?mode=desktop#/'+target);return;}location.hash='#/'+target;};
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const active=r=>{
 if(['pc-fixtures','competition','match','matchCenter','v4-matchcenter','matchday','pc-calendar','venues','weatherFields','v38Weather','motionHub','v38Weekly'].includes(r))return 'pc-fixtures';
 if(['pc-standings','standings','positions','tableExport','discipline'].includes(r))return 'pc-standings';
 if(['video','moments'].includes(r))return 'video';
 if(['pc-draws','draws','pc-bracket','bracket','bracketBuilder','tactics'].includes(r))return 'pc-draws';
 if(['gamingPortal','fantasy','fantasyTeam','fantasyLeagues','quiniela','predictor','predictorSix','gaming','quizArena','quiz','moreLess','moreLessHub','moreLessGallery','vote'].includes(r))return 'gamingPortal';
 if(['safe-data','pc-data','pc-scorers','scorers','stats','v38Stats','rankings','players','pc-team-compare','playerCompare','safe-performance'].includes(r))return 'pc-data';
 if(['teams','following','teamDetail','compareTeams','teamCompare','news','newsDetail','about','history','club-store','rulebook','pc-notifications','search','ligaQR','appInstall','pc-tools','more'].includes(r))return 'pc-tools';
 if(r==='home')return 'home';
 return 'pc-tools';
};
function logoUrl(name){
 const n=String(name||'').trim();if(!n)return '';
 try{
  let v=window.LJR_SEASON_LOGOS?.get?.(n)||window.LJR_OFFICIAL_API?.getLogo?.(n)||window.V66_OFFICIAL_DIRECTORY?.logoFor?.(n)||window.LJR_TEAM_LOGOS?.get?.(n);
  if(!v){
   const all=window.LJR_OFFICIAL_DATA?.team_logos||{};
   const key=Object.keys(all).find(k=>k.trim().toLowerCase()===n.toLowerCase());
   if(key)v=all[key];
  }
  v=typeof v==='string'?v:v?.local||v?.app||v?.source||v?.url||'';
  const u=String(v||'').trim();
  if(u.startsWith('assets/'))return './'+u;
  if(u.startsWith('public/'))return './'+u.substring(7);
  if(!u)return '';
  const resolved=new URL(u,document.baseURI);
  return resolved.protocol==='https:'||(resolved.origin===location.origin&&resolved.protocol==='http:')?u:'';
 }catch(_){return ''}
}
function upcoming(){
 const db=window.LJR_OFFICIAL_DATA||window.LJR_OFFICIAL_API?.getData?.();
 const matches=[];
 for(const [id,c] of Object.entries(db?.categories||{})){
  for(const g of c.fixtures||[])for(const r of g.rows||[]){
   if(!Array.isArray(r)||!r[2]||!r[6]||c.fixture_decisions?.[String(r[0])])continue;
   const m=String(r[8]||'').match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})$/);
   if(!m||m[4]==='00:00')continue;
   if(/^\d+$/.test(String(r[3]))&&/^\d+$/.test(String(r[5])))continue;
   const iso=m[3]+'-'+m[2]+'-'+m[1]+'T'+m[4]+':00';
   if(new Date(iso).getTime()<Date.now())continue;
   matches.push({key:iso,cat:id,round:r[1],home:r[2],away:r[6],time:m[4],day:m[1]+'/'+m[2]+'/'+m[3]});
  }
 }
 return matches.sort((a,b)=>a.key.localeCompare(b.key)).slice(0,8);
}
function crest(n){
 const original=logoUrl(n);
 const key=original.match(/\/assets\/season-2026\/([^/?#]+)(?:[?#]|$)/i)?.[1];
 const u=(key&&window.LJR_PC_CRESTS_V16?.[key])||original;
 if(u)return '<img class="ljpc-u-team-logo" src="'+escapeHtml(u)+'" data-ljpc-crest-original="'+escapeHtml(original)+'" alt="'+escapeHtml(n)+'" loading="lazy">';
 return '<span class="ljpc-u-team-fallback" aria-hidden="true">⚽</span>';
}
document.addEventListener('error',e=>{
 const img=e.target;
 if(!img?.matches?.('img[data-ljpc-crest-original]'))return;
 const original=img.dataset.ljpcCrestOriginal;
 if(!img.dataset.ljpcCrestRetried&&original&&img.src!==new URL(original,document.baseURI).href){
  img.dataset.ljpcCrestRetried='1';img.src=original;return;
 }
 const span=document.createElement('span');span.className='ljpc-u-team-fallback';span.title=img.alt;span.textContent=img.alt.slice(0,1)||'⚽';img.replaceWith(span);
},true);
function recentResults(){
 const db=window.LJR_OFFICIAL_DATA||window.LJR_OFFICIAL_API?.getData?.();
 const matches=[];
 for(const [id,c] of Object.entries(db?.categories||{})){
  for(const g of c.fixtures||[])for(const r of g.rows||[]){
   if(!Array.isArray(r)||!r[2]||!r[6]||c.fixture_decisions?.[String(r[0])])continue;
   const date=String(r[8]||'').match(/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}:\d{2}))?$/);
   if(!date||!/^\d+$/.test(String(r[3]))||!/^\d+$/.test(String(r[5])))continue;
   const key=date[3]+'-'+date[2]+'-'+date[1]+'T'+(date[4]||'00:00')+':00';
   if(new Date(key).getTime()>Date.now())continue;
   matches.push({key,cat:id,round:r[1],home:r[2],away:r[6],homeScore:r[3],awayScore:r[5],day:date[1]+'/'+date[2]+'/'+date[3]});
  }
 }
 return matches.sort((a,b)=>b.key.localeCompare(a.key)).slice(0,8);
}
function fixturesHTML(){
 const upcomingGames=upcoming();
 const matches=upcomingGames.length?upcomingGames:recentResults();
 return matches.length?matches.map(m=>
  '<button class="ljpc-u-match" type="button" data-ljpc-u-go="pc-fixtures" aria-label="'+escapeHtml(m.home+' contra '+m.away)+'">'+
  '<small>'+(upcomingGames.length?escapeHtml(m.day)+' · '+escapeHtml(m.time):'Final · '+escapeHtml(m.day))+'</small>'+
  '<span>'+crest(m.home)+'<b>'+escapeHtml(m.home)+'</b>'+(upcomingGames.length?'':'<em>'+escapeHtml(m.homeScore)+'</em>')+'</span>'+
  '<span>'+crest(m.away)+'<b>'+escapeHtml(m.away)+'</b>'+(upcomingGames.length?'':'<em>'+escapeHtml(m.awayScore)+'</em>')+'</span></button>'
 ).join(''):'<button class="ljpc-u-match ljpc-u-empty" type="button" data-ljpc-u-go="pc-fixtures">'+
 '<small>Calendario oficial</small><span>Consultar próximos partidos</span></button>';
}
const menuChevron='<svg class="ljpc-u-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
function navMarkup(){
 const items=PC_NAV.map(([label,r])=>{
  const group=MENUS[label];
  return group?'<details class="ljpc-u-group" data-ljpc-u-group="'+label+'"><summary data-ljpc-u-highlight="'+r+'">'+
   label+' <span aria-hidden="true">'+menuChevron+'</span></summary><div class="ljpc-u-dropdown" role="group" aria-label="'+label+'">'+
   (label==='Más'?['Gaming','Datos'].map(name=>'<button type="button" class="ljpc-u-extra-toggle" data-ljpc-u-extra-toggle="'+name+'" aria-expanded="false">'+name+' <span aria-hidden="true">'+menuChevron+'</span></button><div class="ljpc-u-extra-menu" data-ljpc-u-extra-menu="'+name+'" hidden>'+MENUS[name].map(([title,target,kind])=>kind==='history-link'?'<button type="button" data-ljpc-u-history-section="estadisticas">'+escapeHtml(title)+'</button>':'<button type="button" data-ljpc-u-go="'+target+'"'+(kind==='data-team'||kind==='data-player'?' data-ljpc-u-data-view="'+(kind==='data-team'?'team':'player')+'"':'')+'>'+escapeHtml(title)+'</button>').join('')+'</div>').join(''):'')+
   group.map(([name,to,kind])=>{
     if(kind==='history-child')return '';
     if(kind==='data-team'||kind==='data-player')
       return '<button type="button" data-ljpc-u-go="pc-data" data-ljpc-u-data-view="'+(kind==='data-team'?'team':'player')+'">'+escapeHtml(name)+'</button>';
     if(kind==='history-link')
       return '<button type="button" data-ljpc-u-history-section="estadisticas">'+escapeHtml(name)+'</button>';
     if(kind==='history-toggle')return '<button type="button" class="ljpc-u-history-main" data-ljpc-u-history-toggle aria-controls="ljpc-u-history-submenu" aria-expanded="false">'+escapeHtml(name)+' <span aria-hidden="true">'+menuChevron+'</span></button>'+
      '<div class="ljpc-u-history-submenu" id="ljpc-u-history-submenu" hidden>'+
      group.filter(([,r,k])=>k==='history-child').map(([text,section])=>
       '<button type="button" class="ljpc-u-history-child'+
        (['temporadas','estadisticas','videos','historicos','titulos'].includes(section)?' ljpc-u-history-inner':'')+
        '" data-ljpc-u-history-section="'+section+'">'+escapeHtml(text)+'</button>').join('')+'</div>';
     return '<button type="button" data-ljpc-u-go="'+to+'">'+escapeHtml(name)+'</button>';
   }).join('')+
   '</div></details>':'<button type="button" data-ljpc-u-go="'+r+'" data-ljpc-u-highlight="'+r+'">'+label+'</button>';
 }).join('');
 return '<div id="ljpc-unified-pc-header" role="banner" aria-label="Cabecera universal de escritorio">'+
 '<div class="ljpc-u-nav"><div class="ljpc-u-wrap">'+
 '<button class="ljpc-u-brand" type="button" data-ljpc-u-go="home" aria-label="Liga Juventino Rosas: ir al Inicio"><img alt="" src="'+logo+'"><span>LIGA<br>JUVENTINO ROSAS</span></button>'+
 '<nav class="ljpc-u-links" aria-label="Navegación PC">'+items+'</nav>'+
 '<button class="ljpc-u-login" type="button" data-ljpc-u-go="accountLogin">Iniciar sesión <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9" r="3.3" fill="currentColor"/><path d="M4.8 18.4a7.4 7.4 0 0 1 14.4 0A9.7 9.7 0 0 1 12 22a9.7 9.7 0 0 1-7.2-3.6Z" fill="currentColor"/></svg></button>'+
 '</div></div><div class="ljpc-u-scorebar"><div class="ljpc-u-wrap ljpc-u-score-wrap">'+
 '<button type="button" class="ljpc-u-fixture-arrow" data-ljpc-fixture-step="-1" aria-label="Partidos anteriores">‹</button>'+
 '<div id="ljpc-unified-pc-matches" class="ljpc-u-matchlist">'+fixturesHTML()+'</div>'+
 '<button type="button" class="ljpc-u-fixture-arrow" data-ljpc-fixture-step="1" aria-label="Partidos siguientes">›</button>'+
 '<button class="ljpc-u-all" type="button" data-ljpc-u-go="pc-fixtures"><span aria-hidden="true">▣</span> Ver todos los partidos</button>'+
 '</div></div></div>';
}
function footerMarkup(){
 const group=(title,items)=>'<section><h3>'+title+'</h3>'+items.map(([name,r])=>
  '<button data-ljpc-u-go="'+r+'" type="button">'+escapeHtml(name)+'</button>').join('')+'</section>';
 return '<div id="ljpc-unified-pc-footer" role="group">'+
 '<div class="ljpc-u-sponsor">INFORMACIÓN Y COLABORADORES DE LA LIGA<br><span>LIGA JUVENTINO ROSAS · EQUIPOS PARTICIPANTES · AFICIÓN</span></div>'+
 '<footer class="ljpc-u-footer"><div class="ljpc-u-wrap ljpc-u-footer-columns">'+
 '<section class="ljpc-u-footer-brand"><img src="'+logo+'" alt="Escudo Liga Juventino Rosas"><strong>LIGA JUVENTINO ROSAS</strong><p>Resultados, clasificación, equipos, noticias y juegos de la liga.</p></section>'+
 group('DESCUBRE',[['Partidos','pc-fixtures'],['Clasificación','pc-standings'],['Liga TV','video'],['Sorteos','pc-draws']])+
 group('COMPETICIÓN',[['Equipos','teams'],['Jugadores','players'],['Datos','pc-data'],['Fantasy','fantasy'],['Historia','history']])+
 group('INFORMACIÓN',[['Noticias','news'],['Reglamento','rulebook'],['Sedes y campos','venues'],['Clima en canchas','weatherFields']])+
 group('HERRAMIENTAS',[['Calendario','pc-calendar'],['Match Day','matchday'],['Buscador','search'],['Descargar App','ligaQR']])+
 '</div><div class="ljpc-u-wrap ljpc-u-footnote">© 2026 Liga Juventino Rosas · Sitio en español</div></footer></div>';
}
function tvFooterMarkup(variant='tv'){
 const link=(label,r)=>'<button type="button" data-ljpc-u-go="'+r+'">'+escapeHtml(label)+'</button>';
 return '<div id="ljpc-unified-pc-footer" data-ljpc-footer-variant="'+variant+'" role="group">'+
 (variant==='draws'?'<section class="ljpc-draw-support" aria-label="Patrocinadores y colaboradores"><span>Patrocinadores y colaboradores de la Liga</span><div><img src="'+logo+'" alt="Liga Juventino Rosas"><small>Patrocinadores oficiales por confirmar</small></div></section>':'<div class="ljpc-tv-support"><span>Comunidad y colaboradores de la Liga</span><div><img src="'+logo+'" alt="Liga Juventino Rosas"><button type="button" data-ljpc-u-go="teams">Equipos participantes</button><button type="button" data-ljpc-u-go="about">Conoce la Liga</button></div></div>')+
 '<footer class="ljpc-tv-footer"><div class="ljpc-tv-footer-grid">'+
 '<section class="ljpc-tv-footer-logo"><button type="button" data-ljpc-u-go="home" aria-label="Inicio"><img src="'+logo+'" alt="Liga Juventino Rosas"></button></section>'+
 '<section><h3>DESCUBRE</h3><div class="ljpc-tv-discover">'+
 '<div>'+[['Partidos','pc-fixtures'],['Clasificación','pc-standings'],['Liga TV','video'],['Sorteos','pc-draws'],['Simulador','pc-simulator'],['Gaming','gamingPortal']].map(([a,b])=>link(a,b)).join('')+'</div>'+
 '<div>'+[['Datos','pc-data'],['Equipos','teams'],['Noticias','news'],['Historia','history'],['Sobre','about'],['Tienda (clubes)','club-store']].map(([a,b])=>link(a,b)).join('')+'</div></div></section>'+
 '<section><h3>VISITE TAMBIÉN</h3><a href="https://www.juventinorosasliga.com/" target="_blank" rel="noopener noreferrer">Portal de la Liga</a>'+link('Reglamento','rulebook')+link('Sedes y campos','venues')+'</section>'+
 '<section class="ljpc-tv-footer-actions"><h3>IDIOMA</h3><span class="ljpc-tv-language" lang="es">Español</span><h3>SÍGANOS EN</h3><div class="ljpc-tv-social"><a href="https://www.facebook.com/share/19SsGuzsRi/" target="_blank" rel="noopener noreferrer" aria-label="Facebook de la Liga"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M14 21v-8h3l.5-3H14V8.3c0-.9.3-1.3 1.5-1.3H18V4.2C17.4 4.1 16.3 4 15 4c-3 0-5 1.8-5 5v1H7v3h3v8z"/></svg></a></div><h3>Descarga la app de la Liga</h3>'+link('Descargar / instalar app','ligaQR')+'</section>'+
 '</div><div class="ljpc-tv-legal"><nav aria-label="Información legal">'+link('Privacidad','privacy')+link('Reglamento','rulebook')+link('Ajustes de privacidad','privacy')+'</nav><p>© 2026 Liga Juventino Rosas. Todos los derechos reservados.</p><p>Portal de información, resultados y archivo de la Liga Juventino Rosas, Guanajuato.</p><button type="button" data-ljpc-tv-top aria-label="Volver arriba">⌃<small>Arriba</small></button></div></footer></div>';
}
let previousRoute=null;
function selectNav(){
 const root=document.getElementById('ljpc-unified-pc-header');if(!root)return;
 const r=route(),selected=/^account/.test(r)||r==='profile'?'':r==='pc-simulator'?'pc-simulator':['gamingPortal','pc-data'].includes(active(r))?'pc-tools':active(r);
 root.querySelectorAll('[data-ljpc-u-highlight]').forEach(b=>{
  if(b.tagName==='SUMMARY')b.setAttribute('aria-expanded',String(!!b.parentElement?.open));
  const on=b.dataset.ljpcUHighlight===selected;
  b.classList.toggle('active',on);
  if(b.tagName==='BUTTON'){if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 });
 if(previousRoute!==r){
  root.querySelectorAll('details[open]').forEach(closeNavGroup);
  root.querySelectorAll('.ljpc-u-history-submenu').forEach(x=>{x.hidden=true});
  root.querySelectorAll('[data-ljpc-u-history-toggle]').forEach(x=>x.setAttribute('aria-expanded','false'));
  previousRoute=r;
 }
}
function closeNavGroup(details){
 if(!details)return;
 const panel=details.querySelector('.ljpc-u-dropdown');
 try{if(panel?.matches?.(':popover-open'))panel.hidePopover()}catch(_){}
 panel?.classList.remove('ljpc-u-popup-fallback');
 details.open=false;
 details.querySelector('summary')?.setAttribute('aria-expanded','false');
 details.querySelector('.ljpc-u-history-submenu')?.setAttribute('hidden','');
 details.querySelector('[data-ljpc-u-history-toggle]')?.setAttribute('aria-expanded','false');
 (details.querySelectorAll?.('[data-ljpc-u-extra-menu]')||[]).forEach(x=>x.hidden=true);
 (details.querySelectorAll?.('[data-ljpc-u-extra-toggle]')||[]).forEach(x=>x.setAttribute('aria-expanded','false'));
}
function placeNavPanel(details){
 if(!desktop()||!details?.open)return;
 const nav=details.closest('.ljpc-u-links'),panel=details.querySelector('.ljpc-u-dropdown');
 const summary=details.querySelector('summary');
 if(!panel||!summary||!nav)return;
 const overflow=getComputedStyle(nav);
 const clipped=/(auto|scroll|hidden|clip)/.test(overflow.overflowX+' '+overflow.overflowY);
 if(!clipped&&details.dataset.ljpcUGroup!=='Más')return;
 const rect=summary.getBoundingClientRect();
 const more=details.dataset.ljpcUGroup==='Más';
 const width=Math.min(more?Math.max(208,Math.min(320,window.innerWidth*.3025)):details.dataset.ljpcUGroup==='Datos'?252:260,Math.max(120,window.innerWidth-24));
 const x=details.dataset.ljpcUGroup==='Más'?rect.right-width:
   details.dataset.ljpcUGroup==='Datos'?rect.left+(rect.width-width)/2:rect.left;
 const left=Math.max(12,Math.min(Math.max(12,window.innerWidth-width-12),x));
 const top=Math.max(0,Math.min(window.innerHeight-110,rect.bottom+(more?Math.max(3,Math.min(10,window.innerWidth*.006)):13)));
 panel.style.setProperty('--ljpc-u-popup-left',left+'px');
 panel.style.setProperty('--ljpc-u-popup-top',top+'px');
 panel.style.setProperty('--ljpc-u-popup-width',width+'px');
 panel.style.setProperty('--ljpc-u-popup-max-height',Math.max(96,window.innerHeight-top-12)+'px');
 if(typeof panel.showPopover==='function'){
  try{
   panel.setAttribute('popover','manual');
   if(!panel.matches(':popover-open'))panel.showPopover();
   panel.classList.remove('ljpc-u-popup-fallback');
   return;
  }catch(_){}
 }
 panel.classList.add('ljpc-u-popup-fallback');
}
function collapseMoreSections(except){
 const panel=except.closest('.ljpc-u-dropdown');if(!panel)return;
 panel.querySelectorAll('[data-ljpc-u-extra-toggle],[data-ljpc-u-history-toggle]').forEach(toggle=>{
  if(toggle===except)return;
  toggle.setAttribute('aria-expanded','false');
  if(toggle.nextElementSibling)toggle.nextElementSibling.hidden=true;
 });
}
function positionOpenNavPanels(){
 document.querySelectorAll('#ljpc-unified-pc-header .ljpc-u-links>details[open]').forEach(placeNavPanel);
}
function hideIframeHeader(frame){
 if(!frame?.contentDocument)return;
 try{
  const doc=frame.contentDocument;
  if(doc.getElementById('ljpc-local-editorial-20261213'))return;
  if(!doc.getElementById('ljpc-u-iframe-hide')){
   const style=doc.createElement('style');style.id='ljpc-u-iframe-hide';
   style.textContent='[data-name="top bar wrapper"],[data-name="header navigation wrapper"],'+
    '[data-name="fixtures strip container"],[data-name="sponsors band"],[data-name="footer"]{display:none!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="hero and content section"]{'+
    'margin-top:0!important;padding-top:10px!important;min-height:0!important;'+
    'background:linear-gradient(180deg,#0a1061 0%,#05187d 54%,#041e91 100%)!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="stories list container"]{'+
    'width:min(1392px,calc(100% - 48px))!important;max-width:1392px!important;'+
    'margin:0 auto!important;margin-top:0!important;margin-bottom:0!important;'+
    'padding:0!important;padding-top:2px!important;padding-bottom:4px!important;gap:12px!important;'+
    'position:relative!important;transform:none!important;clear:none!important;justify-content:space-between!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="stories wrapper"]{'+
    'max-width:1296px!important;width:100%!important;gap:14px!important;'+
    'justify-content:space-between!important;align-items:flex-start!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="stories wrapper"] > a{'+
    'flex:0 0 94px!important;width:94px!important;min-width:94px!important;max-width:94px!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="story ring"]{'+
    'width:88px!important;height:88px!important;min-width:88px!important;min-height:88px!important}'+
    'html.ljpc-embedded-home #root .ucl [data-name="hero section container"]{'+
    'width:min(1392px,calc(100% - 48px))!important;max-width:1392px!important;'+
    'grid-template-columns:minmax(0,1fr) 488px!important;gap:24px!important}'+
    'html.ljpc-embedded-home #root .ucl :is([data-name="moments section container"],[data-name="news section container"],[data-name="video highlights section"]){'+
    'width:min(1392px,calc(100% - 48px))!important;max-width:1392px!important}';
   doc.head.appendChild(style);
   const inner=doc.defaultView;
   inner?.requestAnimationFrame?.(()=>{
    inner.dispatchEvent(new inner.Event('resize'));
   });
  }
 }catch(_){}
}
function updateFrame(){
 const iframe=document.querySelector('#screen #ljpc-exact-html-home');
 if(!iframe)return;
 if(iframe.dataset.ljpcUObserved!=='1'){
  iframe.dataset.ljpcUObserved='1';
  iframe.addEventListener('load',()=>hideIframeHeader(iframe));
 }
 hideIframeHeader(iframe);
}
let pending=false;
function syncStandaloneGaming(enabled){
 document.documentElement.classList.toggle('ljpc-unified-pc',enabled);
 document.body.classList.toggle('lj-desktop',enabled);
 document.body.classList.toggle('ljpc-gaming-shared-chrome',enabled);
 const legacy=document.querySelector('.gaming-pc-header');
 const legacyFooter=document.querySelector('footer.footer');
 if(!enabled){
  syncNarrowPCNav(null);
  document.getElementById('ljpc-unified-pc-header')?.remove();
  document.getElementById('ljpc-unified-pc-footer')?.remove();
  return;
 }
 if(!document.getElementById('ljpc-unified-pc-header')&&legacy){
  legacy.insertAdjacentHTML('beforebegin',navMarkup().replaceAll('src="./assets/','src="../assets/'));
 }
 if(!document.getElementById('ljpc-unified-pc-footer')&&legacyFooter){
  // Preserve local Gaming pages and contacts in the common footer.
  const local='<section class="ljpc-gaming-local-links"><h3>GAMING</h3>'+[['Inicio','index'],['Nosotros','about'],['Juegos','services'],['Galería','portfolio'],['Noticias Gaming','blog'],['Contacto','contact']].map(([label,path])=>'<a href="'+path+'.html?mode=desktop">'+label+'</a>').join('')+'</section>';
  legacyFooter.insertAdjacentHTML('afterend',footerMarkup().replaceAll('src="./assets/','src="../assets/').replace('</div><div class="ljpc-u-wrap ljpc-u-footnote">',local+'</div><div class="ljpc-u-wrap ljpc-u-footnote">'));
 }
 selectNav();
}
// V34a: enforce the narrow PC layout at the header owner, even when legacy
// route styles override the shared stylesheet. Restore all owned properties on resize.
const narrowPCStyles=new Map();
function syncNarrowPCNav(header){
 const narrow=innerWidth<=520;
 if(!narrow||!header){
  for(const [el,props] of narrowPCStyles)for(const [name,old] of props){
   if(old[0])el.style.setProperty(name,old[0],old[1]);else el.style.removeProperty(name);
  }
  narrowPCStyles.clear();return;
 }
 const apply=(el,values)=>{
  if(!el)return;
  let old=narrowPCStyles.get(el);if(!old){old=new Map();narrowPCStyles.set(el,old)}
  for(const [name,value] of Object.entries(values)){
   if(!old.has(name))old.set(name,[el.style.getPropertyValue(name),el.style.getPropertyPriority(name)]);
   if(el.style.getPropertyValue(name)!==value||el.style.getPropertyPriority(name)!=='important')el.style.setProperty(name,value,'important');
  }
 };
 const nav=header.querySelector('.ljpc-u-nav'),wrap=nav?.querySelector('.ljpc-u-wrap'),links=wrap?.querySelector('.ljpc-u-links');
 const auto={'height':'auto','min-height':'0','max-height':'none','overflow':'visible'};
 const full={'box-sizing':'border-box','width':'100%','max-width':'100%','min-width':'0'};
 apply(nav,{...auto,'display':'block'});
 apply(wrap,{...auto,...full,'display':'grid','grid-template-columns':'minmax(0,1fr)','grid-template-areas':'"brand" "links"','align-items':'center','margin':'0','padding':'8px 10px 10px','gap':'5px'});
 apply(wrap?.querySelector('.ljpc-u-brand'),{'grid-area':'brand','display':'inline-flex','justify-self':'start','width':'auto','min-width':'0','max-width':'100%','height':'32px','min-height':'32px','gap':'6px'});
 apply(links,{...auto,...full,'grid-area':'links','display':'grid','grid-template-columns':'repeat(3,minmax(0,1fr))','grid-auto-flow':'row','grid-auto-rows':'40px','align-items':'stretch','justify-items':'stretch','gap':'3px 4px','margin':'0','padding':'0'});
 for(const el of links?.children||[]){
  apply(el,{...full,'margin':'0','height':'40px','min-height':'40px','max-height':'none','position':'relative','inset':'auto'});
  const control=el.tagName==='DETAILS'?el.querySelector('summary'):el;
  apply(control,{...full,'display':'flex','align-items':'center','justify-content':'center','height':'40px','min-height':'40px','max-height':'none','padding':'4px 2px','gap':'3px','font':'500 12px/1.15 Arial,sans-serif','white-space':'nowrap','position':'relative','inset':'auto'});
 }
 if(header.querySelector(':scope > .v26-global-bar'))apply(wrap?.querySelector('.ljpc-u-login'),{'display':'none'});
}
function sync(){
 const enabled=desktop();
 // The old #/quiz alias is still a public entry point. Canonicalize on PC
 // even when main.js already holds quizArena and skips a redundant render.
 if(enabled&&!standaloneGaming&&/^#\/?quiz(?:\?|$)/.test(location.hash)){
  const next=location.hash.replace(/^#\/?quiz(?=\?|$)/,'#/quizArena');
  if(next!==location.hash){location.hash=next;return;}
 }
 if(standaloneGaming){syncStandaloneGaming(enabled);return;}
 document.documentElement.classList.toggle('ljpc-unified-pc',enabled);
 if(!enabled){
  document.getElementById('ljpc-unified-pc-header')?.remove();
  document.getElementById('ljpc-unified-pc-footer')?.remove();return;
 }
 const screen=document.getElementById('screen');
 if(!screen?.parentNode)return;
 // V32: the shared PC header belongs to the document, not an app shell that
 // can be narrower, scaled or clipped by route-specific layout.
 let header=document.getElementById('ljpc-unified-pc-header');
 if(!header){document.body.insertAdjacentHTML('afterbegin',navMarkup());header=document.getElementById('ljpc-unified-pc-header')}
 if(header&&header.parentElement!==document.body)document.body.prepend(header);
 syncNarrowPCNav(header);
 const tvFooter=route()==='video';
 const drawFooter=route()==='pc-draws';
 const footerVariant=tvFooter?'tv':drawFooter?'draws':'';
 const oldFooter=document.getElementById('ljpc-unified-pc-footer');
 if(oldFooter&&(oldFooter.dataset.ljpcFooterVariant||'')!==footerVariant)oldFooter.remove();
 if(!document.getElementById('ljpc-unified-pc-footer')){
  if(tvFooter)screen.insertAdjacentHTML('afterend',tvFooterMarkup());
  else if(drawFooter)screen.insertAdjacentHTML('afterend',tvFooterMarkup('draws'));
  else screen.insertAdjacentHTML('afterend',footerMarkup());
 }
 const footer=document.getElementById('ljpc-unified-pc-footer');
 if(footer&&(footer.parentElement!==document.body||footer!==document.body.lastElementChild)){
   document.body.appendChild(footer);
 }
 selectNav();
 updateFrame();
 bindFixtureArrows();
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync()});}
function updateFixtureArrows(){
 const el=document.getElementById('ljpc-unified-pc-matches');
 if(!el)return;
 const prev=document.querySelector('[data-ljpc-fixture-step="-1"]');
 const next=document.querySelector('[data-ljpc-fixture-step="1"]');
 if(prev)prev.disabled=el.scrollLeft<=2;
 if(next)next.disabled=el.scrollLeft>=el.scrollWidth-el.clientWidth-2;
}
function bindFixtureArrows(){
 const el=document.getElementById('ljpc-unified-pc-matches');
 if(!el||el.dataset.ljpcBound==='1')return;
 el.dataset.ljpcBound='1';
 let pending=false;
 const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;updateFixtureArrows()})};
 el.addEventListener('scroll',schedule,{passive:true});
 if(window.ResizeObserver)new ResizeObserver(schedule).observe(el);
 schedule();
}
function handleFixtureArrow(e){
 const button=e.target.closest?.('[data-ljpc-fixture-step]');
 if(!desktop()||!button)return;
 const rail=document.getElementById('ljpc-unified-pc-matches');
 if(rail)rail.scrollBy({left:Number(button.dataset.ljpcFixtureStep)*Math.max(100,rail.clientWidth*.76),behavior:'smooth'});
}
function refreshFixtures(){
 const el=document.getElementById('ljpc-unified-pc-matches');
 if(!el||!desktop())return;
 const markup=fixturesHTML();
 if(el.dataset.ljpcFixturesMarkup!==markup){el.dataset.ljpcFixturesMarkup=markup;el.innerHTML=markup;}
 bindFixtureArrows();requestAnimationFrame(updateFixtureArrows);
}
document.addEventListener('click',e=>{
 if(!desktop()||!(e.target instanceof Element))return;
 const summary=e.target.closest('#ljpc-unified-pc-header .ljpc-u-links > details > summary');
 if(!summary)return;
 const details=summary.parentElement;
 if(!details||details.tagName!=='DETAILS')return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 const shouldOpen=!details.open;
 const header=document.getElementById('ljpc-unified-pc-header');
 header?.querySelectorAll('.ljpc-u-links > details[open]').forEach(other=>{
  if(other!==details)closeNavGroup(other);
 });
 if(!shouldOpen){closeNavGroup(details);return;}
 details.open=true;
 summary.setAttribute('aria-expanded','true');
 placeNavPanel(details);
},true);
document.addEventListener('click',e=>{
 if(!desktop()||!(e.target instanceof Element))return;
 const extra=e.target.closest('[data-ljpc-u-extra-toggle]');
 if(extra){e.preventDefault();e.stopImmediatePropagation();const panel=extra.nextElementSibling;if(panel){const open=panel.hidden;collapseMoreSections(extra);panel.hidden=!open;extra.setAttribute('aria-expanded',String(open));}return;}
 const b=e.target.closest('[data-ljpc-u-go],[data-ljpc-u-history-section],[data-ljpc-u-history-toggle]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 if(b.hasAttribute('data-ljpc-u-history-toggle')){
  const submenu=b.parentElement?.querySelector('[data-ljpc-u-history-submenu]')||
   b.parentElement?.querySelector('#ljpc-u-history-submenu');
  if(submenu){
   const open=submenu.hidden;
   collapseMoreSections(b);
   submenu.hidden=!open;
   b.setAttribute('aria-expanded',String(open));
  }
  return;
 }
 const section=b.dataset.ljpcUHistorySection;
 if(section){
  try{sessionStorage.setItem('ljpc-history-pc-tab',section)}catch(_){}
  const wrap=b.closest('details');
  closeNavGroup(wrap);
  const submenu=wrap?.querySelector('#ljpc-u-history-submenu');
  if(submenu)submenu.hidden=true;
  wrap?.querySelector('[data-ljpc-u-history-toggle]')?.setAttribute('aria-expanded','false');
  if(route()==='history')window.dispatchEvent(new CustomEvent('ljpc:history-select',{detail:{section}}));
  else go('history');
  return;
 }
 const dataView=b.dataset.ljpcUDataView;
  if(dataView==='team'||dataView==='player'){
   if(standaloneGaming){
    try{sessionStorage.setItem('ljpc-pending-data-view',dataView)}catch(_){}
    go('pc-data');return;
   }
   window.dispatchEvent(new CustomEvent('ljpc:pc-data-view',{detail:{view:dataView}}));
   closeNavGroup(b.closest('details'));
   if(route()!=='pc-data')go('pc-data');
   return;
  }
  const r=b.dataset.ljpcUGo;
 closeNavGroup(b.closest('details'));
 if(r==='pc-simulator'){go('pc-simulator');return;}
 if(r==='gamingPortal'){location.assign(standaloneGaming?'index.html?mode=desktop':'./gaming/index.html?mode=desktop');return;}
 if(/^[a-z][a-zA-Z0-9_-]*$/.test(r||''))go(r);
},true);
// Preserve primary menu capture handlers before the independent fixture rail.
document.addEventListener('click',handleFixtureArrow);
document.addEventListener('click',e=>{if(desktop()&&e.target.closest?.('[data-ljpc-tv-top]'))window.scrollTo({top:0,behavior:'smooth'});});
document.addEventListener('toggle',e=>{
 if(e.target?.matches?.('#ljpc-unified-pc-header details[open]'))
  document.querySelectorAll('#ljpc-unified-pc-header details[open]').forEach(x=>{if(x!==e.target)closeNavGroup(x);});
},true);
document.addEventListener('pointerdown',e=>{
 if(!desktop()||!(e.target instanceof Element))return;
 if(e.target.closest('#ljpc-unified-pc-header .ljpc-u-links>details'))return;
 document.querySelectorAll('#ljpc-unified-pc-header .ljpc-u-links>details[open]').forEach(closeNavGroup);
},true);
document.addEventListener('keydown',e=>{
 if(!desktop()||e.key!=='Escape')return;
 document.querySelectorAll('#ljpc-unified-pc-header .ljpc-u-links>details[open]').forEach(details=>{closeNavGroup(details);details.querySelector('summary')?.focus({preventScroll:true});});
},true);
window.addEventListener('scroll',positionOpenNavPanels,{passive:true});
document.addEventListener('scroll',e=>{
 if(e.target?.matches?.('#ljpc-unified-pc-header .ljpc-u-links'))positionOpenNavPanels();
},true);
window.addEventListener('hashchange',schedule);
let lastPCNavWidth=innerWidth;
window.addEventListener('resize',()=>{
 if(route()==='home'&&lastPCNavWidth===innerWidth)return;
 lastPCNavWidth=innerWidth;schedule();positionOpenNavPanels();
});
window.addEventListener('ljr:official-data',()=>{refreshFixtures();schedule();});
function boot(){
 if(!standaloneGaming){try{sessionStorage.removeItem('ljpc-pending-data-view')}catch(_){}}
 schedule();
 const app=document.getElementById('app');
 if(app)new MutationObserver(schedule).observe(app,{childList:true});
 const screen=document.getElementById('screen');
 if(screen)new MutationObserver(schedule).observe(screen,{childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
