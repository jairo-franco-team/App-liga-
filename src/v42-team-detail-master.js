/* V42 — Team detail con datos oficiales AdminFut.
   Mantiene la estructura visual V42 y elimina plantillas/estadísticas ficticias. */
(function(){
'use strict';
const LOCAL='./data/official-live.json?v=20261001-v491-v35-all-pages';
const REMOTE='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/data/official-live.json?v=20261001-v491-v35-all-pages';
const SRC='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/';
let db=window.LJR_OFFICIAL_DATA||null,loading=null;
const TEAM_TABS=['summary','matches','standings','squad','stats'];
let activeTab=localStorage.getItem('v42-team-tab')||'summary';
let notifyOpen=false,compareOpen=false,compareTarget='';
let followSheetOpen=false,lastFollowTap=0,followTapTimer=0;

function route(){return location.hash.replace(/^#\//,'').split('?')[0]||'home'}
function tabFromHash(){
 const raw=String(location.hash||'');
 const q=raw.includes('?')?raw.slice(raw.indexOf('?')+1):'';
 const t=new URLSearchParams(q).get('tab')||'';
 return TEAM_TABS.includes(t)?t:'';
}
function teamHash(tab){return '#/teamDetail?tab='+(TEAM_TABS.includes(tab)?tab:'summary')}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function norm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function slug(v){return 'OFF-'+String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'')}
function registrationActive(){
 const r=route();
 return !!window.__LJR_REGISTRATION_TEAM_PICKER__||
   r==='credentialBuilder'||r.startsWith('credentialBuilder')||
   !!document.querySelector('#screen [data-v64-cred-team],#v124-player-registry,[data-v132-layer].open,.v126-team-panel');
}
async function load(){if(db)return db;if(loading)return loading;loading=(async()=>{for(const u of [LOCAL,REMOTE]){try{const r=await fetch(u,{cache:'no-store'});if(r.ok){db=await r.json();break}}catch(e){}}return db})();return loading}
function allTeams(){
 const out=[];
 for(const [catId,c] of Object.entries(db?.categories||{})){
   const standingNames=(c.standings?.[0]?.rows||[]).map(r=>r[1]);
   const rosterNames=Object.keys(c.rosters||{});
   const fixtureNames=(c.fixtures||[]).flatMap(g=>(g.rows||[]).filter(r=>!/^amistoso$/i.test(String(r?.[1]||'').trim())).flatMap(r=>[r[2],r[6]]));
   for(const name of [...standingNames,...rosterNames,...fixtureNames]){
     if(!name||out.some(x=>String(x.catId)===String(catId)&&norm(x.name)===norm(name)))continue;
     out.push({name,catId,category:c.name});
   }
 }
 return out;
}
function selectedName(){
 const saved=localStorage.getItem('v62-team-name');if(saved)return saved;
 const legacy=localStorage.getItem('v27-selected-team')||'';
 const t=allTeams().find(x=>slug(x.name)===legacy);return t?.name||allTeams()[0]?.name||'';
}
function teamData(name=selectedName()){
 const found=allTeams().find(x=>norm(x.name)===norm(name)&&String(x.catId)===String(localStorage.getItem('v62-category')))||allTeams().find(x=>norm(x.name)===norm(name))||allTeams()[0];
 if(!found)return null;
 const c=db.categories[found.catId],row=(c.standings?.[0]?.rows||[]).find(r=>norm(r[1])===norm(found.name));
 const roster=Object.entries(c.rosters||{}).find(([n])=>norm(n)===norm(found.name))?.[1]||[];
 const fixtures=(c.fixtures?.[0]?.rows||[]).filter(r=>norm(r[2])===norm(found.name)||norm(r[6])===norm(found.name));
 return {...found,c,row,roster:Array.isArray(roster)?roster:[],fixtures};
}

/* V93 — restaurar navegación de equipos: tocar un nombre/escudo abre la ficha
   completa V42 (Seguir, Comparar, Compartir, Partidos, Clasificación, Plantilla
   y Estadísticas). Solo resuelve equipos presentes en los datos oficiales. */
const TEAM_CLICK_SELECTOR=[
 '[data-v62-team]','[data-v27-team]','[data-v41-team]','[data-v32-open-team]',
 '[data-v28-team]','[data-v33-team]','[data-v40-team]','[data-team]',
 '[data-v66-open-team]','[data-v42-select-name]',
 '.club-cell','.v6-table-row','.v65-table-row','.v27-team-tile','.v28-rank-row',
 '.v66-team-card','.v42-mini-team','.team-cell','.team-logo'
].join(',');
const LEGACY_CODE_TO_NAME={
 SJO:'SAN JOSE FC',JVS:'JUVENTUS',HER:'HERMANOS',LIN:'LINCES',NAP:'NAPOLI',
 FRA:'FRANCO FC',HFC:'HERRERAS FC',ABE:'ABEJAS',LOB:'LOBOS CDG',TER:'TERRICOLAS',GAC:'GALACTICOS',
 DYN:'DYNAMO',MAN:'MANCHESTER',ESP:'LA ESPERANZA',BOA:'BOAVISTA',TVF:'TAVERA FC',
 SJL:'SAN JULIAN',SJU:'SAN JUAN FC',SJJ:'SAN JOSE JRS',CEL:'CELTICOS',NOP:'DEP. NOPALERO',
 ZAP:'DEP. ZAPATA',BAR:'BARZA',SAF:'SAN ANTONIO FC',CUA:'LA CUADRILLA',CAP:'CAPIBARAS'
};
function officialTeamByRaw(raw){
 const value=String(raw||'').trim();if(!value)return null;
 const list=allTeams(),key=norm(value),upper=value.toUpperCase();
 let hit=list.find(x=>norm(x.name)===key||slug(x.name)===upper);
 if(hit)return hit;
 const mapped=LEGACY_CODE_TO_NAME[upper];
 if(mapped)hit=list.find(x=>norm(x.name)===norm(mapped));
 return hit||null;
}
function officialTeamFromElement(el){
 if(!(el instanceof Element))return null;
 const data=el.dataset||{};
 const raws=[
  data.v62Team,data.v27Team,data.v41Team,data.v32OpenTeam,data.v28Team,
  data.v33Team,data.v40Team,data.team,data.v66OpenTeam,data.v42SelectName,
  el.matches?.('img')?el.alt:null,el.querySelector?.('img')?.alt
 ].filter(Boolean);
 for(const raw of raws){const hit=officialTeamByRaw(raw);if(hit)return hit}
 const text=norm(el.textContent||'');
 if(!text)return null;
 return allTeams().slice().sort((a,b)=>norm(b.name).length-norm(a.name).length)
   .find(x=>{const n=norm(x.name);return text===n||text.includes(n)})||null;
}
function openOfficialTeamProfile(name,openCompare=false){
 if(registrationActive())return false;
 const found=allTeams().find(x=>norm(x.name)===norm(name)&&String(x.catId)===String(localStorage.getItem('v62-category')))||allTeams().find(x=>norm(x.name)===norm(name));if(!found)return false;
 localStorage.setItem('v62-team-name',found.name);
 localStorage.setItem('v62-category',String(found.catId));
 localStorage.setItem('v27-selected-team',slug(found.name));
 activeTab='summary';localStorage.setItem('v42-team-tab','summary');
 notifyOpen=false;compareOpen=!!openCompare;compareTarget='';followSheetOpen=false;lastFollowTap=0;
 if(openCompare)localStorage.setItem('v42-open-compare','1');else localStorage.removeItem('v42-open-compare');
 const nextHash=teamHash('summary');
 if(location.hash!==nextHash)location.hash=nextHash;else render();
 return true;
}
function logoUrl(name){
 const hit=Object.entries(db?.team_logos||{}).find(([n])=>norm(n)===norm(name))?.[1];
 if(hit?.local)return SRC+String(hit.local).replace(/^\.\//,'');
 if(hit?.source)return hit.source;
 if(norm(name)==='galacticos')return SRC+'assets/teams/galacticos-pozos.webp';
 return SRC+'assets/liga-logo.webp';
}
function backIcon(){return '<svg viewBox="0 0 32 32"><path d="M20.5 7.5 12 16l8.5 8.5M12.5 16H27"/></svg>'}
function bellIcon(){return '<svg viewBox="0 0 24 24"><path d="M6 17h12l-1.4-2.3V10a4.6 4.6 0 0 0-9.2 0v4.7L6 17Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>'}
function shareIcon(){return '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.3"/><circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="19" r="2.3"/><path d="m8 11 8-5M8 13l8 5"/></svg>'}
function plusIcon(){return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5v13M3.5 10h13"/></svg>'}
function checkIcon(){return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3.5 10.2 4 4.1 9-9"/></svg>'}
function starIcon(){return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="m20 5 4.5 9.1 10 1.5-7.2 7 1.7 10-9-4.7-9 4.7 1.7-10-7.2-7 10-1.5Z"/></svg>'}
function dotsIcon(){return '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>'}
function store(){try{return JSON.parse(localStorage.getItem('lj-store-v3')||'{}')||{}}catch(e){return {}}}
function save(st){localStorage.setItem('lj-store-v3',JSON.stringify(st))}
function followId(){return slug(selectedName())}
function followed(){return (store().followed||[]).includes(followId())}
function isFavorite(){return (store().favorites||[]).includes('team:'+followId())}
function setFollow(on){
 const st=store(),a=Array.isArray(st.followed)?st.followed.slice():[],id=followId();
 st.followed=on?[...new Set([...a,id])]:a.filter(x=>x!==id);
 save(st);
}
function toggleFavorite(){
 const st=store(),a=Array.isArray(st.favorites)?st.favorites.slice():[],key='team:'+followId();
 st.favorites=a.includes(key)?a.filter(x=>x!==key):[...new Set([...a,key])];
 save(st);
}
function mini(name){return '<span class="v42-mini-team"><img src="'+esc(logoUrl(name))+'" alt="" loading="lazy"><b>'+esc(name)+'</b></span>'}
function playerProfile(t,name){
 const entry=Object.entries(t?.c?.player_profiles||{}).find(([team])=>norm(team)===norm(t?.name));
 const rows=Array.isArray(entry?.[1])?entry[1]:[];
 return rows.find(p=>norm(p?.name)===norm(name))||null;
}
function playerPhotoMarkup(t,name,large=false){
 const p=playerProfile(t,name)||{};
 const src=String(p.photo||window.LJR_PLAYER_MEDIA?.photo?.(name,t?.name,t?.catId)||'');
 const cls='v42-avatar'+(large?' large':'')+(src?' v576-has-photo':'');
 if(src)return '<span class="'+cls+'" aria-hidden="true"><img src="'+esc(src)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>';
 const ini=String(name||'J').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();
 return '<span class="'+cls+'" aria-hidden="true">'+esc(ini)+'</span>';
}
function dateParts(v){const m=String(v||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}:\d{2})/);return m?{date:m[1]+'/'+m[2]+'/'+m[3],time:m[4]}:{date:String(v||''),time:''}}
function scoreFor(r,name){
 const a=Number(r[3]),b=Number(r[5]),home=norm(r[2])===norm(name);if(!Number.isFinite(a)||!Number.isFinite(b))return '';
 return home?String(a):String(b);
}
function opponent(r,name){return norm(r[2])===norm(name)?r[6]:r[2]}
function nextFixture(t){return t.fixtures.find(r=>String(r[3])==='-'&&String(r[5])==='-')||null}
function played(t){return t.fixtures.filter(r=>/^\d+$/.test(String(r[3]))&&/^\d+$/.test(String(r[5])))}
function rosterRows(t){
 if(!t.roster.length)return '<div class="empty-mini">No hay plantilla pública disponible para este equipo.</div>';
 return t.roster.map((n,i)=>{
   const p=playerProfile(t,n)||{};
   return '<button type="button" class="v42-player-row" data-v42-player="'+esc(n)+'" data-v66-player-team="'+esc(t.name)+'" data-v66-cat-id="'+esc(t.catId)+'">'+
    playerPhotoMarkup(t,n,false)+
    '<span class="v42-player-copy"><strong>'+esc(n)+'</strong><small>'+esc(p.position||'Jugador registrado')+' · '+esc(t.name)+'</small></span>'+
    '<b class="v42-number">'+esc(p.dorsal?'#'+p.dorsal:'—')+'</b></button>';
 }).join('');
}
function summaryDataMarkup(t){
 const r=t.row;
 if(!r)return '<section class="v42-section v42-summary-data"><div class="v42-section-head"><h2>Datos clave</h2></div><div class="empty-mini">No hay datos oficiales de clasificación publicados para este equipo.</div></section>';
 return '<section class="v42-section v42-summary-data">'+
  '<div class="v42-section-head"><h2>Datos clave</h2><button type="button" data-v42-tab="stats">Ver todo</button></div>'+
  '<div class="v42-key-card v42-key-card-summary"><div class="v42-key-grid">'+
   '<div class="v42-ring"><b>'+esc(r[2])+'</b><small>Partidos<br>disputados</small></div>'+
   '<div class="v42-wdl"><p><i></i>Ganados <b>'+esc(r[3])+'</b></p><p><i></i>Empates <b>'+esc(r[4])+'</b></p><p><i></i>Perdidos <b>'+esc(r[5])+'</b></p></div>'+
   '<div><b>'+esc(r[6])+'</b><small>Goles marcados</small></div>'+
   '<div><b>'+esc(r[7])+'</b><small>Goles recibidos</small></div>'+
   '<div><b>'+esc(r[8])+'</b><small>Diferencia de goles</small></div>'+
   '<div><b>'+esc(r[9])+'</b><small>Puntos</small></div>'+
  '</div></div>'+
 '</section>';
}
function summaryMarkup(t){
 const next=nextFixture(t),recent=played(t).slice(-5).reverse();
 return '<main class="v42-summary">'+
  '<div class="v42-round-strip" aria-label="Partidos recientes">'+recent.map(r=>'<button type="button" data-v42-tab="matches">'+mini(opponent(r,t.name))+'<small>'+esc(scoreFor(r,t.name))+' · final</small></button>').join('')+'</div>'+
  '<section class="v42-section"><div class="v42-section-head"><h2>Próximo partido</h2><button type="button" data-v42-tab="matches">Ver todo</button></div>'+
   (next?'<article class="v42-next-card"><h3>Jornada '+esc(next[1])+' · '+esc(t.category)+'</h3><div class="v42-next-body"><div>'+mini(t.name)+mini(opponent(next,t.name))+'</div><div class="v42-next-time"><b>'+esc(dateParts(next[8]).time||'Por confirmar')+'</b><small>'+esc(next[7]||'Campo por confirmar')+'</small></div></div></article>':'<div class="empty-mini">No hay próximo partido oficial publicado.</div>')+
  '</section>'+
  '<section class="v42-section v42-squad-preview"><div class="v42-section-head"><h2>Plantilla</h2><button type="button" data-v42-tab="squad">Ver todo</button></div><div class="v42-preview-grid">'+
   t.roster.slice(0,3).map(n=>{const p=playerProfile(t,n)||{};return '<button type="button" data-v42-tab="squad">'+playerPhotoMarkup(t,n,true)+'<strong>'+esc(n)+'</strong><small>'+esc(p.position||'Jugador registrado')+'</small></button>'}).join('')+
  '</div></section>'+
  summaryDataMarkup(t)+
 '</main>';
}
function matchesMarkup(t){
 const rows=t.fixtures.slice().reverse();
 return '<main class="v42-tab-page"><section class="v42-section"><h2 class="v42-page-heading">Partidos oficiales</h2>'+
  (rows.length?rows.map(r=>{const p=dateParts(r[8]),isPlayed=/^\d+$/.test(String(r[3]))&&/^\d+$/.test(String(r[5]));
    return '<article class="v42-match-card"><h3>Jornada '+esc(r[1])+' · '+esc(p.date)+'</h3><div class="v42-match-body"><div class="v42-score-list"><div>'+mini(r[2])+(isPlayed?'<strong>'+esc(r[3])+'</strong>':'')+'</div><div>'+mini(r[6])+(isPlayed?'<strong>'+esc(r[5])+'</strong>':'')+'</div></div><div class="v42-match-time">'+esc(isPlayed?'Final':p.time||'Por confirmar')+'<small>'+esc(r[7]||'Campo por confirmar')+'</small></div></div></article>'}).join(''):'<div class="empty-mini">No hay partidos publicados.</div>')+
 '</section></main>';
}
function standingsMarkup(t){
 const rows=t.c.standings?.[0]?.rows||[];
 return '<main class="v42-tab-page"><section class="v42-section"><div class="v42-section-head"><h2>Clasificación</h2><span>'+esc(t.category)+'</span></div>'+
  '<div class="v42-standings"><div class="v42-table-head"><span>#</span><span>Equipo</span><span>PJ</span><span>DG</span><span>PTS</span></div>'+
  rows.map(r=>'<button type="button" class="'+(norm(r[1])===norm(t.name)?'current':'')+'" data-v42-select-name="'+esc(r[1])+'"><span>'+esc(r[0])+'</span><span>'+mini(r[1])+'</span><span>'+esc(r[2])+'</span><span>'+esc(r[8])+'</span><strong>'+esc(r[9])+'</strong></button>').join('')+
  '</div></section></main>';
}
function squadMarkup(t){return '<main class="v42-squad"><section class="v42-roster-card"><h2>Jugadores registrados</h2><div class="v42-roster-list">'+rosterRows(t)+'</div></section></main>'}
function statsMarkup(t){
 const r=t.row;
 if(!r)return '<main class="v42-stats"><div class="empty-mini">No hay estadísticas oficiales de clasificación para este equipo.</div></main>';
 return '<main class="v42-stats"><section class="v42-key-card"><div class="v42-key-head"><h2>Datos oficiales</h2><span>⌃</span></div>'+
  '<div class="v42-key-grid"><div class="v42-ring"><b>'+esc(r[2])+'</b><small>Partidos<br>disputados</small></div>'+
  '<div class="v42-wdl"><p><i></i>Ganados <b>'+esc(r[3])+'</b></p><p><i></i>Empates <b>'+esc(r[4])+'</b></p><p><i></i>Perdidos <b>'+esc(r[5])+'</b></p></div>'+
  '<div><b>'+esc(r[6])+'</b><small>Goles marcados</small></div><div><b>'+esc(r[7])+'</b><small>Goles recibidos</small></div>'+
  '<div><b>'+esc(r[8])+'</b><small>Diferencia de goles</small></div><div><b>'+esc(r[9])+'</b><small>Puntos</small></div></div>'+
  '<p class="empty-mini">No se muestran posesión, pases, disparos u otras métricas que Liga Juventino Rosas no publique.</p></section></main>';
}
function body(t){if(activeTab==='matches')return matchesMarkup(t);if(activeTab==='standings')return standingsMarkup(t);if(activeTab==='squad')return squadMarkup(t);if(activeTab==='stats')return statsMarkup(t);return summaryMarkup(t)}
function setTeamTab(tab){
 if(!TEAM_TABS.includes(tab))return false;
 activeTab=tab;
 localStorage.setItem('v42-team-tab',tab);
 notifyOpen=false;
 const next=teamHash(tab);
 if(location.hash!==next)location.hash=next;
 else render();
 return true;
}
function lowerActionsMarkup(t){
 return '';
}
function notifySheet(t){if(!notifyOpen)return '';return '<div class="v42-overlay" data-v42-close-overlay><section class="v42-notify-sheet"><div class="v42-sheet-head"><h2>'+esc(t.name)+'</h2><button type="button" data-v42-close-notify>Hecho</button></div><p class="empty-mini">Las notificaciones se vinculan a este equipo registrado.</p></section></div>'}
function compareSheet(t){
 if(!compareOpen)return '';
 const peers=(t.c.standings?.[0]?.rows||[]).filter(r=>norm(r[1])!==norm(t.name));
 if(compareTarget){
   const b=peers.find(r=>norm(r[1])===norm(compareTarget)),a=t.row;
   if(b&&a){
     const row=(label,idx)=>'<p><span>'+label+'</span><b>'+esc(a[idx]??'—')+'</b><b>'+esc(b[idx]??'—')+'</b></p>';
     return '<div class="v42-overlay" data-v42-close-overlay><section class="v42-compare-sheet" onclick="event.stopPropagation()">'+
       '<div class="v42-sheet-head"><h2>Comparar equipos</h2><button data-v42-close-compare>Hecho</button></div>'+
       '<p class="v42-compare-help">'+esc(t.category)+' · datos oficiales publicados</p>'+
       '<div class="v42-compare-result"><div>'+mini(t.name)+'</div><strong>VS</strong><div>'+mini(b[1])+'</div></div>'+
       '<div class="v42-compare-table">'+
         row('Partidos jugados',2)+row('Ganados',3)+row('Empates',4)+row('Perdidos',5)+
         row('Goles a favor',6)+row('Goles en contra',7)+row('Diferencia',8)+row('Puntos',9)+
       '</div>'+
       '<button type="button" class="v42-compare-again" data-v42-compare-again>Cambiar rival</button>'+
     '</section></div>';
   }
 }
 return '<div class="v42-overlay" data-v42-close-overlay><section class="v42-compare-sheet" onclick="event.stopPropagation()">'+
   '<div class="v42-sheet-head"><h2>Comparar equipos</h2><button data-v42-close-compare>Hecho</button></div>'+
   '<p class="v42-compare-help">Selecciona otro equipo de '+esc(t.category)+'.</p>'+
   '<div class="v42-compare-grid">'+peers.map(r=>'<button type="button" data-v42-compare-name="'+esc(r[1])+'"><img src="'+esc(logoUrl(r[1]))+'" alt="'+esc(r[1])+'"><span>'+esc(r[1])+'</span></button>').join('')+'</div>'+
 '</section></div>';
}
function followActionSheet(t){
 if(!followSheetOpen||!followed())return '';
 const fav=isFavorite();
 return '<div class="v28-sheet-layer v42-follow-sheet-layer" data-v42-follow-sheet>'+
   '<button type="button" class="v28-sheet-backdrop" data-v42-close-follow-sheet aria-label="Cerrar"></button>'+
   '<section class="v28-sheet v42-follow-sheet" role="dialog" aria-modal="true" aria-label="Opciones de '+esc(t.name)+'" onclick="event.stopPropagation()">'+
     '<div class="v28-sheet-team"><span class="v28-logo big"><img src="'+esc(logoUrl(t.name))+'" alt="'+esc(t.name)+'"></span><strong>'+esc(t.name)+'</strong></div>'+
     '<div class="v28-divider"></div>'+
     '<button type="button" class="v28-sheet-action '+(fav?'selected':'')+'" data-v42-favorite-team>'+starIcon()+'<span>Equipo favorito</span></button>'+
     '<button type="button" class="v28-sheet-action" data-v42-unfollow-team><b>−</b><span>Dejar de seguir</span></button>'+
   '</section>'+
  '</div>';
}
function markup(){
 const t=teamData();if(!t)return '<div class="empty-mini">Equipo no disponible.</div>';
 return '<section class="v42-team-page" data-v42-reference="teamDetail"><header class="v42-hero">'+
  '<div class="v42-neon" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>'+
  '<div class="v42-top-actions"><button type="button" class="v42-back" data-v42-back aria-label="Volver">'+backIcon()+'</button><div class="v42-top-right"><button type="button" class="v42-bell" data-v42-bell>'+bellIcon()+'</button><button type="button" class="v42-more" data-v42-share aria-label="Más opciones">'+dotsIcon()+'</button></div></div>'+
  '<img class="v42-team-crest" src="'+esc(logoUrl(t.name))+'" alt="'+esc(t.name)+'"><div class="v42-title"><h1>'+esc(t.name)+'</h1><p>'+esc(t.category)+' · Juventino Rosas, Guanajuato</p></div>'+
  '<div class="v42-actions"><button type="button" class="v42-follow '+(followed()?'active':'')+'" data-v42-follow aria-pressed="'+(followed()?'true':'false')+'">'+(followed()?checkIcon():plusIcon())+'<span>'+(followed()?'Siguiendo':'Seguir')+'</span></button><button type="button" class="v42-compare" data-v42-compare>Comparar</button><button type="button" class="v42-share" data-v42-share aria-label="Compartir">'+shareIcon()+'</button></div>'+
  '<nav class="v42-tabs"><button class="'+(activeTab==='summary'?'active':'')+'" data-v42-tab="summary">Resumen</button><button class="'+(activeTab==='matches'?'active':'')+'" data-v42-tab="matches">Partidos</button><button class="'+(activeTab==='standings'?'active':'')+'" data-v42-tab="standings">Clasificación</button><button class="'+(activeTab==='squad'?'active':'')+'" data-v42-tab="squad">Plantilla</button><button class="'+(activeTab==='stats'?'active':'')+'" data-v42-tab="stats">Estadísticas</button></nav>'+
  '</header>'+body(t)+lowerActionsMarkup(t)+notifySheet(t)+compareSheet(t)+followActionSheet(t)+'</section>';
}
function toast(msg){document.querySelector('.v42-toast')?.remove();const n=document.createElement('div');n.className='v42-toast';n.textContent=msg;document.body.appendChild(n);setTimeout(()=>n.remove(),1500)}
function share(){const t=teamData();const p={title:t?.name||'Liga Juventino',text:'Liga Municipal de Fútbol Juventino Rosas · '+(t?.name||''),url:location.href};if(navigator.share)navigator.share(p).catch(()=>{});else navigator.clipboard?.writeText(location.href).then(()=>toast('Enlace copiado')).catch(()=>{})}
function nav(){/* Global nav active state is owned by V34. */}
function bind(){
 document.querySelector('[data-v42-back]')?.addEventListener('click',()=>history.length>1?history.back():location.hash='#/teams',{once:true});
 const followButton=document.querySelector('[data-v42-follow]');
 if(followButton)followButton.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation();

   /* Si todavía no sigue al equipo, un toque = seguir inmediatamente. */
   if(!followed()){
     if(followTapTimer){clearTimeout(followTapTimer);followTapTimer=0}
     setFollow(true);
     followSheetOpen=false;
     lastFollowTap=0;
     render();
     return;
   }

   /* Si ya está en "Siguiendo":
      - un toque = dejar de seguir y volver al botón blanco + Seguir;
      - doble toque rápido = abrir la hoja inferior sin dejar de seguir.
      Se espera sólo 330 ms para distinguir un segundo toque. */
   const now=Date.now();
   if(lastFollowTap&&now-lastFollowTap<=330){
     if(followTapTimer){clearTimeout(followTapTimer);followTapTimer=0}
     lastFollowTap=0;
     followSheetOpen=true;
     render();
     return;
   }

   lastFollowTap=now;
   if(followTapTimer)clearTimeout(followTapTimer);
   followTapTimer=setTimeout(()=>{
     followTapTimer=0;
     if(lastFollowTap!==now)return;
     lastFollowTap=0;
     if(followed()){
       setFollow(false);
       followSheetOpen=false;
       render();
     }
   },330);
 });
 document.querySelector('[data-v42-close-follow-sheet]')?.addEventListener('click',e=>{e.preventDefault();if(followTapTimer){clearTimeout(followTapTimer);followTapTimer=0}lastFollowTap=0;followSheetOpen=false;render()},{once:true});
 document.querySelector('[data-v42-favorite-team]')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggleFavorite();render()},{once:true});
 document.querySelector('[data-v42-unfollow-team]')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(followTapTimer){clearTimeout(followTapTimer);followTapTimer=0}setFollow(false);followSheetOpen=false;lastFollowTap=0;render()},{once:true});
 document.querySelector('[data-v42-bell]')?.addEventListener('click',()=>{notifyOpen=true;followSheetOpen=false;render()},{once:true});
 document.querySelectorAll('[data-v42-share]').forEach(b=>b.addEventListener('click',share,{once:true}));
 document.querySelectorAll('[data-v42-compare]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();followSheetOpen=false;compareOpen=true;compareTarget='';render()},{once:true}));
 document.querySelector('[data-v42-close-notify]')?.addEventListener('click',()=>{notifyOpen=false;render()},{once:true});
 document.querySelector('[data-v42-close-compare]')?.addEventListener('click',()=>{compareOpen=false;compareTarget='';render()},{once:true});
 document.querySelectorAll('[data-v42-close-overlay]').forEach(x=>x.addEventListener('click',()=>{notifyOpen=false;compareOpen=false;followSheetOpen=false;render()},{once:true}));
 const tabsNav=document.querySelector('.v42-tabs');
 if(tabsNav)tabsNav.addEventListener('click',e=>{
   const rect=tabsNav.getBoundingClientRect();
   const x=Math.max(0,Math.min(rect.width-1,e.clientX-rect.left));
   const index=Math.max(0,Math.min(TEAM_TABS.length-1,Math.floor((x/Math.max(1,rect.width))*TEAM_TABS.length)));
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   setTeamTab(TEAM_TABS[index]);
 },true);
 document.querySelectorAll('[data-v42-tab]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setTeamTab(b.dataset.v42Tab)},{once:true}));
 document.querySelectorAll('[data-v42-select-name]').forEach(b=>b.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   const n=b.dataset.v42SelectName||'';
   // V963: touching a team in a selector opens its normal team page.
   // Only the dedicated "Comparar" button can open the comparison dialog.
   if(n&&norm(n)!==norm(selectedName()))openOfficialTeamProfile(n,false);
 },{once:true}));
 document.querySelectorAll('[data-v42-compare-name]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();compareTarget=b.dataset.v42CompareName;render()},{once:true}));
 document.querySelector('[data-v42-compare-again]')?.addEventListener('click',()=>{compareTarget='';render()},{once:true});
 document.querySelectorAll('[data-v42-player]').forEach(b=>b.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   const t=teamData();
   const p={name:b.dataset.v42Player||'',team:b.dataset.v66PlayerTeam||t?.name||'',cat:String(b.dataset.v66CatId||t?.catId||''),category:t?.category||''};
   try{
     localStorage.setItem('v379-player-profile',JSON.stringify(p));
     localStorage.setItem('v123-compare-player',JSON.stringify(p));
     localStorage.setItem('v379-player-profile-tab','Resumen');
   }catch(_){}
   if(window.LJR_PLAYER_PROFILE_API?.open){window.LJR_PLAYER_PROFILE_API.open(p);return}
   location.hash='#/playerDetail';
 },{once:true}));
}
async function render(){const active=route()==='teamDetail';document.body.classList.toggle('v42-team-active',active);document.body.classList.toggle('v42-follow-sheet-open',active&&followSheetOpen);if(!active){followSheetOpen=false;lastFollowTap=0;return;}const hashTab=tabFromHash();if(hashTab){activeTab=hashTab;localStorage.setItem('v42-team-tab',hashTab)}await load();if(!db||route()!=='teamDetail')return;if(localStorage.getItem('v42-open-compare')==='1'){compareOpen=true;localStorage.removeItem('v42-open-compare')}const screen=document.querySelector('#screen');if(!screen)return;screen.innerHTML=markup();bind();nav()}
function schedule(){requestAnimationFrame(()=>requestAnimationFrame(render))}

