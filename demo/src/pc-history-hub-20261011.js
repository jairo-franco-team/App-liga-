/* Desktop-only Historia & Más hub + statistics/clubs (1392px).
   Never changes the original mobile Historia, routes or styles. */
(function(){
'use strict';
if(window.__LJPC_HISTORY_HUB_20261011__)return;
window.__LJPC_HISTORY_HUB_20261011__=true;
const KEY='ljpc-history-pc-tab';
const BASE='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/';
const CAT={'3':'Primera Fuerza','5':'Intermedia','4':'Segunda Fuerza','2':'Veteranos 35+','1':'Veteranos 50+'};
const MODE=()=>new URLSearchParams(location.search).get('mode')||'';
const pc=()=>!['mobile','apk'].includes(MODE())&&(MODE()==='desktop'||innerWidth>=1024);
const route=()=>String(location.hash||'').replace(/^#\/?/,'').split('?')[0]||'home';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const sections=['equipos','noticias','historia','sobre'];
const subs=['temporadas','clubes','estadisticas','videos','historicos','titulos'];
const state={teamsQuery:'',activeVideo:0,clubCat:'3',clubMetric:'clave'};

const CLUB_METRICS=[
 ['clave','Estadísticas clave'],
 ['goles','Goles'],
 ['ataque','Ataque'],
 ['defensa','Defensa'],
 ['porteria','Portería'],
 ['disciplina','Disciplina']
];

const FALLBACK_STANDINGS={
 '3':[
  [1,'Linces',8,6,0,2,19,8,11,18],
  [2,'San José FC',8,5,1,2,17,10,7,16],
  [3,'Juventus',8,5,1,2,26,14,12,16],
  [4,'Herreras FC',8,4,2,2,15,11,4,14],
  [5,'Hermanos',8,4,1,3,16,12,4,13],
  [6,'Lobos CDG',9,4,1,4,14,15,-1,13],
  [7,'Galácticos de Pozos',8,3,2,3,13,13,0,11],
  [8,'Real DHP',8,3,1,4,11,14,-3,10]
 ],
 '5':[
  [1,'La Canchita Deportes',8,6,1,1,22,9,13,19],
  [2,'La Cuadrilla',8,5,2,1,24,11,13,17],
  [3,'Franco FC',8,5,1,2,18,10,8,16],
  [4,'Promesas FC',8,4,2,2,15,12,3,14],
  [5,'San Antonio Jrs',8,4,1,3,14,13,1,13],
  [6,'Atl. Galeana',8,3,2,3,12,13,-1,11]
 ],
 '4':[
  [1,'Tavera FC',8,6,1,1,35,10,25,19],
  [2,'Célticos',8,5,1,2,25,12,13,16],
  [3,'San Antonio FC',8,5,0,3,21,14,7,15],
  [4,'San Julián',8,4,2,2,16,12,4,14],
  [5,'San Juan FC',8,4,1,3,15,14,1,13]
 ],
 '2':[
  [1,'Deportivo CG',8,6,1,1,20,8,12,19],
  [2,'Dep. Nopalero',8,5,2,1,18,9,9,17],
  [3,'Pozos FC',8,4,2,2,15,11,4,14],
  [4,'América',8,4,1,3,14,13,1,13]
 ],
 '1':[
  [1,'La Esperanza',9,7,0,2,21,8,13,21],
  [2,'Dynamo',10,6,2,2,20,10,10,20],
  [3,'Manchester',10,5,3,2,18,11,7,18],
  [4,'Boavista',10,5,2,3,17,12,5,17],
  [5,'Toros de Cuenda',10,4,3,3,15,13,2,15],
  [6,'PSV',9,4,2,3,16,14,2,14],
  [7,'Huracán',9,3,2,4,13,15,-2,11]
 ]
};

const seasons=[
 ['2025/26','Linces','Primera Fuerza · Torneo actual'],
 ['2024/25','Galácticos de Pozos','Campeón de Campeones · 09 feb 2025'],
 ['2023/24','Linces','Campeón de Liga · Primera Fuerza'],
 ['2022/23','Juventus','Bicampeón · Primera Fuerza'],
 ['2021/22','Juventus','Campeón de Liga · Primera Fuerza'],
 ['2020/21','La Esperanza','Campeón · Veteranos 50+'],
 ['2019/20','Juventus','Campeón de Liga y Copa'],
 ['2018/19','Juventus','Campeón · Primera Fuerza'],
 ['2017/18','Tecos','Campeón Histórico'],
 ['2016/17','Real DHP','Campeón de Liga'],
 ['2015/16','La Esperanza','Campeón de Temporada'],
 ['2014/15','Boavista','Campeón de Campeones · 18 ene 2015'],
 ['2013/14','La Esperanza','Campeón de Liga'],
 ['2012/13','Real Cerrito de Gasca','Campeón Fundacional']
];

const honoursList=[
 {club:'Juventus',titles:6,years:'2018/19, 2019/20, 2021/22, 2022/23, Copa 2024, Campeón de Campeones 2024'},
 {club:'La Esperanza',titles:4,years:'2013/14, 2015/16, 2020/21, Campeón Copa Veteranos 50+ (08 nov 2025)'},
 {club:'Linces',titles:3,years:'2023/24, 2025/26, Líder General Apertura 2026'},
 {club:'Boavista',titles:3,years:'2014/15 Campeón de Campeones, Copa Veteranos, Torneo Invierno'},
 {club:'Galácticos de Pozos',titles:2,years:'2024/25 Campeón de Campeones (09 feb 2025), Torneo Regular'},
 {club:'Deportivo CG',titles:2,years:'Liga y Campeón de Campeones · Veteranos 35+ (19 sep 2026)'},
 {club:'Franco FC',titles:2,years:'Campeón de Liga · Intermedia (10 may 2026), Torneo Copa'},
 {club:'Tavera FC',titles:2,years:'Campeón Segunda Fuerza, Líder Goleador Histórico'},
 {club:'San José FC',titles:1,years:'Campeón Torneo de Copa · Primera Fuerza'},
 {club:'Tecos',titles:1,years:'Campeón Temporada 2017/18'},
 {club:'Real DHP',titles:1,years:'Campeón Temporada 2016/17'},
 {club:'Real Cerrito de Gasca',titles:1,years:'Campeón Temporada 2012/13'}
];

function db(){return window.LJR_OFFICIAL_DATA||window.LJR_OFFICIAL_API?.getData?.()||null;}
function logoUrl(team){
 let v='';
 try{
  v=window.LJR_OFFICIAL_API?.getLogo?.(team)||'';
  if(!v){const e=Object.entries(db()?.team_logos||{}).find(([t])=>norm(t)===norm(team));v=e?.[1]||'';}
  if(typeof v==='object')v=v.app||v.local||v.source||v.url||'';
  v=String(v||'').trim();
  if(/^(?:\.\/)?assets\//.test(v))v=BASE+v.replace(/^\.\//,'');
 }catch(_){v='';}
 const fallbackMap={
  'juventus':'./assets/official-logos/juventus.png',
  'linces':'./assets/official-logos/linces.png',
  'la esperanza':'./assets/official-logos/la-esperanza.png',
  'boavista':'./assets/official-logos/boavista.png',
  'galacticos de pozos':'./assets/teams/galacticos-pozos.webp',
  'galacticos':'./assets/teams/galacticos-pozos.webp',
  'deportivo cg':'./assets/teams/deportivo-cg.webp',
  'lobos cdg':'./assets/official-logos/lobos-cdg.png',
  'real cerrito de gasca':'./assets/teams/deportivo-cg.webp',
  'franco fc':'./assets/official-logos/franco-fc.png',
  'tavera fc':'./assets/official-logos/tavera-fc.png',
  'san jose fc':'./assets/official-logos/san-jose-fc.png',
  'hermanos':'./assets/official-logos/hermanos.png',
  'herreras fc':'./assets/official-logos/herreras-fc.png',
  'napoli':'./assets/official-logos/napoli.png',
  'dynamo':'./assets/official-logos/dynamo.png',
  'manchester':'./assets/official-logos/manchester.png',
  'toros de cuenda':'./assets/official-logos/toros-de-cuenda.png',
  'cuenda':'./assets/official-logos/cuenda.png',
  'psv':'./assets/official-logos/psv.png',
  'pozos fc':'./assets/official-logos/pozos-fc.png',
  'america':'./assets/official-logos/america.png',
  'huracan':'./assets/official-logos/huracan.png',
  'aguilares':'./assets/official-logos/aguilares.png',
  'leyendas fc':'./assets/official-logos/leyendas-fc.png',
  'celticos':'./assets/official-logos/celticos.png',
  'san antonio fc':'./assets/official-logos/san-antonio-fc.png',
  'dep. nopalero':'./assets/official-logos/dep-nopalero.png',
  'san juan fc':'./assets/official-logos/san-juan-fc.png',
  'san jose jrs':'./assets/official-logos/san-jose-jrs.png',
  'san julian':'./assets/official-logos/san-julian.png',
  'la canchita deportes':'./assets/official-logos/la-canchita-deportes.png',
  'la cuadrilla':'./assets/official-logos/la-cuadrilla.png',
  'mazacotes fc':'./assets/official-logos/mazacotes-fc.png'
 };
 return v||fallbackMap[norm(team)]||'./assets/liga-logo.webp';
}
function crest(name,cls='ljpc-uh-crest'){
 return '<img class="'+cls+'" loading="lazy" decoding="async" src="'+esc(logoUrl(teamName(name)))+'" alt="'+esc(teamName(name))+'">';
}
function teamName(s){return String(s||'Club').trim();}
function abbr(name){
 const words=String(name||'').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g,' ').trim().split(/\s+/).filter(Boolean);
 if(!words.length)return 'LJR';
 if(words.length===1)return words[0].slice(0,3).toUpperCase();
 return words.slice(0,3).map(w=>w[0]).join('').toUpperCase();
}

function railArrows(){return '<span class="ljpc-uh-arrows"><button type="button" data-uh-shift="-1" aria-label="Anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m14 6-6 6 6 6"/></svg></button><button type="button" data-uh-shift="1" aria-label="Siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m10 6 6 6-6 6"/></svg></button></span>'}
function currentCategory(){try{const c=sessionStorage.getItem('ljpc-selected-category');return CAT[c]?c:'3'}catch(_){return '3'}}
function categoryPicker(){return '<label class="ljpc-v26-cat">Categoría <select data-uh-category aria-label="Categoría">'+Object.entries(CAT).map(([id,label])=>'<option value="'+id+'"'+(id===currentCategory()?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>'}
function renderSubnavBar(){
 const items=[
  ['temporadas','Temporadas','sub'],
  ['clubes','Estadísticas de clubes','sub'],
  ['estadisticas','Rankings históricos','sub'],
  ['videos','Vídeos','sub'],
  ['historicos','Equipos','sub'],
  ['titulos','Más títulos','sub'],
  ['noticias','Noticias','sec'],
  ['sobre','Sobre','sec']
 ];
 return '<nav class="ljpc-uh-subnav-bar" aria-label="Navegación de Historia y Estadísticas de Clubes">'
  +'<div class="ljpc-uh-bound ljpc-uh-subnav-inner">'
   +items.map(([id,label,kind])=>'<button type="button" class="ljpc-uh-subnav-tab" '+(kind==='sub'?'data-ljpc-h-sub="'+id+'"':'data-ljpc-h-section="'+id+'"')+'>'+esc(label)+'</button>').join('')
  +'</div>'
 +'</nav>';
}

function getClubRowsForCategory(catId){
 const d=db();
 if(catId==='all'){
  const all=[];
  for(const [cid,cname] of Object.entries(CAT)){
   const live=d?.categories?.[cid]?.standings?.[0]?.rows;
   const src=Array.isArray(live)?live:[];
   src.forEach(r=>{if(Array.isArray(r)&&r[1])all.push({row:r,catName:cname});});
  }
  return all;
 }
 const live=d?.categories?.[catId]?.standings?.[0]?.rows;
 const src=Array.isArray(live)?live:[];
 const cname=CAT[catId]||'Primera Fuerza';
 return src.filter(r=>Array.isArray(r)&&r[1]).map(r=>({row:r,catName:cname}));
}

function renderClubesStats(){state.clubCat=currentCategory();
 const colsByMetric={
  clave:[['Partidos jugados',2],['Ganados',3],['Empatados',4],['Perdidos',5],['Goles a favor',6],['Goles en contra',7],['Diferencia de goles',8],['Puntos',9]],
  goles:[['Goles a favor',6],['Goles en contra',7],['Diferencia de goles',8],['Partidos jugados',2],['Puntos',9]],
  ataque:[['Goles anotados',6],['Victorias',3],['Partidos jugados',2],['Diferencia de goles',8],['Puntos',9]],
  defensa:[['Goles recibidos',7],['Partidos jugados',2],['Empates',4],['Derrotas',5],['Puntos',9]],
  porteria:[['Goles recibidos',7],['Partidos jugados',2],['Victorias',3],['Empates',4]],
  disciplina:[['Partidos jugados',2],['Ganados',3],['Empatados',4],['Perdidos',5],['Puntos',9]]
 };
 const cols=colsByMetric[state.clubMetric]||colsByMetric.clave;
 const sortIdx=state.clubMetric==='clave'?9:cols[0][1];
 const asc=state.clubMetric==='defensa'||state.clubMetric==='porteria';
 const items=getClubRowsForCategory(state.clubCat).slice().sort((a,b)=>{
  const va=Number(a.row[sortIdx])||0,vb=Number(b.row[sortIdx])||0;
  if(vb!==va)return (vb-va)*(asc?-1:1);
  return (Number(b.row[8])||0)-(Number(a.row[8])||0);
 });
 const catTabs=Object.entries(CAT);
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page ljpc-uh-club-stats">'
  +'<div class="ljpc-uh-club-head">'
   +'<div>'
    +'<h2 class="ljpc-uh-page-title">Estadísticas de clubes</h2>'
    +'<p class="ljpc-uh-subnote">Rendimiento oficial por club · Liga Juventino Rosas · Guanajuato</p>'
   +'</div>'
   +'<div class="ljpc-uh-club-cats" role="tablist" aria-label="Categorías oficiales">'
    +catTabs.map(([cid,cname])=>'<button type="button" class="ljpc-uh-cat-pill'+(state.clubCat===cid?' is-active':'')+'" data-ljpc-club-cat="'+cid+'">'+esc(cname)+'</button>').join('')
   +'</div>'
  +'</div>'
  +'<div class="ljpc-uh-metric-bar">'
   +'<div class="ljpc-uh-metric-pills" role="tablist" aria-label="Métricas de clubes">'
    +CLUB_METRICS.map(([mid,mlabel])=>'<button type="button" class="ljpc-uh-metric-pill'+(state.clubMetric===mid?' is-active':'')+'" data-ljpc-club-metric="'+mid+'">'+esc(mlabel)+'</button>').join('')
   +'</div>'
  +'</div>'
  +'<div class="ljpc-uh-club-tablebox">'
   +'<table class="ljpc-uh-club-table">'
    +'<thead><tr>'
     +'<th class="is-rank">#</th>'
     +'<th class="is-club">Club</th>'
     +cols.map(([label,idx],i)=>'<th class="'+(idx===sortIdx||i===0?'is-primary':'')+'">'+esc(label)+'</th>').join('')
    +'</tr></thead>'
    +'<tbody>'
     +items.map(({row,catName},idx)=>'<tr data-ljpc-open-team="'+esc(row[1])+'">'
      +'<td class="is-rank">'+String(idx+1).padStart(2,'0')+'</td>'
      +'<td class="is-club">'
       +'<div class="ljpc-uh-club-cell">'
        +crest(row[1],'ljpc-uh-club-crest34')
        +'<div><b>'+esc(row[1])+'</b><small>'+esc(catName)+' · ('+esc(abbr(row[1]))+')</small></div>'
       +'</div>'
      +'</td>'
      +cols.map(([,cidx],i)=>'<td class="'+(cidx===sortIdx||i===0?'is-primary':'')+'">'+esc(row[cidx]??'0')+'</td>').join('')
     +'</tr>').join('')
    +'</tbody>'
   +'</table>'
  +'</div>'
 +'</div>';
}

function renderTemporadas(){
 const topSeasons=seasons;
 const h2hPairs=[
  ['Juventus','Boavista'],['Linces','San José FC'],['La Esperanza','Dynamo'],['Tavera FC','Célticos']
 ];
 const classicVids=[
  ['19 sep 2026','02:13','Gran Final Veteranos 35+: Deportivo CG campeón','./deportiva-sur-partido.jpg','video'],
  ['09 feb 2025','01:48','Galácticos de Pozos conquista el Campeón de Campeones','./assets/moments/moments-original-a.png','video'],
  ['08 nov 2025','03:05','La Esperanza levanta la Copa en Veteranos 50+','./assets/moments/moments-original-b.png','video']
 ];
 return '<div class="ljpc-uh-seasons-bar" role="region" aria-label="Temporadas históricas">'
  +'<div class="ljpc-uh-bound ljpc-uh-seasons-inner">'
   +'<button type="button" class="ljpc-uh-featured-pill is-active" data-ljpc-h-sub="temporadas"><span class="ljpc-uh-star">★</span><b>Destacados</b></button>'
   +'<div class="ljpc-uh-season-rail" data-uh-rail>'
    +topSeasons.map(([yr,club])=>'<button type="button" class="ljpc-uh-season-chip" data-uh-season="'+esc(yr)+'" title="Campeón '+esc(yr)+': '+esc(club)+'">'+crest(club,'ljpc-uh-chip-crest')+'<small>Ganador</small><strong>'+esc(yr)+'</strong></button>').join('')
   +'</div>'
   +'<span class="ljpc-uh-season-controls">'+railArrows()+'<button type="button" class="ljpc-uh-all-seasons-btn" data-uh-all-seasons>Todas las temporadas</button></span>'
  +'</div>'
 +'</div>'
 +'<div class="ljpc-uh-bound" data-uh-season-detail hidden></div>'+'<div class="ljpc-uh-bound ljpc-uh-two-col">'
  +'<div class="ljpc-uh-main-col">'
   +'<article class="ljpc-uh-hero-card" data-ds-route="video">'
    +'<img src="./assets/home-players-user.png" alt="Historia de la Liga Juventino Rosas" loading="eager">'
    +'<div class="ljpc-uh-hero-overlay">'
     +'<span class="ljpc-uh-badge">En portada</span>'
     +'<h2>Historia, campeones y grandes finales de la Liga Juventino Rosas</h2>'
     +'<div class="ljpc-uh-hero-sub"><span>⚽ Archivo oficial desde 2012 · Las 5 categorías municipales</span></div>'
    +'</div>'
   +'</article>'
   +'<section class="ljpc-uh-white-card">'
    +'<div class="ljpc-uh-card-head"><h3>Comparar estadísticas de club</h3>'+railArrows()+'<button type="button" class="ljpc-uh-text-link" data-ljpc-h-sub="clubes">Tabla completa de clubes ›</button></div>'
    +'<div class="ljpc-uh-h2h-grid" data-uh-rail>'
     +h2hPairs.map(([a,b])=>'<button type="button" class="ljpc-uh-h2h-item" data-ds-route="compareTeams">'
      +'<span class="ljpc-uh-h2h-tag">Enfrentamiento directo</span>'
      +'<div class="ljpc-uh-h2h-clubs">'
       +'<div>'+crest(a)+'<b>'+esc(a)+'</b></div>'
       +'<em>vs</em>'
       +'<div>'+crest(b)+'<b>'+esc(b)+'</b></div>'
      +'</div>'
     +'</button>').join('')
    +'</div>'
   +'</section>'
   +'<section class="ljpc-uh-white-card">'
    +'<div class="ljpc-uh-card-head"><h3>Clásicos en vídeo</h3>'+railArrows()+'<button type="button" class="ljpc-uh-text-link" data-ljpc-h-sub="videos">Ver más ›</button></div>'
    +'<div class="ljpc-uh-vid3-grid" data-uh-rail>'
     +classicVids.map(([dt,dur,title,img,rt])=>'<article class="ljpc-uh-vid-card" data-ds-route="'+rt+'">'
      +'<div class="ljpc-uh-vid-thumb"><img src="'+img+'" alt="" loading="lazy"><span>'+dur+' ▶</span></div>'
      +'<div class="ljpc-uh-vid-body"><small>'+esc(dt)+'</small><h4>'+esc(title)+'</h4></div>'
     +'</article>').join('')
    +'</div>'
   +'</section>'
  +'</div>'
  +'<aside class="ljpc-uh-side-col">'
   +'<section class="ljpc-uh-white-card">'
    +'<div class="ljpc-uh-card-head"><h3>Estadísticas históricas</h3></div>'
    +'<p class="ljpc-uh-side-sub">Más títulos</p>'
    +'<div class="ljpc-uh-side-list">'
     +honoursList.slice(0,5).map((item,idx)=>'<div class="ljpc-uh-side-row">'
      +'<span class="ljpc-uh-rank">'+(idx+1)+'</span>'
      +crest(item.club,'ljpc-uh-mini-crest')
      +'<div class="ljpc-uh-side-name"><b>'+esc(item.club)+'</b><small>Liga Juventino Rosas</small></div>'
      +'<strong class="ljpc-uh-side-val">'+item.titles+'</strong>'
     +'</div>').join('')
    +'</div>'
    +'<button type="button" class="ljpc-uh-outline-btn" data-ljpc-h-sub="clubes">Ver estadísticas de clubes</button>'
   +'</section>'
   +'<section class="ljpc-uh-white-card">'
    +'<div class="ljpc-uh-card-head"><h3>Libro de estadísticas</h3></div>'
    +'<div class="ljpc-uh-book-banner"><img src="./deportiva-sur-partido.jpg" alt="" loading="lazy"><span>ARCHIVO OFICIAL<br>LIGA JUVENTINO ROSAS</span></div>'
    +'<div class="ljpc-uh-book-links">'
     +'<button type="button" data-ljpc-h-sub="clubes">Estadísticas de clubes oficiales ↗</button>'
     +'<button type="button" data-ljpc-h-sub="titulos">Campeones y finales históricas ↗</button>'
     +'<button type="button" data-ds-route="pc-data">Récords y centro de datos ↗</button>'
    +'</div>'
   +'</section>'
  +'</aside>'
 +'</div>';
}

function renderEstadisticas(){
 const live=getClubRowsForCategory(currentCategory()),players=[];
 for(const [cid,c] of Object.entries(db()?.categories||{})){if(cid!==currentCategory())continue;
  for(const r of c.scorers?.[0]?.rows||[])if(Array.isArray(r)&&r[1]&&r[2]&&r[3]!==''&&Number.isFinite(Number(r[3]))&&!/goles en temporada/i.test(r[2]))players.push([r[1],r[2],Number(r[3]),cid]);
 }
 const rank=(index)=>live.filter(x=>x.row[index]!=null&&x.row[index]!==''&&Number.isFinite(Number(x.row[index]))).map(x=>[x.row[1],x.catName,Number(x.row[index])]).sort((a,b)=>b[2]-a[2]);
 const teamCards=[
  {title:'Más títulos · archivo general',rows:honoursList.map(x=>[x.club,'Sin desglose por categoría',x.titles]),target:'titulos'},
  {title:'Más partidos · temporada',rows:rank(2),target:'clubes'},
  {title:'Más goles · temporada',rows:rank(6),target:'clubes'},
  {title:'Más victorias · temporada',rows:rank(3),target:'clubes'},
  {title:'Más puntos · temporada',rows:rank(9),target:'clubes'}
 ];
 const score=players.sort((a,b)=>b[2]-a[2]);
 const categoryRecord=db()?.categories?.[currentCategory()]||{};
 const usage=Object.values(categoryRecord.player_usage||{}).filter(p=>p?.name&&p.team&&p.cedulas!=null&&String(p.cedulas).trim()!==''&&Number.isFinite(Number(p.cedulas))).map(p=>[p.name,p.team,Number(p.cedulas)]).sort((a,b)=>b[2]-a[2]);
 const cardRows=type=>(categoryRecord.cards?.[0]?.rows||[]).filter(r=>Array.isArray(r)&&norm(r[0]).includes(type)&&r[1]&&r[2]&&r[3]!=null&&String(r[3]).trim()!==''&&Number.isFinite(Number(r[3]))).map(r=>[r[1],r[2],Number(r[3])]).sort((a,b)=>b[2]-a[2]);
 const playerCards=[{title:'Máximos goleadores',rows:score},{title:'Cédulas registradas',rows:usage},{title:'Tarjetas amarillas',rows:cardRows('amar')},{title:'Tarjetas rojas',rows:cardRows('roja')}];
 const renderCard=(card,player)=>'<article class="ljpc-uh-rank-card"><header class="ljpc-uh-rank-head"><small>'+esc(card.title)+'</small>'+
 (card.rows.length?'<div class="ljpc-uh-rank-top1"><span>1</span>'+crest(player?card.rows[0][1]:card.rows[0][0],'ljpc-uh-rank-top1-crest')+'<div class="ljpc-uh-rank-top1-info"><b>'+esc(card.rows[0][0])+'</b><span>'+esc(card.rows[0][1])+'</span></div><strong>'+esc(card.rows[0][2])+'</strong></div>':'')+'</header>'+
 '<div class="ljpc-uh-rank-body">'+(card.rows.length?card.rows.slice(1,6).map((r,i)=>'<div class="ljpc-uh-rank-row"><span class="ljpc-uh-rank-num">'+(i+2)+'</span>'+crest(player?r[1]:r[0],'ljpc-uh-rank-mini')+'<div class="ljpc-uh-rank-txt"><b>'+esc(r[0])+'</b><small>'+esc(r[1])+'</small></div><strong>'+esc(r[2])+'</strong></div>').join(''):'<p>Sin datos publicados.</p>')+
 '<button type="button" class="ljpc-uh-rank-more" '+(player?'data-uh-player-stats':'data-ljpc-h-sub="'+card.target+'"')+'>Mostrar más ›</button></div></article>';
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page"><h2 class="ljpc-uh-page-title">Rankings y estadísticas históricas</h2>'+categoryPicker()+'<p class="ljpc-uh-subnote">Palmarés del archivo existente y estadísticas de la temporada publicada. No equivalen a un registro histórico completo.</p>'+
 '<section class="ljpc-uh-stat-block"><div class="ljpc-uh-card-head"><h3 class="ljpc-uh-sec-title">Estadísticas de equipo</h3>'+railArrows()+'</div><div class="ljpc-uh-rank-grid4" data-uh-rail>'+teamCards.map(c=>renderCard(c,false)).join('')+'</div></section>'+
 '<section class="ljpc-uh-stat-block"><div class="ljpc-uh-card-head"><h3 class="ljpc-uh-sec-title">Estadísticas de jugador</h3>'+railArrows()+'</div><div class="ljpc-uh-rank-grid4" data-uh-rail>'+playerCards.map(c=>renderCard(c,true)).join('')+'</div></section></div>';
}
function renderVideos(){
 const playlist=[
  {title:'Resumen y mejores jugadas de la jornada · Liga Juventino Rosas',time:'hace 4 horas',desc:'Revive las mejores acciones, goles y atajadas en los campos de Juventino Rosas.',img:'./deportiva-sur-partido.jpg',dur:'03:42'},
  {title:'Gran Final Veteranos 35+: Ambiente y coronación en el empastado',time:'hace 2 días',desc:'Cobertura especial de la gran final con las aficiones de Juventino Rosas.',img:'./assets/home-players-user.png',dur:'04:15'},
  {title:'Goles destacados de Primera Fuerza e Intermedia',time:'hace 5 días',desc:'Selección de goles verificados en las cédulas arbitrales de la jornada.',img:'./assets/moments/moments-original-a.png',dur:'02:50'}
 ];
 const cur=playlist[state.activeVideo]||playlist[0];
 const rails=[
  {title:'Clásicos',items:[
   ['18 ene 2025','03:55','Boavista Campeón de Campeones · Archivo histórico','./assets/moments/moments-original-a.png'],
   ['09 feb 2025','02:40','Galácticos de Pozos levanta el título en definición histórica','./assets/moments/moments-original-b.png'],
   ['08 nov 2025','03:18','La Esperanza conquista el campeonato de Veteranos 50+','./deportiva-sur-partido.jpg']
  ]},
  {title:'Finales',items:[
   ['19 sep 2026','04:12','Final Veteranos 35+: Deportivo CG se proclama campeón','./assets/home-players-user.png'],
   ['15 mar 2026','03:30','Final Primera Fuerza: Linces levanta el trofeo municipal','./deportiva-sur-partido.jpg'],
   ['10 may 2026','02:58','Final Intermedia: Franco FC campeón de temporada','./assets/moments/moments-original-a.png']
  ]},
  {title:'Leyendas y protagonistas',items:[
   ['25 oct 2026','02:22','Líderes de goleo y figuras de la Jornada 8','./assets/moments/moments-original-b.png'],
   ['24 oct 2026','01:55','Atajadas y momentos defensivos de la semana','./deportiva-sur-partido.jpg'],
   ['18 oct 2026','03:04','La afición y el ambiente familiar en Juventino Rosas','./assets/home-players-user.png']
  ]}
 ];
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page">'
  +'<h2 class="ljpc-uh-page-title">Vídeos</h2><h3 class="ljpc-uh-sec-title">Destacados</h3>'
  +'<div class="ljpc-uh-video-stage">'
   +'<div class="ljpc-uh-video-main" data-ds-route="video">'
    +'<div class="ljpc-uh-video-screen">'
     +'<img src="'+cur.img+'" alt="">'
     +'<span class="ljpc-uh-play-circle">▶</span>'
    +'</div>'
    +'<div class="ljpc-uh-video-meta">'
     +'<h2>'+esc(cur.title)+'</h2>'
     +'<small>'+esc(cur.time)+'</small>'
     +'<p>'+esc(cur.desc)+'</p>'
    +'</div>'
   +'</div>'
   +'<div class="ljpc-uh-video-playlist">'
    +playlist.map((v,idx)=>'<button type="button" class="ljpc-uh-plist-item'+(idx===state.activeVideo?' is-active':'')+'" data-ljpc-vid-idx="'+idx+'">'
     +'<div class="ljpc-uh-plist-thumb"><img src="'+v.img+'" alt=""><span>'+(idx===state.activeVideo?'▶ SELECCIONADO':v.dur)+'</span></div>'
     +'<div class="ljpc-uh-plist-txt"><b>'+esc(v.title)+'</b><small>'+esc(v.time)+'</small></div>'
    +'</button>').join('')
   +'</div>'
  +'</div>'
  +rails.map(r=>'<section class="ljpc-uh-vrail-sec">'
   +'<div class="ljpc-uh-card-head"><h3 class="ljpc-uh-sec-title">'+esc(r.title)+'</h3>'+railArrows()+'</div>'
   +'<div class="ljpc-uh-vid3-grid">'
    +r.items.map(([dt,dur,t,img])=>'<article class="ljpc-uh-vid-card" data-ds-route="video">'
     +'<div class="ljpc-uh-vid-thumb"><img src="'+img+'" alt="" loading="lazy"><span>'+dur+' ▶</span></div>'
     +'<div class="ljpc-uh-vid-body"><small>'+esc(dt)+'</small><h4>'+esc(t)+'</h4></div>'
    +'</article>').join('')
   +'</div>'
  +'</section>').join('')
 +'</div>';
}

function collectTeamsByCategory(){
 const d=db(),byCat=new Map(),all=new Map();
 for(const [cid,cname] of Object.entries(CAT)){
  const c=d?.categories?.[cid];
  const list=[];
  const seen=new Set();
  const add=n=>{
   n=String(n||'').trim();if(!n)return;
   const k=norm(n);
   if(!seen.has(k)){seen.add(k);list.push(n);}
   if(!all.has(k))all.set(k,{name:n,cat:cname});
  };
  for(const g of c?.standings||[])for(const r of g.rows||[])if(Array.isArray(r))add(r[1]);
  for(const g of c?.fixtures||[])for(const r of g.rows||[])if(Array.isArray(r)){add(r[2]);add(r[6]);}
  for(const t of Object.keys(c?.rosters||{}))add(t);
  // The directory reflects registered clubs only.
  byCat.set(cname,list.sort((a,b)=>a.localeCompare(b,'es')));
 }
 return {byCat,all:[...all.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'))};
}
function renderEquipos(){
 const {byCat,all}=collectTeamsByCategory();
 const q=norm(state.teamsQuery);
 const selected=CAT[currentCategory()];const clubs=byCat.get(selected)||[];const filtered=clubs.filter(name=>!q||norm(name).includes(q)||norm(selected).includes(q)).map(name=>({name,cat:selected}));
 const byLetter=new Map();
 filtered.forEach(item=>{
  const ch=item.name[0]?.toUpperCase()||'#';
  if(!byLetter.has(ch))byLetter.set(ch,[]);
  byLetter.get(ch).push(item);
 });
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page">'
  +'<div class="ljpc-uh-teams-header">'
   +'<div><h2 class="ljpc-uh-page-title">Equipos</h2><p class="ljpc-uh-subnote">Clubes oficiales registrados en la categoría seleccionada.</p>'+categoryPicker()+'</div>'
   +'<div class="ljpc-uh-search-box"><input type="search" data-ljpc-h-team-search placeholder="Buscar" value="'+esc(state.teamsQuery)+'" aria-label="Buscar equipo"></div>'
  +'</div>'
  +(!q?[...byCat.entries()].map(([cname,clubs])=>clubs.length?'<section class="ljpc-uh-cat-group">'
   +'<h3 class="ljpc-uh-cat-heading">'+esc(cname)+'</h3>'
   +'<div class="ljpc-uh-grid10">'
    +clubs.map(n=>'<button type="button" class="ljpc-uh-club10" data-ljpc-open-team="'+esc(n)+'">'
     +crest(n,'ljpc-uh-crest56')
     +'<b>'+esc(n)+'</b>'
     +'<small>('+esc(abbr(n))+')</small>'
    +'</button>').join('')
   +'</div>'
  +'</section>':'').join(''):'')
  +'<section class="ljpc-uh-az-section">'
   +'<h3 class="ljpc-uh-cat-heading">Directorio Alfabético A–Z ('+filtered.length+' clubes)</h3>'
   +([...byLetter.entries()].map(([letter,items])=>'<div class="ljpc-uh-letter-block">'
    +'<h4>'+esc(letter)+'</h4>'
    +'<div class="ljpc-uh-grid10">'
     +items.map(x=>'<button type="button" class="ljpc-uh-club10" data-ljpc-open-team="'+esc(x.name)+'">'
      +crest(x.name,'ljpc-uh-crest56')
      +'<b>'+esc(x.name)+'</b>'
      +'<small>('+esc(abbr(x.name))+')</small>'
     +'</button>').join('')
    +'</div>'
   +'</div>').join('')||'<p class="ljpc-h-note">No se encontraron clubes con ese nombre.</p>')
  +'</section>'
 +'</div>';
}

function renderTitulos(){
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page">'
  +'<h2 class="ljpc-uh-page-title">Más títulos</h2>'
  +'<div class="ljpc-uh-honours-card">'
   +honoursList.map((item,i)=>'<details class="ljpc-uh-honour-row"'+(false?' open':'')+'>'
    +'<summary>'
     +'<span class="ljpc-uh-chevron" aria-hidden="true">⌄</span>'
     +crest(item.club,'ljpc-uh-honour-crest')
     +'<b class="ljpc-uh-honour-name">'+esc(item.club)+'</b>'
     +'<span class="ljpc-uh-honour-count"><strong>'+item.titles+'</strong><i aria-hidden="true">🏆</i></span>'
    +'</summary>'
    +'<div class="ljpc-uh-honour-detail"><strong>Palmarés registrado:</strong> '+esc(item.years)+'</div>'
   +'</details>').join('')
  +'</div>'
 +'</div>';
}

function renderNoticias(){
 const rows=[
  {leadLeft:true,
   lead:['Jornada vibrante en la Liga Juventino Rosas: Linces y La Esperanza lideran sus categorías','./deportiva-sur-partido.jpg','competition'],
   cards:[
    ['Tabla de goleo al día: Alan Manuel Noria y J. Carmen Subías encabezan las redes','./assets/home-players-user.png','pc-scorers'],
    ['Reporte de cédulas arbitrales: consulta los resultados verificados de las 5 categorías','./assets/moments/moments-original-a.png','cedulas']
   ]},
  {leadLeft:false,
   lead:['Veteranos 35+ y 50+: resultados oficiales, goleadores y próximos encuentros programados','./assets/home-players-user.png','pc-fixtures'],
   cards:[
    ['Plantillas y registros: más de 1,360 jugadores activos con credencial digital en la liga','./assets/moments/moments-original-b.png','teams'],
    ['Guía de campos y clima en tiempo real para la próxima jornada dominical','./deportiva-sur-partido.jpg','weatherFields']
   ]},
  {leadLeft:true,
   lead:['Simulador interactivo de clasificación y cuadro de liguilla disponible en versión PC','./assets/moments/moments-original-a.png','pc-standings'],
   cards:[
    ['Gaming Liga Juventino: participa en Fantasy, Quiniela, Quiz Arena y Pronostica Seis','./assets/moments/moments-original-b.png','predictorSix'],
    ['Reglamento oficial 2026-2027 y comunicados del tribunal disciplinario','./deportiva-sur-partido.jpg','rulebook']
   ]}
 ];
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page">'
  +'<h2 class="ljpc-uh-page-title">Noticias</h2>'
  +'<div class="ljpc-uh-bento-stack">'
   +rows.map(r=>{
    const leadHtml='<article class="ljpc-uh-bento-lead" data-ds-route="'+r.lead[2]+'">'
     +'<img src="'+r.lead[1]+'" alt="" loading="lazy">'
     +'<div class="ljpc-uh-bento-lead-txt"><h3>'+esc(r.lead[0])+'</h3></div>'
    +'</article>';
    const sideHtml=r.cards.map(c=>'<article class="ljpc-uh-bento-card" data-ds-route="'+c[2]+'">'
     +'<div class="ljpc-uh-bento-img"><img src="'+c[1]+'" alt="" loading="lazy"></div>'
     +'<div class="ljpc-uh-bento-body"><h4>'+esc(c[0])+'</h4></div>'
    +'</article>').join('');
    return '<div class="ljpc-uh-bento-row">'+(r.leadLeft?leadHtml+sideHtml:sideHtml+leadHtml)+'</div>';
   }).join('')
  +'</div>'
 +'</div>';
}

function renderSobre(){
 const cards=[
  ['Guía de campos y sedes oficiales','./deportiva-sur-partido.jpg','venues'],
  ['Reglamento oficial 2026-2027','./assets/moments/moments-original-a.png','rulebook'],
  ['Historia y archivo de campeones','./assets/home-players-user.png','history'],
  ['Calendario y rol de juegos','./assets/moments/moments-original-b.png','pc-fixtures'],
  ['Centro de datos y estadísticas','./deportiva-sur-partido.jpg','pc-data'],
  ['Cédulas arbitrales verificadas','./assets/home-players-user.png','cedulas'],
  ['Liga TV y momentos destacados','./assets/moments/moments-original-a.png','video'],
  ['Noticias y avisos oficiales','./assets/moments/moments-original-b.png','news']
 ];
 return '<div class="ljpc-uh-bound ljpc-uh-pad-page">'
  +'<h2 class="ljpc-uh-page-title">Sobre</h2>'
  +'<div class="ljpc-uh-about-grid2">'
   +cards.map(([title,img,rt])=>'<button type="button" class="ljpc-uh-about-card" data-ds-route="'+rt+'">'
    +'<img src="'+img+'" alt="" loading="lazy">'
    +'<span><b>'+esc(title)+'</b></span>'
   +'</button>').join('')
  +'</div>'
 +'</div>';
}

function markup(){
 return '<section id="ljpc-pc-history-hub" class="ljpc-h-hub" aria-label="Historia y secciones de la liga en PC">'
  +renderSubnavBar()
  +'<section class="ljpc-h-section" data-ljpc-h-panel="equipos" hidden>'+renderEquipos()+'</section>'
  +'<section class="ljpc-h-section" data-ljpc-h-panel="noticias" hidden>'+renderNoticias()+'</section>'
  +'<section class="ljpc-h-section" data-ljpc-h-panel="historia">'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="temporadas">'+renderTemporadas()+'</div>'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="clubes" hidden>'+renderClubesStats()+'</div>'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="estadisticas" hidden>'+renderEstadisticas()+'</div>'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="videos" hidden>'+renderVideos()+'</div>'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="historicos" hidden>'+renderEquipos()+'</div>'
   +'<div class="ljpc-h-subpanel" data-ljpc-h-subpanel="titulos" hidden>'+renderTitulos()+'</div>'
  +'</section>'
  +'<section class="ljpc-h-section" data-ljpc-h-panel="sobre" hidden>'+renderSobre()+'</section>'
 +'</section>';
}

function saved(){try{return sessionStorage.getItem(KEY)||'temporadas'}catch(_){return 'temporadas'}}
function choose(name){
 if(!pc()||!['history','teams','news','about'].includes(route()))return;
 const hub=document.getElementById('ljpc-pc-history-hub');if(!hub)return;
 const inSub=subs.includes(name),main=inSub?'historia':sections.includes(name)?name:'historia';
 const sub=inSub?name:'temporadas';
 document.getElementById('screen')?.classList?.toggle?.('ljpc-h-show-other',true);
 hub.querySelectorAll('[data-ljpc-h-section]').forEach(el=>{
  const active=el.dataset.ljpcHSection===main&&!inSub;el.classList.toggle('active',active);el.setAttribute('aria-selected',String(active));
 });
 hub.querySelectorAll('[data-ljpc-h-panel]').forEach(el=>{el.hidden=el.dataset.ljpcHPanel!==main});
 hub.querySelectorAll('[data-ljpc-h-sub]').forEach(el=>{
  const active=main==='historia'&&el.dataset.ljpcHSub===sub;el.classList.toggle('active',active);el.setAttribute('aria-selected',String(active));
 });
 hub.querySelectorAll('[data-ljpc-h-subpanel]').forEach(el=>{el.hidden=el.dataset.ljpcHSubpanel!==sub});
 if(route()==='history'){try{sessionStorage.setItem(KEY,name)}catch(_){}}
}

const openHonours=new Set();
function restoreHonours(hub){hub?.querySelectorAll('.ljpc-uh-honour-row').forEach((el,i)=>{el.open=openHonours.has(i)})}
function mount(){
 const screen=document.getElementById('screen');
 if(!screen||!pc())return;
 const r=route();
 if(!['history','teams','news','about'].includes(r)){
  screen.classList.remove('ljpc-h-show-other');
  screen.querySelector(':scope > #ljpc-pc-history-hub')?.remove();
  return;
 }
 if(!screen.querySelector(':scope > #ljpc-pc-history-hub')){
  screen.insertAdjacentHTML('afterbegin',markup());
  restoreHonours(screen.querySelector(':scope > #ljpc-pc-history-hub'));
 }
 if(r==='teams')choose('equipos');
 else if(r==='news')choose('noticias');
 else if(r==='about')choose('sobre');
 else choose(saved());
}

function repaintHub(){
 const hub=document.getElementById('ljpc-pc-history-hub');
 if(!hub||!pc()||!['history','teams','news','about'].includes(route()))return;
 const r=route();
 const cur=r==='teams'?'equipos':r==='news'?'noticias':r==='about'?'sobre':saved();
 hub.outerHTML=markup();
 choose(cur);restoreHonours(document.getElementById('ljpc-pc-history-hub'));
}

let pending=false;
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mount()})}
// Own the history disclosure before legacy document-level summary handlers.
window.addEventListener('click',e=>{
 if(!pc()||!['history','teams','news','about'].includes(route())||!(e.target instanceof Element))return;
 const honour=e.target.closest('#ljpc-pc-history-hub .ljpc-uh-honour-row summary');if(honour){e.preventDefault();e.stopImmediatePropagation();const row=honour.parentElement;const i=[...document.querySelectorAll('#ljpc-pc-history-hub .ljpc-uh-honour-row')].indexOf(row);row.open=!row.open;if(row.open)openHonours.add(i);else openHonours.delete(i);return;}
},true);
document.addEventListener('click',e=>{
 if(!pc()||!['history','teams','news','about'].includes(route())||!(e.target instanceof Element))return;

 const clubCatBtn=e.target.closest('#ljpc-pc-history-hub [data-ljpc-club-cat]');
 if(clubCatBtn){
  e.preventDefault();
  state.clubCat=clubCatBtn.dataset.ljpcClubCat||'3';try{sessionStorage.setItem('ljpc-selected-category',state.clubCat)}catch(_){}
  repaintHub();
  return;
 }
 const clubMetricBtn=e.target.closest('#ljpc-pc-history-hub [data-ljpc-club-metric]');
 if(clubMetricBtn){
  e.preventDefault();
  state.clubMetric=clubMetricBtn.dataset.ljpcClubMetric||'clave';
  repaintHub();
  return;
 }
 const vidBtn=e.target.closest('#ljpc-pc-history-hub [data-ljpc-vid-idx]');
 if(vidBtn){
  e.preventDefault();
  state.activeVideo=Number(vidBtn.dataset.ljpcVidIdx)||0;
  repaintHub();
  return;
 }
 const teamBtn=e.target.closest('#ljpc-pc-history-hub [data-ljpc-open-team]');
 if(teamBtn){
  e.preventDefault();
  const t=teamBtn.dataset.ljpcOpenTeam;
  try{if(typeof window.LJR_OFFICIAL_API?.openTeam==='function'){window.LJR_OFFICIAL_API.openTeam(t);return;}localStorage.setItem('v62-team-name',t);}catch(_){}
  location.hash='#/teamDetail';
  return;
 }
 const routeBtn=e.target.closest('#ljpc-pc-history-hub [data-ds-route]');
 if(routeBtn){
  e.preventDefault();
  location.hash='#/'+routeBtn.dataset.dsRoute;
  return;
 }
 const shift=e.target.closest('#ljpc-pc-history-hub [data-uh-shift]');
 if(shift){e.preventDefault();const region=shift.closest('.ljpc-uh-stat-block,.ljpc-uh-white-card,.ljpc-uh-vrail-sec,.ljpc-uh-seasons-inner');const rail=region?.querySelector('[data-uh-rail]');if(rail)rail.scrollBy({left:Number(shift.dataset.uhShift)*Math.max(120,rail.clientWidth*.78),behavior:'smooth'});return;}
 const season=e.target.closest('#ljpc-pc-history-hub [data-uh-season],#ljpc-pc-history-hub [data-uh-all-seasons]');
 if(season){e.preventDefault();const box=document.querySelector('[data-uh-season-detail]');if(box){const rows=season.hasAttribute('data-uh-all-seasons')?seasons:seasons.filter(x=>x[0]===season.dataset.uhSeason);box.hidden=false;box.innerHTML='<div class="ljpc-uh-white-card"><h3>Temporadas del archivo</h3>'+rows.map(([yr,club,detail])=>'<p><b>'+esc(yr)+'</b> · '+esc(club)+' — '+esc(detail)+'</p>').join('')+'</div>';}return;}
 if(e.target.closest('#ljpc-pc-history-hub [data-uh-player-stats]')){e.preventDefault();try{sessionStorage.setItem('ljpc-pending-data-view','player')}catch(_){}location.hash='#/pc-data';window.dispatchEvent(new CustomEvent('ljpc:pc-data-view',{detail:{view:'player'}}));return;}
 const tab=e.target.closest('#ljpc-pc-history-hub [data-ljpc-h-section],#ljpc-pc-history-hub [data-ljpc-h-sub]');
 if(!tab)return;
 e.preventDefault();choose(tab.dataset.ljpcHSection||tab.dataset.ljpcHSub);
},true);
document.addEventListener('change',e=>{if(!pc()||!e.target?.matches?.('[data-uh-category]')||!CAT[e.target.value])return;try{sessionStorage.setItem('ljpc-selected-category',e.target.value)}catch(_){}state.clubCat=e.target.value;repaintHub();});
document.addEventListener('input',e=>{
 if(!pc()||!['history','teams','news','about'].includes(route()))return;
 if(e.target?.matches?.('[data-ljpc-h-team-search]')){
  const pos=e.target.selectionStart;
  state.teamsQuery=e.target.value;
  const r=route();
  const cur=r==='teams'?'equipos':saved();
  const hub=document.getElementById('ljpc-pc-history-hub');
  if(hub){
   hub.querySelectorAll('[data-ljpc-h-panel="equipos"],[data-ljpc-h-subpanel="historicos"]').forEach(p=>{p.innerHTML=renderEquipos();});
   const input=[...hub.querySelectorAll('[data-ljpc-h-team-search]')].find(x=>!x.closest('[hidden]'));
   if(input&&!input.closest('[hidden]')){input.focus();try{input.setSelectionRange(pos,pos);}catch(_){}}
  }
  choose(cur);
 }
});
window.addEventListener('ljpc:history-select',e=>{if(pc())choose(e.detail?.section||'temporadas')});
window.addEventListener('hashchange',schedule);
window.addEventListener('resize',schedule);
window.addEventListener('ljr:official-data',()=>{if(pc()&&['history','teams','news','about'].includes(route()))repaintHub()});
function boot(){schedule();const screen=document.getElementById('screen');if(screen)new MutationObserver(schedule).observe(screen,{subtree:false,childList:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
