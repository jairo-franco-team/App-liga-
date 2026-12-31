/* 18 referencias UEFA → Liga Juventino Rosas. Exclusivamente PC.
   Datos de la Liga; simulaciones nunca se publican como resultados oficiales. */
(function(){
'use strict';
if(window.__LJPC_UEFA_18_REFERENCE__)return;
window.__LJPC_UEFA_18_REFERENCE__=true;
const CAT={'3':'Primera Fuerza','5':'Intermedia','4':'Segunda Fuerza','2':'Veteranos 35+','1':'Veteranos 50+'};
const BASE='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/';
const allowed=new Set(['pc-fixtures','pc-standings','pc-simulator','pc-draws','video','teams','about']);
const state={cat:'3',fixturesTab:'matches',fixtureType:'all',filterOpen:false,calendarOpen:false,chosenDays:[],standTab:'league',standMode:'table',drawTab:'results',videoTab:'all',scoreOverrides:{},simRound:'',simView:'league',showClassic:false,teamsQuery:'',teamsCat:'all'};
let db=null,loading=false,pending=false,currentRoute='',lastRef=null;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const num=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&/^-?\d+(?:\.\d+)?$/.test(String(v).trim())?Number(v):null;
const route=()=>{const [r,q='']=String(location.hash||'').replace(/^#\/?/,'').split('?');return r==='pc-standings'&&new URLSearchParams(q).get('simulator')==='1'?'pc-simulator':r||'home';};
const desktop=()=>{const mode=new URLSearchParams(location.search).get('mode');return mode!=='mobile'&&mode!=='apk'&&(mode==='desktop'||innerWidth>=1024);};
const active=()=>desktop()&&allowed.has(route());
const go=r=>{location.hash='#/'+(r==='pc-simulator'?'pc-standings?simulator=1':r);};
function source(){const local=window.LJR_OFFICIAL_DATA;if(local?.categories)return local;const api=window.LJR_OFFICIAL_API?.getData?.();if(api?.categories)return api;return db?.categories?db:null;}
function load(){
 if(source()||loading)return;
 loading=true;
 fetch('./data/official-live.json?v=pc-uefa-18-20261012',{cache:'no-store'})
 .then(r=>{if(!r.ok)throw Error('No se pudo cargar la fuente');return r.json()})
 .then(v=>{if(v?.categories)db=v;repaint()})
 .catch(()=>{}).finally(()=>{loading=false});
}
function chooseCat(){
 try{const v=sessionStorage.getItem('ljpc-selected-category');if(CAT[v])state.cat=v;}catch(_){}
}
function keepCat(v){
 if(!CAT[v])return;
 state.cat=v;state.chosenDays=[];state.simRound='';state.scoreOverrides={};
 try{sessionStorage.setItem('ljpc-selected-category',v);}catch(_){}
}
function category(){return source()?.categories?.[state.cat]||{};}
function imgOf(team){
 let v='';
 try{const e=Object.entries(source()?.team_logos||{}).find(([t])=>norm(t)===norm(team));v=window.LJR_SEASON_LOGOS?.get?.(team)||e?.[1]||window.LJR_OFFICIAL_API?.getLogo?.(team)||'';
 if(typeof v==='object')v=v.local||v.app||v.source||v.url||'';
 v=String(v).trim();
 if(/^(?:\.\/)?assets\//.test(v))v='./'+v.replace(/^\.\//,'');
 if(v){
  const resolved=new URL(v,document.baseURI);
  // The season catalog returns absolute URLs even on local Vite previews.
  // Permit same-origin HTTP (local dev), HTTPS, and existing relative assets.
  if(resolved.origin===location.origin&&/^https?:$/.test(resolved.protocol)){
   const base=new URL('./',document.baseURI);
   v=resolved.pathname.startsWith(base.pathname)?'./'+resolved.pathname.slice(base.pathname.length)+resolved.search:resolved.href;
  }else if(resolved.protocol!=='https:')v='';
 }
 }catch(_){v='';}
 return v;
}
function crest(name){
 const original=imgOf(name);
 const key=original.match(/\/assets\/season-2026\/([^/?#]+)(?:[?#]|$)/i)?.[1];
 const v=(key&&window.LJR_PC_CRESTS_V16?.[key])||original;
 return v?'<img class="u18-crest" loading="'+(route()==='pc-draws'?'eager':'lazy')+'" decoding="async" src="'+escape(v)+'" data-u18-crest-original="'+escape(original)+'" data-u18-crest-name="'+escape(name)+'" alt="'+escape(name)+'">':'<span class="u18-crest u18-empty" aria-hidden="true">'+escape(String(name||'?').slice(0,1))+'</span>';
}
// Try the exact original once if a thumbnail fails; never show a broken image.
document.addEventListener('error',e=>{
 const img=e.target;
 if(!img?.matches?.('img[data-u18-crest-original]'))return;
 const original=img.dataset.u18CrestOriginal;
 if(!img.dataset.u18Retried&&original&&img.src!==new URL(original,document.baseURI).href){
  img.dataset.u18Retried='1';img.src=original;return;
 }
 const span=document.createElement('span');span.className='u18-crest u18-empty';span.title=img.dataset.u18CrestName||'';span.textContent=(img.dataset.u18CrestName||'?').slice(0,1);img.replaceWith(span);
},true);
// Some public friendlies have a time but no confirmed date. Never format
// placeholders such as "unknown" or silently roll invalid calendar dates.
function parseFixtureDay(value){
 const m=String(value??'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return null;
 const d=new Date(m[0]+'T12:00:00');
 return Number.isFinite(d.getTime())&&d.getFullYear()===+m[1]&&d.getMonth()+1===+m[2]&&d.getDate()===+m[3]?d:null;
}
function fixtures(){
 const cat=category(),out=[];
 for(const group of cat.fixtures||[])for(const row of group.rows||[]){
  if(!Array.isArray(row)||!row[2]||!row[6])continue;
  const raw=String(row[8]||'').trim(),m=raw.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/);
  const day=m?m[3]+'-'+m[2]+'-'+m[1]:'',validDay=parseFixtureDay(day);
  const validTime=!!m&&+m[4]<24&&+m[5]<60;
  const dt=validDay&&validTime?new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5]):null;
  const hs=num(row[3]),as=num(row[5]),played=hs!==null&&as!==null;
  const decision=cat.fixture_decisions?.[String(row[0])];
  out.push({id:String(row[0]||out.length),date:dt,day:validDay?day:'',time:validTime?m[4]+':'+m[5]:'',
    home:String(row[2]),away:String(row[6]),hs,as,played,decision,round:String(row[1]||''),venue:String(row[7]||'')});
 }
 return out.sort((a,b)=>(a.date?.getTime()||0)-(b.date?.getTime()||0));
}
function tableRows(){
 return (category().standings?.[0]?.rows||[]).filter(r=>Array.isArray(r)&&r[1]);
}
function catSelect(){
 return '<label class="u18-cat-label">Categoría <select data-u18-cat aria-label="Seleccionar categoría">'+
 Object.entries(CAT).map(([k,v])=>'<option value="'+k+'"'+(state.cat===k?' selected':'')+'>'+escape(v)+'</option>').join('')+'</select></label>';
}
function pills(items,activeValue,attr){
 return items.map(([key,label])=>'<button type="button" '+attr+'="'+key+'" class="u18-pill'+(key===activeValue?' selected':'')+'" aria-pressed="'+(key===activeValue)+'">'+escape(label)+'</button>').join('');
}
function shell(title,sub,body,blue=true){
 return '<section class="u18-page">'+(blue?'<header class="u18-bluehead"><div class="u18-bound"><h1>'+escape(title)+'</h1>'+
 (sub?'<p>'+escape(sub)+'</p>':'')+'</div></header>':'')+
 '<div class="u18-bound u18-body">'+body+
 '<details class="u18-original"'+(state.showClassic?' open':'')+'><summary>Ver herramientas originales de esta sección</summary>'+
 '<p>Los controles originales siguen disponibles debajo de la nueva presentación.</p></details></div></section>';
}
function dateLabel(k){
 const d=parseFixtureDay(k);
 if(!d)return 'Fecha por confirmar';
 return new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);
}
function fixtureIcon(k){
 const d={bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M12 13v5 M9.5 15.5h5',filter:'M4 6h16 M7 12h10 M10 18h4',prev:'m15 18-6-6 6-6',next:'m9 18 6-6-6-6'};
 return '<svg class="u18fx-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d[k]+'"/></svg>';
}
function dateNav(list){
 const dates=[...new Set(list.filter(x=>x.day).map(x=>x.day))].sort();
 const active=state.chosenDays[0]||'';
 const label=d=>{const day=parseFixtureDay(d);return day?new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'}).format(day):'Fecha por confirmar'};
 return '<nav class="u18fx-dates" aria-label="Fechas de partido"><button type="button" class="u18fx-arrow" data-u18-date-shift="-1" aria-label="Anterior">'+fixtureIcon('prev')+'</button>'+
 '<div class="u18fx-date-scroll"><button type="button" data-u18-day="" class="u18fx-date'+(!active?' selected':'')+'" aria-pressed="'+(!active)+'">Todas las fechas</button>'+
 dates.map(k=>'<button type="button" data-u18-day="'+k+'" class="u18fx-date'+(active===k?' selected':'')+'" aria-pressed="'+(active===k)+'">'+escape(label(k))+'</button>').join('')+'</div>'+
 '<button type="button" class="u18fx-arrow" data-u18-date-shift="1" aria-label="Siguiente">'+fixtureIcon('next')+'</button></nav>';
}
function eventCards(){
 let rows=fixtures();
 if(state.fixtureType==='upcoming')rows=rows.filter(m=>!m.played&&!m.decision?.winner);
 if(state.fixtureType==='results')rows=rows.filter(m=>m.played||m.decision?.winner);
 if(state.chosenDays.length)rows=rows.filter(m=>state.chosenDays.includes(m.day));
 else rows=rows.slice(-90);
 if(!rows.length)return '<div class="u18-empty-state">No hay partidos publicados con estos filtros. Selecciona otra categoría o fecha.</div>';
 const groups=new Map();
 rows.forEach(m=>{const k=m.day||'unknown';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m);});
 return [...groups].map(([day,games])=>'<section class="u18fx-matchday">'+
 '<div class="u18fx-dayhead"><h2>'+escape(dateLabel(day))+'</h2><p>'+escape(CAT[state.cat])+
 (games[0]?.round?' · Jornada '+escape(games[0].round):'')+'</p></div>'+
 '<div class="u18fx-grid">'+games.map(m=>{
 const status=m.decision?.winner?'Resolución':m.played?'Final':'Programado';
 return '<article class="u18fx-card">'+
 '<div class="u18fx-card-caption">'+escape(m.venue||'Sede por confirmar')+' · '+escape(m.time||'Horario por confirmar')+'</div>'+
 '<div class="u18fx-card-main"><div class="u18fx-team-lines">'+
 '<div class="u18fx-team-line">'+crest(m.home)+'<span title="'+escape(m.home)+'">'+escape(m.home)+'</span></div>'+
 '<div class="u18fx-team-line">'+crest(m.away)+'<span title="'+escape(m.away)+'">'+escape(m.away)+'</span></div></div>'+
 '<div class="u18fx-scores"><strong>'+escape(m.played?m.hs:'–')+'</strong><strong>'+escape(m.played?m.as:'–')+'</strong></div>'+
 '<div class="u18fx-result"><span>'+status+'</span>'+
 '<button type="button" class="u18fx-detail-button" data-u18-open-match="'+escape(m.id)+'" aria-label="Ver detalles del partido '+escape(m.home)+' contra '+escape(m.away)+'">Ver detalles</button></div></div>'+
 (m.decision?.winner?'<div class="u18fx-footnote">Resolución administrativa · '+escape(m.decision.winner)+'</div>':
 !m.played?'<div class="u18fx-footnote">Pendiente de resultado</div>':'')+
 '</article>';
 }).join('')+'</div></section>').join('');
}
function bracket(){
 const ko=window.LJR_KNOCKOUT;
 if(ko?.render){
  let view='';
  try{
   view=ko.render({
    category:category(),categoryId:state.cat,showEntrants:true,
    logoFor:name=>imgOf(name),stage:state.knockoutStage||'playoff',
    signature:String(source()?.captured_at_utc||'')+'|'+state.cat
   });
  }catch(e){view='';}
  if(view && route()==='pc-standings')return '<section class="u18fx-mobile-knockout u18-standings-bracket" aria-label="Fase eliminatoria de '+escape(CAT[state.cat])+'">'+
  '<div class="u18-ko-intro">La información es provisional y se actualizará cuando la Liga confirme los enfrentamientos. Las rutas plateada y azul son una representación visual, no un sorteo oficial.</div>'+
  view+'<p class="u18-ko-footer">Los cruces, fechas y resultados no publicados permanecen por confirmar. <button type="button" data-u18-go="pc-draws">Ver detalles del cuadro →</button></p></section>';
  if(view)return '<section class="u18fx-mobile-knockout" aria-label="Cuadro oficial y liguilla '+escape(CAT[state.cat])+'">'+
   '<header class="u18fx-ko-heading"><div><span>COMPETICIÓN · '+escape(CAT[state.cat])+'</span><h2>Cuadro y liguilla</h2>'+
   '<p>Mismo cuadro que Competición: etapas, rutas y trofeo. Los cruces se muestran según los datos disponibles.</p></div>'+
   '<button type="button" data-u18-go="pc-draws">Ver detalles del cuadro '+fixtureIcon('next')+'</button></header>'+
   view+'</section>';
 }
 return '<section class="u18fx-draw-section" aria-label="Cuadro y sorteos de la Liga">'+
 '<div class="u18fx-draw-date"><h2>Sorteo de la fase eliminatoria</h2><small>Información oficial de '+escape(CAT[state.cat])+'</small></div>'+
 '<article class="u18fx-draw-card"><header><h3>Sorteo de clasificación</h3><p>Aún no se publicaron enfrentamientos confirmados de esta fase.</p>'+
 '<strong>Resultados del sorteo</strong></header>'+
 '<div class="u18fx-draw-pair-grid">'+['Octavos','Cuartos','Semifinales','Final'].map(label=>
 '<div class="u18fx-draw-pair"><span>'+escape(label)+'</span><span class="u18fx-draw-shield" aria-hidden="true">♢</span><b>Por confirmar</b></div>').join('')+'</div>'+
 '<div class="u18fx-draw-actions"><button type="button" data-u18-go="pc-draws">Ver detalles del sorteo</button></div></article>'+
 '<div class="u18fx-draw-tools"><p>El cuadro solo muestra fases generales. No se inventan cruces, equipos ni fechas.</p>'+
 '<button type="button" class="u18fx-draw-tool" data-u18-go="bracketBuilder">Abrir generador de cuadros '+fixtureIcon('next')+'</button></div>'+
 '</section>';
}
function fixturesPage(){
 const f=fixtures();
 const nav=[['pc-fixtures','Partidos'],['pc-standings','Clasificación'],['video','Liga TV'],['pc-draws','Sorteos'],['fantasy','Gaming'],['pc-data','Datos'],['more','Más']];
 const navigation='<div class="u18fx-utility"><span>Liga Juventino Rosas</span><span>Fútbol municipal · Guanajuato</span></div><nav class="u18fx-nav" aria-label="Navegación de PC"><div class="u18fx-nav-inner"><div class="u18fx-brand"><img src="./assets/branding/escudo-liga-azul-sin-fondo-v1007.png" loading="eager" alt="Escudo Liga Juventino Rosas"><span>LIGA<br>JUVENTINO ROSAS</span></div><div class="u18fx-navlinks">'+nav.map(([key,label])=>'<button type="button" data-u18-go="'+key+'"'+(key==='pc-fixtures'?' class="selected"':'')+'>'+label+'</button>').join('')+'</div></div></nav>';
 const tabs='<div class="u18fx-tabwrap"><div class="u18fx-switch">'+pills([['matches','Partidos y resultados'],['bracket','Ver cuadro']],state.fixturesTab,'data-u18-fixture-tab')+'</div><div class="u18fx-cat">'+catSelect()+'</div></div>';
 const actions='<div class="u18fx-titlebar"><h1>Partidos y resultados</h1><div class="u18fx-actions">'+
 '<button type="button" data-u18-go="pc-notifications">Notificaciones '+fixtureIcon('bell')+'</button>'+
 '<button type="button" data-u18-modal="calendar">Añadir al calendario '+fixtureIcon('calendar')+'</button>'+
 '<button type="button" data-u18-modal="filter">Filtrar '+fixtureIcon('filter')+'</button></div></div>';
 const quickFilters='<div class="u18fx-unified-controls" aria-label="Filtros de partidos"><div class="u18fx-category-pills" role="group" aria-label="Categorías de la Liga">'+
 Object.entries(CAT).map(([k,v])=>'<button type="button" data-u18-cat-quick="'+k+'" class="'+(state.cat===k?'selected':'')+'" aria-pressed="'+(state.cat===k)+'">'+escape(v)+'</button>').join('')+
 '</div><div class="u18fx-status-pills" role="group" aria-label="Tipo de partidos">'+
 pills([['upcoming','Próximos'],['results','Resultados'],['all','Todos']],state.fixtureType,'data-u18-filter')+'</div></div>';
 const modal=state.filterOpen||state.calendarOpen?'<div class="u18-modal-layer" data-u18-dismiss><div class="u18-modal" role="dialog" aria-modal="true" aria-label="'+(state.filterOpen?'Filtrar partidos':'Añadir al calendario')+'">'+
 '<div class="u18-modal-title"><h3>'+(state.filterOpen?'Filtrar':'Añadir al calendario')+'</h3><button type="button" data-u18-modal="close" aria-label="Cerrar">×</button></div>'+
 '<p>'+(state.filterOpen?'Elige los partidos que quieres ver.':'Selecciona un encuentro oficial para añadirlo a tu calendario.')+'</p>'+
 (state.filterOpen?'<div class="u18-radio">'+pills([['all','Todos'],['upcoming','Próximos'],['results','Resultados']],state.fixtureType,'data-u18-filter')+'</div><div class="u18fx-modal-cat">'+catSelect()+'</div>':
 '<div class="u18-modal-list">'+f.filter(x=>x.date&&!x.played).slice(0,24).map(x=>'<button data-u18-calendar="'+escape(x.id)+'">'+crest(x.home)+'<span>'+escape(x.home)+' - '+escape(x.away)+'<small>'+escape(dateLabel(x.day)+' · '+x.time)+'</small></span></button>').join('')+'</div>')+
 '<footer><button class="u18-button" data-u18-modal="close">Cerrar</button></footer></div></div>':'';
 return '<section class="u18-page u18fx-page" aria-label="Partidos y resultados"><header class="u18fx-hero">'+navigation+
 '<div class="u18-bound">'+tabs+actions+'</div>'+(state.fixturesTab==='matches'?dateNav(f):'')+'</header>'+
 '<main class="u18-bound u18fx-content">'+(state.fixturesTab==='matches'?quickFilters+eventCards():bracket())+'</main>'+modal+'</section>';
}
function formForTeam(team, playedMatches){
 const key=norm(team);
 const latest=playedMatches.filter(m=>norm(m.home)===key||norm(m.away)===key)
  .sort((a,b)=>(b.date?.getTime()||0)-(a.date?.getTime()||0)).slice(0,5).reverse();
 const badges=latest.map(m=>{
  const home=norm(m.home)===key,our=home?m.hs:m.as,their=home?m.as:m.hs;
  const status=our>their?'win':our===their?'draw':'loss';
  const label=status==='win'?'Victoria':status==='draw'?'Empate':'Derrota';
  const opponent=home?m.away:m.home;
  return '<span class="u18-form-result u18-result-'+status+'" title="'+escape(label+' '+our+'-'+their+' contra '+opponent)+'" aria-label="'+escape(label+' contra '+opponent)+'">'+(status==='win'?'V':status==='draw'?'E':'D')+'</span>';
 });
 return '<div class="u18-form" role="group" aria-label="Últimos resultados de '+escape(team)+'">'+
  Array(Math.max(0,5-badges.length)).fill('<span class="u18-form-result u18-result-empty" aria-hidden="true"></span>').join('')+
  badges.join('')+'</div>';
}
function simulatedRows(rows,simulated=false){
 let data=rows.slice();
 if(simulated){
  const delta=new Map();
  for(const m of fixtures()){
   const pair=state.scoreOverrides[m.id];
   if(!pair||pair[0]===''||pair[1]==='')continue;
   const a=num(pair[0]),b=num(pair[1]);
   if(a===null||b===null||a<0||b<0||m.played||m.decision?.winner)continue;
   function inc(team,pts,gf,gc){const x=delta.get(norm(team))||{pts:0,gf:0,gc:0,pj:0,win:0,draw:0,loss:0};x.pts+=pts;x.gf+=gf;x.gc+=gc;x.pj++;x.win+=gf>gc?1:0;x.draw+=gf===gc?1:0;x.loss+=gf<gc?1:0;delta.set(norm(team),x);}
   inc(m.home,a>b?3:a===b?1:0,a,b);
   inc(m.away,b>a?3:a===b?1:0,b,a);
  }
  data=data.map(r=>{const d=delta.get(norm(r[1]));if(!d)return r;const c=r.slice();for(const [j,v] of [[2,d.pj],[3,d.win],[4,d.draw],[5,d.loss],[6,d.gf],[7,d.gc],[8,d.gf-d.gc],[9,d.pts]])c[j]=(num(c[j])||0)+v;return c;});
  data.sort((a,b)=>(num(b[9])||0)-(num(a[9])||0)||(num(b[8])||0)-(num(a[8])||0)||(num(b[6])||0)-(num(a[6])||0));
 }
 return data;
}
function standingsTable(rows,simulated=false){
 const data=simulatedRows(rows,simulated);
 const playedMatches=fixtures().filter(m=>m.played&&m.hs!==null&&m.as!==null);
 return '<div class="u18-tablewrap"><table class="u18-table"><thead><tr>'+
 ['#','Equipo','PJ','PG','PE','PP','GF','GC','DG','PTS','Últimos resultados'].map(x=>'<th scope="col">'+x+'</th>').join('')+
 '</tr></thead><tbody>'+data.map((r,i)=>'<tr><td class="u18-place">'+(i+1)+'</td>'+
 '<td class="u18-team"><button type="button" class="u18-team-open" data-u18-team="'+escape(r[1])+'" title="Ver detalles de '+escape(r[1])+'">'+crest(r[1])+'<b>'+escape(r[1])+'</b></button></td>'+
 [2,3,4,5,6,7,8,9].map(j=>'<td'+(j===9?' class="u18-points"':'')+'>'+escape(r[j]===undefined||r[j]===''?'—':r[j])+'</td>').join('')+
 '<td class="u18-form-cell">'+formForTeam(r[1],playedMatches)+'</td></tr>').join('')+
 '</tbody></table></div>';
}
function tiebreakerTable(rows){
 const games=fixtures().filter(m=>m.played&&Number.isFinite(m.hs)&&Number.isFinite(m.as));
 const away=new Map(),recorded=new Map();
 for(const m of games){
  const h=norm(m.home),a=norm(m.away),v=away.get(a)||{goals:0,wins:0};
  recorded.set(h,(recorded.get(h)||0)+1);recorded.set(a,(recorded.get(a)||0)+1);
  v.goals+=m.as;if(m.as>m.hs)v.wins++;away.set(a,v);
 }
 const heads=['#','Equipo','Puntos','Diferencia de goles','Goles marcados','Goles a domicilio','Victorias','Victorias a domicilio'];
 const html=rows.map((r,i)=>{
  const n=norm(r[1]),known=recorded.get(n)||0,pj=num(r[2])||0,full=pj>0&&known>=pj;
  const road=away.get(n)||{goals:0,wins:0};
  const values=[r[9],r[8],r[6],full?road.goals:'—',r[3],full?road.wins:'—'];
  const peers=rows.filter(other=>other!==r&&num(other[9])===num(r[9]));
  let highlight=0;
  if(peers.length){highlight=-1;for(const [column,field] of [[1,8],[2,6]]){if(peers.some(other=>num(other[field])!==num(r[field]))){highlight=column;break;}}}
  const zone=i===0||i===8?'<tr class="u18-criteria-zone"><th colspan="8" scope="rowgroup">POSICIONES '+(i+1)+' A '+Math.min(i===0?8:rows.length,rows.length)+' · '+escape(CAT[state.cat])+'</th></tr>':'';
  return zone+'<tr><td class="u18-place">'+(i+1)+'</td><td class="u18-team"><button type="button" class="u18-team-open" data-u18-team="'+escape(r[1])+'">'+crest(r[1])+'<b>'+escape(r[1])+'</b></button></td>'+
  values.map((v,j)=>'<td'+(j===highlight&&v!=='—'?' class="u18-tie-highlight"':'')+'><span>'+escape(v??'—')+'</span></td>').join('')+'</tr>';
 }).join('');
 return '<div class="u18-criteria-description">Estadísticas para comparar posiciones e igualdad de puntos. La resolución oficial de empates corresponde al reglamento de la Liga.</div>'+
  '<div class="u18-tablewrap u18-criteria-wrap"><table class="u18-table u18-criteria-table"><thead><tr>'+heads.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+html+'</tbody></table></div>'+
  '<div class="u18-criteria-legal"><p>Las clasificaciones son provisionales hasta que la Liga valide los partidos. «—» indica que no se dispone de todos los marcadores necesarios para comprobar los datos de visitante; no significa cero.</p><p>Consulta el <a href="#/rulebook">reglamento vigente de la Liga Juventino Rosas</a> para conocer los criterios y decisiones administrativas aplicables.</p></div>';
}
function simulationRounds(){return [...new Set(fixtures().filter(m=>!m.played&&!m.decision?.winner).map(m=>m.round||'—'))];}
function simulationOutput(){
 const rows=simulatedRows(tableRows(),true);
 if(state.simView==='bracket'){
  const ko=window.LJR_KNOCKOUT,cat=category();
  let board='';
  try{board=ko?.render?.({category:{...cat,standings:[{...cat.standings?.[0],rows}]},categoryId:state.cat,rows:rows.map((r,i)=>({name:r[1],pos:i+1})),simulate:true,showEntrants:true,logoFor:imgOf,stage:state.knockoutStage||'playoff',signature:'simulation|'+state.cat})||'';}catch(_){}
  return '<section class="u18fx-mobile-knockout u18-standings-bracket" aria-label="Cuadro de simulación"><p>Proyección orientativa; los cruces oficiales no cambian.</p>'+(board||'<p>Cuadro por confirmar.</p>')+'</section>';
 }
 const heads=['#','Equipo','PJ','Pts','DG','GF','PG','PE'];
 return '<h3>Clasificación de la fase liga</h3><div class="u18-tablewrap"><table class="u18-table u18-simtable"><thead><tr>'+heads.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td class="u18-team"><button type="button" class="u18-team-open" data-u18-team="'+escape(r[1])+'">'+crest(r[1])+'<b>'+escape(r[1])+'</b></button></td>'+[2,9,8,6,3,4].map(k=>'<td'+(k===9?' class="u18-sim-points"':'')+'>'+escape(r[k]??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function simulation(){
 const rounds=simulationRounds();
 if(!rounds.includes(state.simRound))state.simRound=rounds[0]||'';
 const at=rounds.indexOf(state.simRound);
 const matches=fixtures().filter(m=>!m.played&&!m.decision?.winner&&(m.round||'—')===state.simRound);
 const rank=new Map(tableRows().map((r,i)=>[norm(r[1]),i+1]));
 const team=name=>'<span class="u18-simteam"><small>'+(rank.has(norm(name))?'#'+rank.get(norm(name)):'')+'</small>'+crest(name)+'<b>'+escape(name)+'</b></span>';
 const matchInputs=matches.map(m=>{
 const val=state.scoreOverrides[m.id]||['',''];
 const control=(side,name)=>'<div class="u18-scorestep"><button type="button" data-u18-step="1" data-id="'+escape(m.id)+'" data-side="'+side+'" aria-label="Añadir gol a '+escape(name)+'">+</button><input type="number" min="0" max="99" inputmode="numeric" aria-label="Goles '+escape(name)+'" data-u18-score="'+escape(m.id)+'" data-side="'+side+'" value="'+escape(val[side])+'"><button type="button" data-u18-step="-1" data-id="'+escape(m.id)+'" data-side="'+side+'" aria-label="Restar gol a '+escape(name)+'">−</button></div>';
 return '<div class="u18-simrow">'+team(m.home)+control(0,m.home)+'<i>–</i>'+control(1,m.away)+team(m.away)+'</div>';
 }).join('');
 return '<section class="u18-simpage"><div class="u18-sim-heading"><h2>Simulador</h2>'+catSelect()+'</div><div class="u18-simlayout"><div class="u18-simleft"><div class="u18-simhead"><button type="button" data-u18-round="-1" aria-label="Jornada anterior" '+(at<=0?'disabled':'')+ '><svg class="u18-round-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h3>Jornada '+escape(state.simRound||'—')+'</h3><button type="button" data-u18-round="1" aria-label="Jornada siguiente" '+(at>=rounds.length-1?'disabled':'')+ '><svg class="u18-round-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>'+
 (matchInputs||'<p>No hay partidos pendientes publicados para simular.</p>')+'<button type="button" data-u18-reset>Restablecer</button><p>Marcadores hipotéticos, no oficiales.</p></div>'+
 '<div class="u18-simright"><div class="u18-viewtabs">'+pills([['league','Fase liga'],['bracket','Ver cuadro']],state.simView,'data-u18-sim-view')+'</div><div data-u18-sim-table>'+simulationOutput()+'</div></div></div></section>';
}
function refreshSimulationOutput(){
 const box=document.querySelector('#screen > .u18-root [data-u18-sim-table]');
 if(!box)return;
 box.innerHTML=simulationOutput();
 const ko=box.querySelector('.ljr-knockout');
 if(ko&&window.LJR_KNOCKOUT?.init)window.LJR_KNOCKOUT.init(ko);
 paintPcStandingsBracket(box.closest('.u18-root'));
}
function standingsPage(){
 const categoryOptions=catSelect();
 const tabbar='<div class="u18-switch" role="group" aria-label="Fase de la competición">'+pills([['league','Fase liga'],['knockout','Fase eliminatoria']],state.standTab,'data-u18-stand-tab')+'</div>';
 const simulateAction=state.standTab==='league'?'<div class="u18-sim-actions"><button type="button" class="u18-sim-launch" data-u18-stand-tab="simulator" aria-label="Abrir simulador de resultados">Simulador de resultados</button></div>':'';
 const controls='<div class="u18-controls">'+categoryOptions+
 '<div class="u18-controls-right"><button data-u18-go="pc-fixtures">Ver partidos</button><button data-u18-go="tableExport">Descargar tabla ↓</button></div></div>';
 const rows=tableRows();
 const viewTabs='<div class="u18-viewtabs" role="group" aria-label="Vista de clasificación">'+
 '<button type="button" data-u18-stand-view="table" class="'+(state.standMode==='table'?'selected':'')+'" aria-pressed="'+(state.standMode==='table')+'">Completo</button>'+
 '<button type="button" data-u18-stand-view="criteria" class="'+(state.standMode==='criteria'?'selected':'')+'" aria-pressed="'+(state.standMode==='criteria')+'">Criterios de desempate</button></div>';
 const criteria=rows.length?tiebreakerTable(rows):'<p>La clasificación de esta categoría no está disponible.</p>';
 const content=state.standTab==='knockout'?bracket():state.standTab==='simulator'?simulation():
 '<div class="u18-panel"><div class="u18-blocktitle"><h2>Clasificación de la fase liga</h2><small>'+escape(CAT[state.cat])+'</small></div>'+
 viewTabs+(state.standMode==='criteria'?criteria:(rows.length?standingsTable(rows):'<p>La clasificación de esta categoría no está disponible.</p>'))+
 '<p class="u18-footnote">PJ · partidos; PG · ganados; PE · empates; PP · perdidos; GF/GC · goles; DG · diferencia; PTS · puntos.</p></div>';
 return shell('Clasificación',CAT[state.cat],tabbar+controls+content+simulateAction).replace(/<details class="u18-original"[\s\S]*?<\/details>/,'');
}
function drawsPage(){
 const rows=tableRows(),squads=rows.filter(r=>r[1]).map(r=>r[1]);
 const potSize=Math.max(1,Math.ceil(squads.length/4));
 const potsSection=squads.length?'<section class="u18-draw-pots-section" aria-label="Bombos de clasificación"><div class="u18-draw-pots-head"><h2>Bombos orientativos por clasificación ('+escape(CAT[state.cat])+')</h2><button type="button" class="u18-button" data-u18-go="bracketBuilder">Simular cruces</button></div><div class="u18-draw-pots-grid">'+[0,1,2,3].map(p=>{
  const slice=squads.slice(p*potSize,(p+1)*potSize);
  return '<div class="u18-draw-pot-card"><div class="u18-draw-pot-title"><span>Bombo '+(p+1)+'</span><small>'+slice.length+' clubes</small></div><div class="u18-draw-pot-list">'+(slice.length?slice.map((n,idx)=>'<div class="u18-draw-pot-item"><b>#'+(p*potSize+idx+1)+'</b>'+crest(n)+'<span>'+escape(n)+'</span></div>').join(''):'<div class="u18-draw-pot-item"><span>Por definir</span></div>')+'</div></div>';
 }).join('')+'</div></section>':'';
 const tabs='<div class="u18-drawtabs" role="group" aria-label="Apartados del sorteo">'+
   pills([['results','Resultados'],['updates','Actualizaciones'],['pots','Bombos'],['procedure','Procedimiento']],state.drawTab,'data-u18-draw-tab')+'</div>';
 let detail='';
 if(state.drawTab==='results')detail='<h3>Participantes de la categoría</h3><p>La liga aún no ha publicado un sorteo completo en los datos disponibles. Estos equipos proceden de la clasificación, sin asignarles enfrentamientos.</p>'+
  '<div class="u18-entrants">'+squads.map(n=>'<div>'+crest(n)+'<span>'+escape(n)+'</span></div>').join('')+'</div>';
 if(state.drawTab==='updates')detail='<h3>Actualizaciones oficiales</h3><p>Consulta los reportes de la Liga Juventino Rosas para conocer sorteos, jornadas y enfrentamientos aprobados.</p>'+
  '<a href="https://www.juventinorosasliga.com/reporte-semanal/" rel="noopener noreferrer" target="_blank">Consultar reporte semanal ↗</a>';
 if(state.drawTab==='pots')detail='<h3>Bombos del sorteo</h3><p>No hay bombos oficiales confirmados en la información disponible. Puedes organizar una propuesta editable con los equipos de la liga.</p>'+
  '<button type="button" class="u18-button" data-u18-go="bracketBuilder">Crear sorteo de prueba</button>';
 if(state.drawTab==='procedure')detail='<h3>Procedimiento del sorteo</h3><p>Las reglas y las fechas deben confirmarse con la Liga. El generador sirve para preparar un cuadro editable y exportable; no publica resultados oficiales.</p>'+
  '<button type="button" class="u18-button" data-u18-go="bracketBuilder">Abrir generador</button>';
 const controls='<div class="u18-controls u18-drawcontrols">'+catSelect()+
  '<div class="u18-controls-right"><button type="button" data-u18-go="bracketBuilder">Crear cuadro</button></div></div>';
 const promo='<div class="u18-drawpromo"><img loading="lazy" src="./assets/liga-logo.webp" alt="Escudo de Liga Juventino Rosas">'+
  '<div><strong>LIGA JUVENTINO ROSAS</strong><span>SORTEOS · EQUIPOS · COMPETICIÓN LOCAL</span></div></div>';
 const stage='<div class="u18-drawstage">'+
  '<div class="u18-videotile"><div class="u18-drawcover"><img loading="lazy" src="./assets/home-players-user.png" alt="Fútbol de la Liga Juventino Rosas">'+
  '<span class="u18-drawcover-label">FÚTBOL DE NUESTRA LIGA</span></div>'+
  '<p class="u18-drawcaption">Consulta los sorteos y revive los encuentros de Juventino Rosas.</p>'+
  '<button type="button" data-u18-go="video">Ver Liga TV ↗</button></div>'+
  '<div class="u18-drawright">'+tabs+'<div class="u18-drawdetail">'+detail+'</div></div></div>';
 const recommended='<section class="u18-drawrecommended" aria-label="Recomendado para ti"><h2>Recomendado para ti</h2>'+
  '<div class="u18-drawreccards"><a href="#/pc-fixtures" data-u18-go="pc-fixtures"><img loading="lazy" src="./deportiva-sur-partido.jpg" alt="Campo de fútbol de Juventino Rosas"><span>Calendario de partidos y próximas jornadas <b aria-hidden="true">↗</b></span></a>'+
  '<a href="#/history" data-u18-go="history"><img loading="lazy" src="./assets/history/enhanced-v326/archive-v132/linces-campeon-primera-2026.jpg" alt="Campeones de la Liga Juventino Rosas"><span>Finales y campeones de nuestra liga <b aria-hidden="true">↗</b></span></a></div></section>';
 const legacy='<details class="u18-original"'+(state.showClassic?' open':'')+'><summary>Herramientas de sorteo</summary><button type="button" data-u18-open-draw-original>Mostrar herramientas anteriores</button></details>';
 return shell('Sorteo de la fase liga','Liga Juventino Rosas · '+CAT[state.cat],
  controls+promo+stage+potsSection+legacy+bracket()+recommended)
  .replace(/<details class="u18-original"[^>]*><summary>Ver herramientas originales de esta sección<\/summary>[\s\S]*?<\/details>/,'');
}
// Liga TV PC: real local archive imagery; no fabricated video lengths or results.
const tvArchive='./assets/history/enhanced-v326/archive-v132/';
const vids=[
 ['Destacados','./home-header-original-v775.jpg','video','Clips y transmisiones de la Liga'],
 ['Momentos de la Liga',tvArchive+'linces-campeon-primera-2026.jpg','moments','Recuerdos y celebraciones'],
 ['Partidos clásicos','./assets/history/enhanced-v326/archive-v260/universidad-vs-dinamo-final-veteranos-09-mar-2013.webp','history','Archivo histórico de encuentros'],
 ['Finales',tvArchive+'franco-fc-campeon-de-campeones-2026.jpg','history','Campeones y partidos decisivos'],
 ['Goles destacados','./deportiva-sur-partido.jpg','moments','Momentos de fútbol local'],
 ['Noticias en vídeo',tvArchive+'canchita-deportes-campeon-segunda-2026.jpg','news','Publicaciones y avisos de la Liga']
];
const tvSlides=[
 ['Los mejores momentos','Partidos, finales e historias de Juventino Rosas','./home-header-original-v775.jpg','video'],
 ['Grandes goles','Revive los momentos del fútbol local','./deportiva-sur-partido.jpg','moments'],
 ['Finales de la Liga','Campeones y recuerdos de nuestras competiciones',tvArchive+'linces-campeon-primera-2026.jpg','history'],
 ['Partidos clásicos','Explora el archivo histórico de la Liga',vids[2][1],'history'],
 ['Nuestra Liga','Noticias y publicaciones de Juventino Rosas',vids[5][1],'news']
];

// V15: motion parity with the UEFA reference, only in the PC Liga TV route.
// Native touch/trackpad scrolling stays native; mouse dragging is opt-in.
const tvRailSelector='.u18-video-grid,.u18-tv-collection-rail';
const tvMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let tvDrag=null,tvSwipe=null,tvBlockClick=null,tvNextAt=0;
function tvRoot(){return active()&&route()==='video'?document.querySelector('#screen > .u18-root .u18-tv-uefa'):null;}
function tvSelect(i,manual=false){
 const hero=tvRoot()?.querySelector('.u18-videohero');
 if(!hero||!Number.isInteger(i)||!tvSlides[i])return;
 state.tvSlide=i;tvNextAt=Date.now()+4000;
 hero.innerHTML=tvHero();
 if(!tvMotion?.matches&&hero.animate)hero.animate([{opacity:.65},{opacity:1}],{duration:350,easing:'ease-out'});
 if(manual)hero.querySelector('[data-u18-tv-slide="'+i+'"]')?.focus({preventScroll:true});
}
function tvAutoTick(){
 const hero=tvRoot()?.querySelector('.u18-videohero');
 if(!hero||document.hidden||tvMotion?.matches){tvNextAt=0;return;}
 const rect=hero.getBoundingClientRect();
 if(rect.bottom<=0||rect.top>=innerHeight||hero.contains(document.activeElement)||hero.matches(':hover')&&window.matchMedia?.('(hover: hover)')?.matches||tvSwipe){
  tvNextAt=Date.now()+4000;return;
 }
 if(!tvNextAt){tvNextAt=Date.now()+4000;return;}
 if(Date.now()>=tvNextAt)tvSelect(((state.tvSlide||0)+1)%tvSlides.length);
}
function tvMotionBoot(){
 if(document.getElementById('u18-tv-motion-v15'))return;
 const style=document.createElement('style');style.id='u18-tv-motion-v15';
 style.textContent=`
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa :is(.u18-video-grid,.u18-tv-collection-rail){touch-action:pan-x pan-y!important;overscroll-behavior-inline:contain!important;cursor:grab;user-select:none;-webkit-user-select:none}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa [data-u18-tv-dragging]{scroll-snap-type:none!important;scroll-behavior:auto!important;cursor:grabbing!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa :is(.u18-video-grid,.u18-tv-collection-rail) img{-webkit-user-drag:none;user-select:none}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero{touch-action:pan-y pinch-zoom!important}
@media(prefers-reduced-motion:reduce){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa :is(.u18-video-grid,.u18-tv-collection-rail){scroll-behavior:auto!important}}
`;
 document.head.appendChild(style);
 window.setInterval(tvAutoTick,250);
 document.addEventListener('pointerdown',e=>{
  const root=tvRoot();if(!root||!root.contains(e.target))return;
  const row=e.target.closest(tvRailSelector);
  if(row&&e.pointerType==='mouse'&&e.button===0&&row.scrollWidth>row.clientWidth){
   tvBlockClick=null;tvDrag={row,id:e.pointerId,x:e.clientX,y:e.clientY,left:row.scrollLeft,moved:false};
  }
  const hero=e.target.closest('.u18-videohero');
  if(hero&&e.pointerType==='touch')tvSwipe={id:e.pointerId,x:e.clientX,y:e.clientY};
 },{passive:true});
 document.addEventListener('pointermove',e=>{
  const d=tvDrag;if(!d||d.id!==e.pointerId)return;
  if(!d.row.isConnected||!tvRoot()?.contains(d.row)){tvDrag=null;return;}
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.moved){
   if(Math.abs(dx)<7||Math.abs(dx)<=Math.abs(dy))return;
   d.moved=true;d.row.setAttribute('data-u18-tv-dragging','');
  }
  if(e.cancelable)e.preventDefault();
  d.row.scrollLeft=d.left-dx;
 },{passive:false});
 function finish(e){
  const d=tvDrag;if(d&&d.id===e.pointerId){
   d.row.removeAttribute('data-u18-tv-dragging');
   if(d.moved)tvBlockClick={row:d.row,until:Date.now()+350};
   tvDrag=null;
  }
  const s=tvSwipe;if(s&&s.id===e.pointerId){
   tvSwipe=null;
   const dx=e.clientX-s.x,dy=e.clientY-s.y;
   if(e.type==='pointerup'&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){
    tvSelect(((state.tvSlide||0)+(dx<0?1:-1)+tvSlides.length)%tvSlides.length);
   }
  }
 }
 document.addEventListener('pointerup',finish,{passive:true});
 document.addEventListener('pointercancel',finish,{passive:true});
 document.addEventListener('dragstart',e=>{if(tvRoot()?.contains(e.target)&&e.target.closest(tvRailSelector))e.preventDefault();});
 document.addEventListener('click',e=>{
  if(tvBlockClick&&Date.now()<tvBlockClick.until&&tvBlockClick.row.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
  tvBlockClick=null;
 },true);
 window.addEventListener('blur',()=>{tvDrag?.row.removeAttribute('data-u18-tv-dragging');tvDrag=null;tvSwipe=null;});
}

function tvHero(){
 const at=state.tvSlide||0,v=tvSlides[at];
 const action=v[3]==='video'?'data-u18-show-original':'data-u18-go="'+v[3]+'"';
 return '<img loading="eager" fetchpriority="high" src="'+v[2]+'" alt=""><div class="u18-tv-hero-copy"><h1>'+escape(v[0])+'</h1><p>'+escape(v[1])+'</p><div class="u18-tv-actions"><button type="button" '+action+'><span aria-hidden="true">▶</span> Ver ahora</button><button type="button" class="u18-tv-secondary" data-u18-go="history">Jornadas anteriores</button></div><div class="u18-tv-hero-dots" role="group" aria-label="Destacados">'+tvSlides.map((slide,i)=>'<button type="button" data-u18-tv-slide="'+i+'" aria-label="'+escape(slide[0])+'" aria-pressed="'+(at===i)+'" class="'+(at===i?'active':'')+'"></button>').join('')+'</div></div>';
}
const tvCollections=[
 ['Lo mejor de 2026','Revive las finales, campeones y momentos de las competiciones de la Liga.',[['Linces · Primera Fuerza',tvArchive+'linces-campeon-primera-2026.jpg'],['Franco FC · Campeón de campeones',tvArchive+'franco-fc-campeon-de-campeones-2026.jpg'],['Canchita Deportes · Segunda Fuerza',tvArchive+'canchita-deportes-campeon-segunda-2026.jpg']]],
 ['Lo mejor de 2025','Recuerdos de los equipos y campeonatos del archivo histórico de Juventino Rosas.',[['Boavista FC · Campeón','./assets/history/enhanced-v326/archive-v120/boavista-fc-campeon-2025.jpg'],['Galácticos Pozos · Copa','./assets/history/enhanced-v326/archive-v120/galacticos-pozos-campeon-copa-2025.jpg'],['Juventus · Veteranos 35+','./assets/history/enhanced-v326/archive-v120/juventus-campeon-liga-veteranos-35-2025.jpg']]],
 ['Lo mejor de 2024','Explora los recuerdos de las finales y los protagonistas de aquel año.',[['Promesas · Campeón','./assets/history/enhanced-v326/archive-v117/promesas-campeon-2024.webp'],['Mineros · Finalista','./assets/history/enhanced-v326/archive-v117/mineros-finalista-2024.webp'],['Linces · Copa','./assets/history/enhanced-v326/archive-v202/linces-campeon-copa-04-mar-2024.webp']]]
];
function tvCollectionsMarkup(){
 return '<div class="u18-tv-collections" aria-label="Colecciones históricas">'+tvCollections.map((v,i)=>{
 const id='archive-'+i;
 return '<section class="u18-tv-collection"><div class="u18-tv-collection-intro"><h2>'+escape(v[0])+'</h2><p>'+escape(v[1])+'</p></div><div class="u18-tv-collection-rail" id="u18-tv-row-'+id+'">'+v[2].map(([title,src])=>'<button type="button" class="u18-tv-collection-card" data-u18-go="history" aria-label="'+escape(title)+' · Archivo histórico"><img loading="lazy" decoding="async" src="'+src+'" alt=""><span class="u18-tv-collection-tag">Archivo histórico</span><strong>'+escape(title)+'</strong></button>').join('')+'</div><button type="button" class="u18-tv-arrow u18-tv-collection-prev" data-u18-tv-shift="-1" data-u18-tv-target="'+id+'" aria-label="Colección anterior">‹</button><button type="button" class="u18-tv-arrow u18-tv-collection-next" data-u18-tv-shift="1" data-u18-tv-target="'+id+'" aria-label="Colección siguiente">›</button></section>';
 }).join('')+'</div>';
}
function videoPage(){
 const rows=[
  {title:'Selección del editor',cards:[vids[0],vids[1],vids[3],vids[5]]},
  {title:'Grandes goles de la Liga',cards:[vids[4],vids[1],vids[0],vids[5]]},
  {title:'Resúmenes ampliados',cards:[vids[3],vids[2],vids[0],vids[1]]},
  {title:'Partidos completos',cards:[vids[2],vids[3],vids[0],vids[1]]}
 ];
 const action=v=>v[2]==='video'?'data-u18-show-original':'data-u18-go="'+v[2]+'"';
 const card=v=>'<button class="u18-videocard" type="button" '+action(v)+' aria-label="'+escape(v[0]+': '+v[3])+'"><span class="u18-poster"><img loading="lazy" decoding="async" src="'+v[1]+'" alt=""><span class="u18-tv-poster-title"><b>'+escape(v[0])+'</b><small>LIGA JUVENTINO ROSAS</small></span><span class="u18-poster-play" aria-hidden="true">▶</span></span></button>';
 const rail=(section,i)=>'<section class="u18-tv-rail" data-u18-tv-rail="'+i+'"><div class="u18-video-title"><h2>'+section.title+'</h2></div><div class="u18-tv-carousel"><button type="button" class="u18-tv-arrow" data-u18-tv-shift="-1" data-u18-tv-target="'+i+'" aria-label="Desplazar hacia atrás">‹</button><div class="u18-video-grid" id="u18-tv-row-'+i+'">'+section.cards.map(card).join('')+'</div><button type="button" class="u18-tv-arrow" data-u18-tv-shift="1" data-u18-tv-target="'+i+'" aria-label="Desplazar hacia adelante">›</button></div></section>';
 return '<section class="u18-video u18-tv-uefa"><div class="u18-videohero">'+tvHero()+'</div><div class="u18-bound">'+rows.map(rail).join('')+tvCollectionsMarkup()+'<button type="button" class="u18-video-archive" data-u18-toggle-archive aria-expanded="'+state.showClassic+'">'+(state.showClassic?'Ocultar reproductor':'Ver archivo de vídeos')+' <span aria-hidden="true">›</span></button><nav class="u18-tv-related" aria-label="Multimedia de la Liga"><button type="button" data-u18-go="moments">Momentos y galería</button><button type="button" data-u18-go="matchday">Jornada animada</button><button type="button" data-u18-go="history">Vídeos históricos</button></nav></div></section>';
}
function teamsData(){
 const all=new Map();
 for(const [id,c] of Object.entries(source()?.categories||{})){
  if(state.teamsCat!=='all'&&id!==state.teamsCat)continue;
  const add=n=>{
   n=String(n||'').trim();if(!n)return;
   const key=norm(n);if(!all.has(key))all.set(key,n);
  };
  for(const g of c.standings||[])for(const r of g.rows||[])if(Array.isArray(r))add(r[1]);
  for(const g of c.fixtures||[])for(const r of g.rows||[])if(Array.isArray(r)){add(r[2]);add(r[6]);}
 }
 const arr=[...all.values()].filter(n=>norm(n).includes(norm(state.teamsQuery)));
 return arr.sort((a,b)=>a.localeCompare(b,'es-MX'));
}
function teamsPage(){
 const arr=teamsData(),groups=new Map();
 arr.forEach(n=>{const letter=n.normalize('NFD').replace(/[\u0300-\u036f]/g,'')[0]?.toUpperCase()||'#';if(!groups.has(letter))groups.set(letter,[]);groups.get(letter).push(n);});
 const body='<div class="u18-teamtools"><h2>Equipos</h2><div><input data-u18-team-query type="search" placeholder="Buscar" value="'+escape(state.teamsQuery)+'" aria-label="Buscar equipo">'+
 '<select data-u18-teams-cat aria-label="Categoría">'+
 '<option value="all"'+(state.teamsCat==='all'?' selected':'')+'>Todas las categorías</option>'+
 Object.entries(CAT).map(([id,name])=>'<option value="'+id+'"'+(state.teamsCat===id?' selected':'')+'>'+escape(name)+'</option>').join('')+
 '</select></div></div><p class="u18-teamcount">'+arr.length+' equipos encontrados · Fuente de equipos de la Liga Juventino Rosas.</p>'+
 ([...groups].length?[...groups].map(([letter,names])=>
 '<div class="u18-letter"><h3>'+escape(letter)+'</h3><div class="u18-clubgrid">'+names.map(n=>'<button type="button" data-u18-team="'+escape(n)+'">'+crest(n)+
 '<span>'+escape(n)+'</span></button>').join('')+'</div></div>').join(''):'<p class="u18-empty-state">No hay equipos oficiales que coincidan con la búsqueda.</p>');
 return shell('Equipos','Directorio de clubes',body,false);
}
function aboutPage(){
 const cards=[
 ['Guía de campos','Consulta las sedes y sus accesos.','venues','./deportiva-sur-partido.jpg'],
 ['Reglamento','Normas oficiales de la Liga Juventino Rosas.','rulebook','./home-feature-reference.webp'],
 ['Historia de la Liga','Temporadas, finales y campeones.','history','./assets/home-players-user.png'],
 ['Partidos importantes','Consulta el calendario oficial de encuentros.','pc-fixtures','./deportiva-sur-partido.jpg'],
 ['Estadísticas y clasificación','Datos verificados por categoría.','pc-data','./home-feature-reference.webp'],
 ['Vídeos de la Liga','Jugadas, momentos y recuerdos.','video','./video-hero-reference.webp'],
 ['Noticias y avisos','Comunicados oficiales de la competición.','news','./deportiva-sur-partido.jpg'],
 ['Más títulos','Consulta el archivo de reconocimientos.','history','./assets/liga-logo.webp']
 ];
 return shell('Sobre','Liga Juventino Rosas, Guanajuato',
 '<div class="u18-aboutgrid">'+cards.map(([title,detail,r,img])=>'<button type="button" data-u18-go="'+r+'" class="u18-aboutcard">'+
 '<img loading="lazy" src="'+img+'" alt=""><span><b>'+escape(title)+'</b><small>'+escape(detail)+'</small></span><em aria-hidden="true">›</em></button>').join('')+'</div>',false);
}
function markup(){return route()==='pc-fixtures'?fixturesPage():route()==='pc-standings'?standingsPage():route()==='pc-simulator'?simulation():route()==='pc-draws'?drawsPage():route()==='teams'?teamsPage():route()==='about'?aboutPage():videoPage();}
function paintPcStandingsBracket(root){
 if(!['pc-standings','pc-simulator'].includes(route())||!desktop()||!root)return;
 const bracket=root.querySelector('.u18-standings-bracket');
 if(!bracket)return;
 const apply=(nodes,properties)=>{
  for(const node of nodes)for(const [name,value] of Object.entries(properties))
   node.style.setProperty(name,value,'important');
 };
 const within=selector=>Array.from(bracket.querySelectorAll(selector));
 const canvas='#f2f3f8',ink='#273849';
 apply([root,...Array.from(root.querySelectorAll('.u18-page,.u18-body'))],{
  'background':canvas,'background-image':'none'
 });
 apply([bracket,...within('.ljr-knockout,.ljr-ko-board,.ljr-ko-scroll,.ljr-ko-track,.ljr-ko-column,.ljr-ko-round')],{
  'background':canvas,'background-image':'none','color':ink
 });
 apply(within('.ljr-knockout'),{
  '--ko-ground':canvas,'--ko-card':'#fff','--ko-muted':'#8290a0','--ko-cyan':'#1358d6'
 });
 apply(within('.ljr-ko-card,.ljr-ko-club'),{
  'background':'#fff','background-image':'none','color':ink
 });
 apply(within('.ljr-ko-rail span,.ljr-ko-versus'),{
  'background':canvas,'color':'#8895a6'
 });
 apply(within('.ljr-ko-club strong,.ljr-ko-opponent b'),{'color':ink});
 apply(within('.ljr-ko-date,.ljr-ko-note,.ljr-ko-winner strong'),{'color':'#7f8c9d'});
}
function repaint(){
 const original=document.querySelector('#screen > .u18-root');
 if(!original||!active())return;
 const seen=document.activeElement?.matches?.('[data-u18-score]')?{id:document.activeElement.dataset.u18Score,side:document.activeElement.dataset.side}:null;
 const earlier=original.querySelector('.u18fx-mobile-knockout .ljr-knockout');
 if(earlier?.dataset.koStage)state.knockoutStage=earlier.dataset.koStage;
 original.innerHTML=markup();
 const ko=original.querySelector('.u18fx-mobile-knockout .ljr-knockout');
 if(ko&&window.LJR_KNOCKOUT?.init)window.LJR_KNOCKOUT.init(ko);
 paintPcStandingsBracket(original);
 if(seen)original.querySelector('[data-u18-score="'+seen.id+'"][data-side="'+seen.side+'"]')?.focus();
}
function isolateFixturesLegacy(screen,enabled){
 if(!screen)return;
 for(const child of Array.from(screen.children)){
  if(child.classList?.contains('u18-root'))continue;
  if(enabled){
   if(child.dataset.u18PcLegacyHidden!=='1'){
    child.dataset.u18PcLegacyHidden='1';
    child.dataset.u18PcLegacyDisplay=child.style.getPropertyValue('display')||'';
    child.dataset.u18PcLegacyPriority=child.style.getPropertyPriority('display')||'';
    child.dataset.u18PcLegacyAria=child.getAttribute('aria-hidden')??'';
    child.dataset.u18PcLegacyInert=child.hasAttribute('inert')?'1':'0';
   }
   child.style.setProperty('display','none','important');
   child.setAttribute('aria-hidden','true');
   child.setAttribute('inert','');
  }else if(child.dataset.u18PcLegacyHidden==='1'){
   const display=child.dataset.u18PcLegacyDisplay,priority=child.dataset.u18PcLegacyPriority;
   if(display)child.style.setProperty('display',display,priority);
   else child.style.removeProperty('display');
   if(child.dataset.u18PcLegacyAria)child.setAttribute('aria-hidden',child.dataset.u18PcLegacyAria);
   else child.removeAttribute('aria-hidden');
   if(child.dataset.u18PcLegacyInert==='0')child.removeAttribute('inert');
   for(const key of ['u18PcLegacyHidden','u18PcLegacyDisplay','u18PcLegacyPriority','u18PcLegacyAria','u18PcLegacyInert'])
    delete child.dataset[key];
  }
 }
}
function sync(){
 const screen=document.getElementById('screen');
 if(!active()||!screen){
  isolateFixturesLegacy(screen,false);
  document.documentElement.classList.remove('ljpc18-active');
  delete document.documentElement.dataset.ljpc18Route;
  screen?.querySelector(':scope > .u18-root')?.remove();
  currentRoute='';return;
 }
 if(currentRoute!==route()){
  currentRoute=route();state.showClassic=false;state.chosenDays=[];chooseCat();
  if(currentRoute==='pc-standings'&&window.__LJPC_OPEN_SIMULATOR__){state.standTab='simulator';window.__LJPC_OPEN_SIMULATOR__=false;}else if(currentRoute==='pc-standings')state.standTab='league';
  if(currentRoute==='pc-fixtures')try{window.scrollTo({top:0,behavior:'instant'});}catch(_){}
  screen.querySelector(':scope > .u18-root')?.classList.remove('u18-show-classic');
 }
 if(route()==='video')tvMotionBoot();
 if(!document.documentElement.classList.contains('ljpc18-active'))document.documentElement.classList.add('ljpc18-active');
 if(document.documentElement.dataset.ljpc18Route!==route())document.documentElement.dataset.ljpc18Route=route();
 let root=screen.querySelector(':scope > .u18-root');
 if(!root){root=document.createElement('div');root.className='u18-root';screen.prepend(root);lastRef=null;}
 if(route()==='pc-fixtures'&&screen.firstElementChild!==root)screen.prepend(root);
 isolateFixturesLegacy(screen,route()==='pc-fixtures'||route()==='pc-standings'||route()==='pc-simulator'||(route()==='pc-draws'&&!state.showClassic)||(route()==='video'&&!state.showClassic));
 const signature=route()==='video'?'video|stable':route()+'|'+state.cat+'|'+(source()?'loaded':'missing');
 if((route()!=='video'&&lastRef!==root.dataset.loaded)||root.children.length===0||root.dataset.signature!==signature){
  root.dataset.signature=signature;root.dataset.loaded=source()?'loaded':'missing';
  const needsOfficial=!['video','about'].includes(route());
  root.innerHTML=(!needsOfficial||source())?markup():'<div class="u18-loading">Cargando datos oficiales de la Liga…</div>';
  const ko=root.querySelector('.u18fx-mobile-knockout .ljr-knockout');
  if(ko&&window.LJR_KNOCKOUT?.init)window.LJR_KNOCKOUT.init(ko);
  paintPcStandingsBracket(root);
  lastRef=root.dataset.loaded;
 }
 if(!['video','about'].includes(route())&&!source())load();
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;sync()})}
function localClick(e){
 const button=e.target.closest?.('.u18-root button, .u18-root [data-u18-dismiss]');
 if(!button)return;
 const command=button.closest('button')||button;
 if(command.closest('.ljr-ko-tabs'))return;
 if(command.matches('[data-u18-dismiss]')){
  if(e.target!==command)return;
  state.filterOpen=false;state.calendarOpen=false;repaint();return;
 }
 e.preventDefault();
 e.stopPropagation();
 const d=command.dataset;
 if(d.u18Go){go(d.u18Go);return;}
 if(d.u18Team){const team=d.u18Team;try{if(typeof window.LJR_OFFICIAL_API?.openTeam==='function'){window.LJR_OFFICIAL_API.openTeam(team);return;}localStorage.setItem('v62-team-name',team);}catch(_){}go('teamDetail');return;}
 if(d.u18ToggleArchive!==undefined||d.u18ShowOriginal!==undefined&&route()==='video'){
  const root=document.querySelector('#screen > .u18-root');
  if(!root)return;
  state.showClassic=d.u18ToggleArchive!==undefined?!state.showClassic:true;
  root.classList.toggle('u18-show-classic',state.showClassic);
  isolateFixturesLegacy(root.parentElement,!state.showClassic);
  const toggle=root.querySelector('[data-u18-toggle-archive]');
  if(toggle){toggle.setAttribute('aria-expanded',String(state.showClassic));toggle.innerHTML=(state.showClassic?'Ocultar reproductor':'Ver archivo de vídeos')+' <span aria-hidden="true">›</span>';}
  if(state.showClassic){const legacy=root.parentElement.querySelector('#v105-bottom[data-v105-route="video"]')||Array.from(root.parentElement.children).find(el=>el!==root&&el.getBoundingClientRect().height>0);legacy?.scrollIntoView({behavior:'smooth',block:'start'});}
  return;
 }
 if(d.u18ShowOriginal!==undefined){
  state.showClassic=true;
  const root=document.querySelector('#screen > .u18-root');
  root?.classList.add('u18-show-classic');
  if(route()==='video'){const legacy=Array.from(root?.parentElement?.children||[]).find(el=>el!==root&&el.getBoundingClientRect().height>0);if(legacy){legacy.scrollIntoView({behavior:'smooth',block:'start'});return;}}
  root?.scrollIntoView({behavior:'smooth',block:'start'});
  return;
 }
 if(d.u18FixtureTab){state.fixturesTab=d.u18FixtureTab;repaint();return;}
 if(d.u18DateShift!==undefined){
  const days=[...new Set(fixtures().filter(m=>m.day).map(m=>m.day))].sort();
  if(!days.length)return;
  const at=days.indexOf(state.chosenDays[0]);
  const step=Number(d.u18DateShift)<0?-1:1;
  const next=at<0?(step<0?days.length-1:0):Math.min(days.length-1,Math.max(0,at+step));
  state.chosenDays=[days[next]];repaint();return;
 }
 if(d.u18OpenMatch){
  const m=fixtures().find(x=>x.id===d.u18OpenMatch);if(!m)return;
  try{sessionStorage.setItem('lj-match-detail',JSON.stringify({
   id:m.id,from:'#/pc-fixtures',home:m.home,away:m.away,
   date:m.day?m.day.split('-').reverse().join('/'):'',time:m.time,
   venue:m.venue,category:CAT[state.cat],jornada:'Jornada '+m.round
  }));}catch(_){}
  go('match');return;
 }
 if(d.u18Round!==undefined){const rounds=simulationRounds();const next=rounds.indexOf(state.simRound)+Number(d.u18Round);if(rounds[next]){state.simRound=rounds[next];repaint();}return;}
 if(d.u18SimView){state.simView=d.u18SimView;repaint();return;}
 if(d.u18Step!==undefined){const id=d.id,side=Number(d.side);if(!fixtures().some(m=>m.id===id&&!m.played&&!m.decision?.winner)||![0,1].includes(side))return;const pair=state.scoreOverrides[id]||['',''];pair[side]=String(Math.max(0,Math.min(99,(num(pair[side])||0)+Number(d.u18Step))));if(pair[1-side]==='')pair[1-side]='0';state.scoreOverrides[id]=pair;for(const input of document.querySelectorAll('[data-u18-score]'))if(input.dataset.u18Score===id)input.value=pair[Number(input.dataset.side)];refreshSimulationOutput();return;}
 if(d.u18StandTab){if(d.u18StandTab==='simulator'){go('pc-simulator');return;}state.standTab=d.u18StandTab;repaint();return;}
 if(d.u18StandView){state.standMode=d.u18StandView==='criteria'?'criteria':'table';repaint();return;}
 if(d.u18DrawTab){state.drawTab=d.u18DrawTab;repaint();return;}
 if(d.u18OpenDrawOriginal!==undefined&&route()==='pc-draws'){state.showClassic=true;isolateFixturesLegacy(document.getElementById('screen'),false);return;}
 if(d.u18TvSlide!==undefined){tvSelect(Number(d.u18TvSlide),true);return;}
 if(d.u18TvShift){const row=document.getElementById('u18-tv-row-'+String(d.u18TvTarget||''));if(row){row.scrollBy({left:Number(d.u18TvShift)*Math.max(240,row.clientWidth*.76),behavior:tvMotion?.matches?'instant':'smooth'});}return;}
 if(d.u18VideoTab){state.videoTab=d.u18VideoTab;repaint();return;}
 if(d.u18Modal){state.filterOpen=d.u18Modal==='filter';state.calendarOpen=d.u18Modal==='calendar';repaint();return;}
 if(d.u18CatQuick){keepCat(d.u18CatQuick);state.scoreOverrides={};repaint();return;}
 if(d.u18Filter){state.fixtureType=d.u18Filter;state.filterOpen=false;repaint();return;}
 if(d.u18Day!==undefined){state.chosenDays=d.u18Day?[d.u18Day]:[];repaint();return;}
 if(d.u18Reset!==undefined){state.scoreOverrides={};repaint();return;}
 if(d.u18Calendar){
  const m=fixtures().find(x=>x.id===d.u18Calendar);
  if(!m?.date)return;
  const end=new Date(m.date.getTime()+120*60*1000),iso=t=>t.toISOString().replace(/[-:]|\.\d{3}/g,'');
  const t=x=>String(x||'').replace(/[\\,;]/g,'\\$&').replace(/\n/g,'\\n');
  const calendar='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//LJR//PC//ES\r\nBEGIN:VEVENT\r\nUID:ljr-'+t(m.id)+'@juventinorosasliga.com\r\nDTSTAMP:'+iso(new Date())+'\r\nDTSTART:'+iso(m.date)+'\r\nDTEND:'+iso(end)+'\r\nSUMMARY:'+t(m.home+' vs '+m.away)+'\r\nLOCATION:'+t(m.venue)+'\r\nDESCRIPTION:'+t('Liga Juventino Rosas · '+CAT[state.cat]+' · Jornada '+m.round)+'\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
  const url=URL.createObjectURL(new Blob([calendar],{type:'text/calendar;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='liga-partido-'+m.id+'.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500);
  state.calendarOpen=false;repaint();
 }
}
function localInput(e){
 if(e.target.matches?.('[data-u18-teams-cat]')){state.teamsCat=e.target.value;repaint();return;}
 if(e.target.matches?.('[data-u18-team-query]')){
  const p=e.target.selectionStart;state.teamsQuery=e.target.value;repaint();
  const n=document.querySelector('#screen > .u18-root [data-u18-team-query]');
  n?.focus();try{n?.setSelectionRange(p,p)}catch(_){}return;
 }
 if(e.target.matches?.('[data-u18-cat]')){keepCat(e.target.value);state.scoreOverrides={};repaint();return;}
 if(e.target.matches?.('[data-u18-score]')){
  const id=e.target.dataset.u18Score,s=+e.target.dataset.side;
  const pair=state.scoreOverrides[id]||['',''];pair[s]=e.target.value===''?'':String(Math.max(0,Math.min(99,Math.floor(Number(e.target.value)||0))));e.target.value=pair[s];state.scoreOverrides[id]=pair;
  refreshSimulationOutput();
 }
}
document.addEventListener('click',e=>{if(!active()||!e.target.closest?.('.u18-root'))return;localClick(e);});
document.addEventListener('change',e=>{if(active())localInput(e)});
document.addEventListener('input',e=>{if(active()&&e.target.matches?.('[data-u18-score],[data-u18-team-query]'))localInput(e)});
window.addEventListener('ljpc:open-simulator',()=>{if(active()&&route()==='pc-standings')go('pc-simulator');});
window.addEventListener('hashchange',schedule);
window.addEventListener('resize',schedule);
window.addEventListener('ljr:official-data',()=>{db=null;lastRef=null;schedule();});
function boot(){
 if(desktop())tvMotionBoot();
 schedule();
 if(typeof MutationObserver==='function')new MutationObserver(()=>{
  if(active()&&(!document.documentElement.classList.contains('ljpc18-active')||document.documentElement.dataset.ljpc18Route!==route()))schedule();
 }).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-ljpc18-route']});
 const screen=document.getElementById('screen');
 if(screen&&typeof MutationObserver==='function')new MutationObserver(schedule).observe(screen,{childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