/* V93 — desde tablas, rankings, tarjetas y nombres de equipos vuelve a abrirse
   la ficha completa. No captura navegación inferior ni controles internos V42. */
document.addEventListener('click',async e=>{
 if(['teamDetail','club-store','quizArena','moreLess','moreLessGallery'].includes(route())||e.target.closest?.('.liga-media-modal'))return;
 /* V898 — Pronostica Seis administra por completo los equipos de su popup. */
 if(route()==='predictorSix')return;
 if(route()==='v4-calendar'&&e.target instanceof Element&&e.target.closest('[data-v415-calendar]'))return;

 /* V639 — Buscar en la Liga:
    dentro de la tarjeta V413, los escudos/nombres de equipo son filtros cuando
    está activo "Jugadores". V42 no debe interceptarlos como acceso al perfil
    del equipo antes de que V413 pueda mostrar la plantilla. */
 if(route()==='search'&&e.target instanceof Element&&e.target.closest('#v413-page-design'))return;

 if(!(e.target instanceof Element))return;
 if(e.target.closest('[data-v66-directory="store"],[data-v431-store]'))return;

 /* V145 — Registro/Credencial:
    los nombres y escudos del selector de equipo son controles del formulario,
    NO accesos al perfil ni a “Comparar equipos”. Este listener global V42
    era el que interceptaba el toque antes de que V132 pudiera seleccionar. */
 if(registrationActive()||
    e.target.closest('[data-v132-layer],[data-v132-open],[data-v64-cred-team],.v132-team-picker,.v132-team-row,[data-v126-team-open],[data-v126-team-choice],.v126-team-custom,.v126-team-panel,.v126-team-choice')){
   return;
 }

 /* V107 — no interceptar controles del directorio de Jugadores.
    Los botones de categoría/equipo son filtros, no accesos a Comparar equipos.
    También dejamos que las filas de jugador conserven su acción propia. */
 if(route()==='players'&&e.target.closest('[data-v66-directory="players"]'))return;

 /* V950 — Favorites and entity/compare pickers manage their own selection.
    Never interpret their options as clicks to navigate to Comparar/Team Detail. */
 if(e.defaultPrevented || e.target.closest(
  '[data-v414-player],[data-v414-team],[data-v414-tab],[data-v414-cat],'+
  '[data-v414-star-player],[data-v414-star-team],[data-v414-search],'+
  '.v123-picker-overlay,.v206-picker,.v208-picker,.v944-overlay,'+
  '#v369-team-compare,#v369-team-notify,.v42-overlay,'+
  '[data-v369-team-choice],[data-v369-pick-team]'
 ))return;
 if(e.target.closest('.bottom-nav,[data-v42-reference],[data-v42-close-overlay],input,select,textarea,[data-v66-player-team-filter],[data-v66-player-cat]'))return;
 const initialRoute=route();
 await load();
 // A previous handler may have already navigated while official data loaded.
 if(!db||e.defaultPrevented||route()!==initialRoute||!e.target.isConnected)return;

 const target=e.target;
 let found=null;

 // Si se toca exactamente un escudo o el texto del club, ese equipo tiene prioridad
 // incluso dentro de una fila que también contiene un jugador.
 if(target.matches('img')&&target.alt)found=officialTeamByRaw(target.alt);
 if(!found&&/^(B|STRONG|SPAN|SMALL|P|H1|H2|H3|H4)$/i.test(target.tagName)){
   found=officialTeamByRaw(String(target.textContent||'').trim());
 }

 // Después usa los atributos/tarjetas de equipo conocidos en toda la app.
 if(!found){
   const el=target.closest(TEAM_CLICK_SELECTOR);
   if(el)found=officialTeamFromElement(el);
 }
 if(!found)return;

 e.preventDefault();e.stopPropagation();
 openOfficialTeamProfile(found.name,false);
},true);

window.LJR_TEAM_DETAIL_API={
 openTeam:(name,category)=>{if(category)localStorage.setItem('v62-category',String(category));return openOfficialTeamProfile(name,false)},
 openCompare:(name,category)=>{if(category)localStorage.setItem('v62-category',String(category));return openOfficialTeamProfile(name,true)},
 resolveTeam:raw=>officialTeamByRaw(raw),
 openTab:tab=>setTeamTab(tab),
 getTab:()=>activeTab
};

window.addEventListener('hashchange',schedule);
const screen=document.querySelector('#screen');if(screen)new MutationObserver(()=>{if(route()==='teamDetail'&&!screen.querySelector('[data-v42-reference]'))schedule()}).observe(screen,{childList:true,subtree:false});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
})();