/* V103 — restauración puntual de Inicio + Calendario.
   Mantiene las funciones existentes y sólo corrige posición, tamaño y navegación. */
(function(){
'use strict';

const route=()=>location.hash.replace('#/','')||'home';
const screen=()=>document.querySelector('#screen');
const OFFICIAL='./data/official-live.json';
const ASSET_BASE='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/';
const HOME_IMAGE='https://d2ol7oe51mr4n9.cloudfront.net/user_3JNvttsAwr0QjxhuX5O1uaa9bvv/23f05376-ed2b-4ddb-a074-24f77221b520.png';
let db=window.LJR_OFFICIAL_DATA||null;
let loading=null;
let officialAttemptFinished=false;
let viewDate=new Date();
let selectedIso='';
let selectedCalendarCategory='all';
const CALENDAR_CATEGORY_ORDER=['3','5','4','2','1'];
const CALENDAR_CATEGORY_LABELS={
  '3':'Primera Fuerza',
  '5':'Intermedia',
  '4':'Segunda Fuerza',
  '2':'Veteranos 35+',
  '1':'Veteranos 50+'
};

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

function fixtureCount(x){
  let n=0;
  try{
    Object.values(x?.categories||{}).forEach(cat=>{
      (cat?.fixtures||[]).forEach(group=>{n+=(group?.rows||[]).length});
    });
  }catch(_){}
  return n;
}
function chooseOfficial(a,b){
  if(!a)return b||null;if(!b)return a;
  const ta=Date.parse(a.captured_at_utc||'')||0;
  const tb=Date.parse(b.captured_at_utc||'')||0;
  if(tb!==ta)return tb>ta?b:a;
  return fixtureCount(b)>fixtureCount(a)?b:a;
}
function hasOfficialSchedule(value){
  return Object.values(value?.categories||{}).some(cat=>Array.isArray(cat?.fixtures)&&cat.fixtures.some(group=>Array.isArray(group?.rows)));
}
function emptyUpcomingMessage(){
  if(hasOfficialSchedule(db))return 'No hay próximos partidos con fecha confirmada en los datos oficiales disponibles.';
  return officialAttemptFinished?'No fue posible consultar el rol oficial. Abre el calendario para reintentar.':'Cargando próximos partidos oficiales…';
}
async function loadOfficial(){
  if(loading)return loading;
  loading=(async()=>{
    let best=chooseOfficial(db,window.LJR_OFFICIAL_DATA||null);
    try{
      const r=await fetch('./data/official-live.json',{cache:'default',signal:AbortSignal.timeout(8000)});
      if(r.ok){
        const fresh=await r.json();
        best=chooseOfficial(best,fresh);
      }
    }catch(_){}
    if(best){
      db=best;
      window.LJR_OFFICIAL_DATA=best;
    }
    return db;
  })().finally(()=>{loading=null;officialAttemptFinished=true});
  return loading;
}

function homeImageMarkup(){
  return '<section class="v103-home-image-feature" data-v103-home-image>'+
    '<img class="v103-home-image" src="'+HOME_IMAGE+'" alt="Fútbol de la Liga Juventino Rosas" loading="eager" decoding="async">'+
    '<span class="v103-home-image-shade" aria-hidden="true"></span>'+
    '<div class="v103-home-image-copy"><small>MOMENTOS DE LA LIGA</small><h2>Mira todos los goles de la Jornada 1</h2><p>La pasión del fútbol local en un solo lugar</p></div>'+
    '<button type="button" class="v103-home-image-hit" data-safe-route="video" aria-label="Abrir videos de la Liga"></button>'+
  '</section>';
}

function localScheduleOverride(home,away){
  try{
    const list=JSON.parse(localStorage.getItem('ljr-schedule-changes-v1')||'[]');
    const n=[...list].reverse().find(x=>norm(x.home)===norm(home)&&norm(x.away)===norm(away));
    return n||null;
  }catch{return null}
}
function homeDateShort(iso){
  if(!iso)return 'Por confirmar';
  const p=iso.split('-').map(Number);
  const d=new Date(p[0],p[1]-1,p[2]);
  const mon=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'][d.getMonth()]||'';
  return d.getDate()+' '+mon;
}
function homeDayName(iso){
  if(!iso)return '';
  const p=iso.split('-').map(Number);
  const d=new Date(p[0],p[1]-1,p[2]);
  return ['DOMINGO','LUNES','MARTES','MIÉRCOLES','JUEVES','VIERNES','SÁBADO'][d.getDay()]||'';
}
function homeGroupKind(games){
  const cats=[...new Set(games.map(g=>g.category).filter(Boolean))];
  if(cats.length&&cats.every(x=>/veteranos/i.test(x)))return 'VETERANOS';
  return 'PRIMERA · INTERMEDIA · SEGUNDA';
}
function homeCategoryShort(name){
  const n=norm(name);
  if(n.includes('veteranos 50'))return 'Vet. 50+';
  if(n.includes('veteranos 35'))return 'Vet. 35+';
  if(n.includes('primera'))return 'Primera';
  if(n.includes('intermedia'))return 'Intermedia';
  if(n.includes('segunda'))return 'Segunda';
  return String(name||'');
}
function homeUpcomingMarkup(){
  const all=calendarGames('all');
  const today=new Date();
  const todayIso=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
  const upcoming=all.filter(g=>g.iso>=todayIso&&!g.played);
  const dates=[...new Set(upcoming.map(g=>g.iso))].slice(0,2);
  const groups=dates.map(iso=>{
    const rows=upcoming.filter(g=>g.iso===iso).map(g=>{
      const ch=localScheduleOverride(g.home,g.away);
      return ch?{...g,time:ch.newTime||g.time,venue:ch.newVenue||g.venue,changed:true}:g;
    });
    return {iso,all:rows,games:rows.slice(0,3)};
  }).filter(x=>x.games.length);
  const flat=groups.flatMap(x=>x.games);
  const rounds=[...new Set(flat.map(g=>String(g.round||'').trim()).filter(Boolean))];
  const round=rounds.length===1?rounds[0]:(rounds[0]||'—');
  const topLabel=groups.length>1
    ?homeDateShort(groups[0].iso)+' – '+homeDateShort(groups[groups.length-1].iso)
    :(groups[0]?homeDateShort(groups[0].iso):(hasOfficialSchedule(db)?'Sin fecha publicada':'Por confirmar'));
  const body=groups.length?groups.map(group=>
    '<div class="v103-upcoming-day" data-day="'+esc(homeDayName(group.iso))+'">'+
      '<div class="v103-upcoming-day-head"><span>'+esc(homeDayName(group.iso))+' · '+esc(homeGroupKind(group.all))+'</span><b>'+esc(homeDateShort(group.iso))+'</b></div>'+
      group.games.map((g,i)=>
        '<button type="button" class="v103-upcoming-match'+(i?' is-second':'')+'" data-route="competition" aria-label="'+esc(g.home)+' contra '+esc(g.away)+'">'+
          '<span class="v103-upcoming-team home"><b>'+esc(g.home)+'</b>'+teamMark(g.home)+'</span>'+
          '<span class="v103-upcoming-center"><strong>'+esc(g.time)+'</strong><small>'+esc(homeCategoryShort(g.category))+'</small></span>'+
          '<span class="v103-upcoming-team away">'+teamMark(g.away)+'<b>'+esc(g.away)+'</b></span>'+
          (/GANA\s+/i.test(g.status||'')?'<small class="v476-match-result">'+esc((g.status||'').replace(/^.*?(GANA\s+)/i,'$1'))+'</small>':'')+
        '</button>'
      ).join('')+
    '</div>'
   ).join(''):'<div class="v103-cal-empty" role="status">'+esc(emptyUpcomingMessage())+'</div>';
  return '<div class="v103-upcoming-wrap" data-v103-upcoming>'+
    '<div class="v103-upcoming-head"><h2>Próximos partidos</h2><button type="button" data-safe-route="v4-calendar">Calendario</button></div>'+
    '<div class="v103-upcoming-card">'+
      '<div class="v103-upcoming-meta"><span><i aria-hidden="true"></i>ROL OFICIAL · Jornada '+esc(round)+'</span><b>'+esc(topLabel)+'</b></div>'+
      body+
    '</div>'+
  '</div>';
}

function patchHome(){
  if(route()!=='home')return;
  const root=screen();if(!root)return;

  /* V114 — mantener sólo la imagen principal original.
     La segunda imagen repetida se sustituye por Próximos partidos. */
  root.querySelectorAll('[data-v103-home-image]').forEach(el=>el.remove());

  /* V112 — Restaurar el Inicio anterior:
     - el cuadro PRINCIPAL vertical con imagen va inmediatamente después de Historias;
     - debajo quedan los dos cuadros de Momentos;
     - más abajo queda UNA sola sección de Próximos partidos;
     - no tocar los demás cuadros. */
  const storiesNow=root.querySelector(':scope > .stories');
  const moments=[...root.querySelectorAll(':scope > .section')].find(s=>
    /^Momentos$/i.test((s.querySelector('.section-head h2,h2')?.textContent||'').trim())
  );
  let hero=root.querySelector(':scope > .section.hero');

  if(hero){
    hero.classList.remove('v103-upcoming-host');
    hero.dataset.v15HomeFeature='3';
    if(!hero.querySelector('.v21-home-feature-photo')){
      hero.innerHTML=
        '<div class="v21-home-feature-photo" aria-hidden="true">'+
          '<img class="v21-home-feature-photo-image" src="./assets/home-players-user.jpg?v=20260919-user-photo-public-1" alt="" loading="eager" decoding="async" draggable="false">'+
          '<span class="v21-home-feature-photo-fade"></span>'+
        '</div>'+
        '<div class="v21-home-feature-copy">'+
          '<h2>Mira todos los goles de la Jornada 1</h2>'+
          '<p>La pasión del fútbol local en un solo lugar</p>'+
        '</div>'+
        '<button class="v15-home-feature-hit" type="button" aria-label="Ver todos los goles de la Jornada 1"></button>';
    }
    /* Debe quedar exactamente después de Historias, antes de Momentos. */
    if(storiesNow && storiesNow.nextElementSibling!==hero){
      storiesNow.insertAdjacentElement('afterend',hero);
    }
  }

  /* Los dos cuadros de Momentos permanecen inmediatamente debajo del principal. */
  if(hero && moments && hero.nextElementSibling!==moments){
    hero.insertAdjacentElement('afterend',moments);
  }

  /* Sustituir la SEGUNDA imagen repetida por el cuadro de Próximos partidos
     de la referencia, sin tocar la imagen principal ni los cuadros de Momentos. */
  let secondary=root.querySelector('[data-v114-upcoming-slot]');
  if(!secondary){
    secondary=document.createElement('section');
    secondary.className='v114-upcoming-slot';
    secondary.setAttribute('data-v114-upcoming-slot','');
    secondary.innerHTML=homeUpcomingMarkup();
  }

  const upcoming=homeUpcomingMarkup();
  if(secondary.__markup!==upcoming){secondary.innerHTML=upcoming;secondary.__markup=upcoming;}
  const anchor=moments||hero||storiesNow;
  if(anchor && anchor.nextElementSibling!==secondary){
    anchor.insertAdjacentElement('afterend',secondary);
  }else if(!secondary.isConnected){
    root.appendChild(secondary);
  }

  /* Eliminar el antiguo Próximos partidos nativo sólo cuando el cuadro restaurado
     ya está realmente montado. Así Home nunca se queda sin tabla. */
  if(secondary.isConnected){
    [...root.querySelectorAll(':scope > .section')].forEach(s=>{
      const title=(s.querySelector(':scope > .section-head h2')?.textContent||'').trim();
      if(/^Próximos\s+partidos$/i.test(title))s.remove();
    });
  }

  /* Eliminar copias antiguas del cuadro, conservando sólo la del nuevo hueco. */
  root.querySelectorAll('[data-v103-upcoming]').forEach(el=>{
    if(!secondary.contains(el))el.remove();
  });

  /* Quitar el bloque grande duplicado de Datos; Datos oficiales permanece en "Más datos"
     y en el acceso compacto de Explora Liga. */
  root.querySelectorAll('.v6-league-data-home').forEach(el=>el.remove());

  /* Marcar "Más datos" para mostrar sus accesos en cuadros más pequeños. */
  root.querySelectorAll('.v6-section').forEach(s=>{
    const h=s.querySelector('.v6-section-head h2');
    if(h&&/^Más datos$/i.test(h.textContent.trim()))s.classList.add('v103-more-data');
  });
}

function logoFor(name){
  const key=Object.keys(db?.team_logos||{}).find(k=>norm(k)===norm(name));
  const v=key?db.team_logos[key]:null;
  const p=typeof v==='string'?v:(v?.local||v?.source||'');
  if(!p)return '';
  if(/^https?:/i.test(p))return p;
  return 'https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/'+String(p).replace(/^\.\//,'');
}

function fixtureDate(value){
  const m=String(value||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if(!m)return null;
  return {
    day:+m[1],month:+m[2]-1,year:+m[3],
    time:(m[4]&&m[5])?String(m[4]).padStart(2,'0')+':'+m[5]:'Por confirmar',
    iso:m[3]+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0')
  };
}

function calendarGames(categoryId=selectedCalendarCategory){
  const out=[];
  const cats=db?.categories||{};
  CALENDAR_CATEGORY_ORDER.forEach(catId=>{
    if(categoryId!=='all'&&String(categoryId)!==String(catId))return;
    const cat=cats?.[catId]||{};
    const catName=String(cat.name||CALENDAR_CATEGORY_LABELS[catId]||'Categoría').trim();
    (cat.fixtures||[]).forEach((group,groupIndex)=>{
      (group?.rows||[]).forEach((r,rowIndex)=>{
        if(!r?.[2]||!r?.[6])return;
        const d=fixtureDate(r?.[8]);if(!d)return;
        const hs=String(r?.[3]??'').trim(),as=String(r?.[5]??'').trim();
        const numericResult=/^\d+$/.test(hs)&&/^\d+$/.test(as);
        const status=String(r?.[10]??'').trim();
        const played=numericResult||/\bJUGADO\b|\bGANA\b/i.test(status);
        const outcome=((status.match(/GANA\s+(.+)$/i)||[])[1]||'').trim();
        out.push({
          id:'official-'+catId+'-'+groupIndex+'-'+rowIndex,
          categoryId:String(catId),
          category:catName,
          iso:d.iso,year:d.year,month:d.month,day:d.day,time:d.time,
          round:String(r?.[1]||''),
          home:String(r?.[2]||'').trim(),
          away:String(r?.[6]||'').trim(),
          homeScore:/^\d+$/.test(hs)?hs:'',
          awayScore:/^\d+$/.test(as)?as:'',
          numericResult,played,status,outcome,
          venue:String(r?.[7]||'Campo por confirmar').trim()||'Campo por confirmar'
        });
      });
    });
  });
  return out.sort((a,b)=>(a.iso+a.time+a.category).localeCompare(b.iso+b.time+b.category));
}

function calendarCategoryLabel(){
  if(selectedCalendarCategory==='all')return 'Todas las categorías';
  return db?.categories?.[selectedCalendarCategory]?.name||
    CALENDAR_CATEGORY_LABELS[selectedCalendarCategory]||
    'Categoría';
}

function calendarCategoryStrip(){
  const available=CALENDAR_CATEGORY_ORDER.filter(id=>db?.categories?.[id]);
  const items=[['all','Todas'],...available.map(id=>[id,db?.categories?.[id]?.name||CALENDAR_CATEGORY_LABELS[id]])];
  return '<div class="v103-cal-categories" aria-label="Filtrar calendario por categoría">'+
    items.map(([id,label])=>
      '<button type="button" class="'+(selectedCalendarCategory===id?'active':'')+'" data-v103-category="'+esc(id)+'">'+esc(label)+'</button>'
    ).join('')+
  '</div>';
}

function teamMark(name){
  /* V116 — los cuatro partidos de Home deben mostrar siempre sus escudos reales,
     incluso si el registro dinámico todavía no terminó de cargar. */
  const fixed={
    'franco fc':ASSET_BASE+'assets/official-logos/franco-fc.png',
    'herreras fc':ASSET_BASE+'assets/official-logos/herreras-fc.png',
    'terricolas':ASSET_BASE+'assets/official-logos/terricolas.png',
    'galacticos':ASSET_BASE+'assets/teams/galacticos-pozos.webp'
  };
  let src=fixed[norm(name)]||'';
  if(!src){try{src=window.LJR_TEAM_LOGOS?.get?.(name)||''}catch(_){}}
  if(!src)src=logoFor(name);
  if(src)return '<span class="v103-cal-logo"><img src="'+esc(src)+'" alt="'+esc(name)+'" loading="lazy" decoding="async"></span>';
  const ab=String(name||'').split(/\s+/).filter(Boolean).map(x=>x[0]).join('').slice(0,3).toUpperCase();
  return '<span class="v103-cal-logo v103-cal-fallback">'+esc(ab||'EQ')+'</span>';
}

function monthName(month){
  return ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][month]||'Calendario';
}

function matchList(iso){
  const games=calendarGames().filter(g=>g.iso===iso);
  if(!games.length)return '<div class="v103-cal-empty" role="status">'+esc(hasOfficialSchedule(db)?'No hay partidos oficiales publicados para esta fecha en '+calendarCategoryLabel()+'.':emptyUpcomingMessage())+'</div>';
  return '<div class="v103-cal-match-list">'+games.map(g=>
    '<article class="v103-cal-match" data-category="'+esc(g.categoryId)+'">'+
      '<div class="v103-cal-round"><span>'+esc(g.category)+'</span><b>Jornada '+esc(g.round||'—')+' · '+esc(g.venue)+'</b></div>'+
      '<div class="v103-cal-pair">'+
        '<div>'+teamMark(g.home)+'<b>'+esc(g.home)+'</b></div>'+
        '<strong>'+(g.numericResult?esc(g.homeScore+'–'+g.awayScore):(g.played?'JUGADO':esc(g.time)))+'</strong>'+
        '<div>'+teamMark(g.away)+'<b>'+esc(g.away)+'</b></div>'+
      '</div>'+
      '<small>'+(g.numericResult?'Resultado oficial':(g.played?(g.outcome?'Gana '+esc(g.outcome):'Partido jugado · marcador pendiente'):'Horario oficial'))+'</small>'+
    '</article>'
  ).join('')+'</div>';
}

function renderCalendar(){
  if(route()!=='v4-calendar')return;
  const root=screen();if(!root)return;
  document.body.classList.add('v70-calendar-active','v103-calendar-active');

  const y=viewDate.getFullYear(),m=viewDate.getMonth();
  const first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),offset=(first.getDay()+6)%7;
  const monthGames=calendarGames().filter(g=>g.year===y&&g.month===m);
  const countByDay=new Map();
  monthGames.forEach(g=>countByDay.set(g.day,(countByDay.get(g.day)||0)+1));
  if(!selectedIso||!selectedIso.startsWith(y+'-'+String(m+1).padStart(2,'0')+'-')){
    const today=new Date();
    const preferred=(today.getFullYear()===y&&today.getMonth()===m)?today.getDate():(monthGames[0]?.day||1);
    selectedIso=y+'-'+String(m+1).padStart(2,'0')+'-'+String(preferred).padStart(2,'0');
  }

  let cells='';
  for(let i=0;i<offset;i++)cells+='<span class="v4-day empty"></span>';
  for(let d=1;d<=days;d++){
    const iso=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const n=countByDay.get(d)||0;
    cells+='<button type="button" class="v4-day '+(n?'has-match ':'')+(selectedIso===iso?'selected':'')+'" data-v103-date="'+iso+'"><b>'+d+'</b>'+(n?'<i>'+n+'</i>':'')+'</button>';
  }

  root.innerHTML=
    '<section class="v70-calendar-page v103-calendar-page" data-v103-calendar>'+
      '<div class="v103-calendar-head">'+
        '<button type="button" data-v103-month="-1" aria-label="Mes anterior">‹</button>'+
        '<div class="v70-calendar-title"><span class="v70-calendar-kicker">CALENDARIO</span><h1>'+monthName(m)+' '+y+'</h1><p>Jornadas y partidos oficiales · '+esc(calendarCategoryLabel())+'.</p></div>'+
        '<button type="button" data-v103-month="1" aria-label="Mes siguiente">›</button>'+
      '</div>'+
      calendarCategoryStrip()+
      '<div class="v4-week">'+['L','M','X','J','V','S','D'].map(x=>'<b>'+x+'</b>').join('')+'</div>'+
      '<div class="v4-calendar">'+cells+'</div>'+
      '<div class="v103-cal-selected"><h2>Partidos del '+selectedIso.split('-').reverse().join('/')+'</h2>'+matchList(selectedIso)+'</div>'+
    '</section>';

  root.querySelectorAll('[data-v103-category]').forEach(b=>b.addEventListener('click',()=>{
    selectedCalendarCategory=b.dataset.v103Category||'all';
    selectedIso='';
    renderCalendar();
  }));
  root.querySelectorAll('[data-v103-date]').forEach(b=>b.addEventListener('click',()=>{
    selectedIso=b.dataset.v103Date||selectedIso;renderCalendar();
  }));
  root.querySelectorAll('[data-v103-month]').forEach(b=>b.addEventListener('click',()=>{
    const delta=Number(b.dataset.v103Month)||0;
    viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()+delta,1);
    selectedIso='';renderCalendar();
  }));
}

function forceCalendarRoute(e){
  const hit=e.target.closest?.(
    '[data-safe-route="v4-calendar"],[data-v4-route="v4-calendar"],'+
    '.v78-home-calendar .link-button,.v6-section .link-button[data-route="competition"]'
  );
  if(!hit)return;
  const txt=(hit.textContent||'').toLowerCase();
  if(hit.matches('.v6-section .link-button[data-route="competition"]')&&!txt.includes('calendario'))return;
  e.preventDefault();
  e.stopImmediatePropagation();
  location.hash='#/v4-calendar';
  setTimeout(async()=>{await loadOfficial();renderCalendar()},30);
}

let patchQueued=false;
function queuePatch(){
  if(patchQueued)return;patchQueued=true;
  requestAnimationFrame(()=>{patchQueued=false;patchHome();if(route()==='v4-calendar')renderCalendar()});
}

document.addEventListener('click',forceCalendarRoute,true);
window.addEventListener('hashchange',async()=>{
  if(route()==='v4-calendar'){
    if(viewDate.getFullYear()<2025||viewDate.getFullYear()>2030)viewDate=new Date();
    await loadOfficial();
  }
  setTimeout(queuePatch,40);
});

const root=screen();
if(root)new MutationObserver(()=>{
  /* No volver a renderizar el calendario por nuestras propias mutaciones. */
  if(route()==='v4-calendar'&&root.querySelector('.v103-calendar-page'))return;
  queuePatch();
}).observe(root,{childList:true,subtree:false});

window.addEventListener('ljr:official-data',()=>{db=window.LJR_OFFICIAL_DATA||db;queuePatch()});
(async()=>{
  await loadOfficial();
  /* El calendario debe abrir en el mes actual del dispositivo; en septiembre 2026
     evita que quede guardado el antiguo demo de octubre. */
  viewDate=new Date();
  queuePatch();
  /* V449: asegurar que Home se reconstruya con el snapshot oficial fresco y no con
     un LJR_OFFICIAL_DATA anterior que todavía no traía las jornadas sabatina/dominical. */
  if(route()==='home')setTimeout(()=>{const slot=document.querySelector('[data-v114-upcoming-slot]');if(slot)slot.innerHTML=homeUpcomingMarkup()},80);
})();
})();
