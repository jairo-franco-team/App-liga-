/* Public league dashboard and reports: verified sporting facts only, no private or administrative data. */
(function(root){
'use strict';
const labels={'3':'Primera Fuerza','4':'Segunda Fuerza','5':'Intermedia','2':'Veteranos 35+','1':'Veteranos 50+'};
const seasons={'3':'3','4':'5','5':'4','2':'6','1':'2'};
const order=['3','5','4','2','1'], valid=id=>order.includes(String(id));
const official='https://www.juventinorosasliga.com';
function validSnapshot(x){
 return x?.version===1&&typeof x.verifiedOn==='string'&&order.every(id=>{const r=x.categories?.[id];return r&&r.counts?.length===4&&r.counts.every(n=>Number.isInteger(n)&&n>=0)&&['goals','regular','finals','recent','yellow','red'].every(k=>Array.isArray(r[k]))&&r.goals.every(a=>a.length===2&&typeof a[0]==='string'&&Number.isInteger(a[1]))&&['regular','finals','yellow','red'].every(k=>r[k].every(a=>a.length===3&&a.slice(0,2).every(v=>typeof v==='string')&&Number.isInteger(a[2])))&&r.recent.every(a=>a.length===5&&a.slice(0,4).every(v=>typeof v==='string')&&Number.isInteger(a[4])&&a[4]>0)});
}
function fixtureRows(raw,id){
 const tables=raw?.categories?.[id]?.fixtures;const rows=Array.isArray(tables)?tables.flatMap(t=>Array.isArray(t?.rows)?t.rows:[]):[];
 return rows.filter(r=>Array.isArray(r)&&r.length>=9).map(r=>({categoryId:String(id),category:labels[id]||'',round:String(r[1]??''),home:String(r[2]??''),away:String(r[6]??''),homeScore:String(r[3]??''),awayScore:String(r[5]??''),field:String(r[7]??''),date:String(r[8]??'')}));
}
function fixtureScore(r){return /^\d+$/.test(r.homeScore)&&/^\d+$/.test(r.awayScore)?r.homeScore+' – '+r.awayScore:([r.homeScore,r.awayScore].some(v=>/^\d+$/.test(v))?r.homeScore+' – '+r.awayScore+' · sin confirmar':'Sin marcador confirmado')}
function fixtureIso(value){
 const m=String(value??'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?=\s|$)/);
 if(!m)return '';
 const day=+m[1],month=+m[2],year=+m[3],d=new Date(Date.UTC(year,month-1,day));
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?m[3]+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'):'';
}
function weekRange(date=new Date()){
 const start=new Date(date.getFullYear(),date.getMonth(),date.getDate()-((date.getDay()+6)%7),12);
 const end=new Date(start.getFullYear(),start.getMonth(),start.getDate()+6,12);
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 return [iso(start),iso(end)];
}
function filterDateRange(rows,from,to){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)return [];
 return rows.filter(r=>{const d=fixtureIso(r.date);return d&&d>=from&&d<=to}).sort((a,b)=>fixtureIso(a.date).localeCompare(fixtureIso(b.date))||a.category.localeCompare(b.category));
}
function reportCSV(rows){
 const escape=v=>'"'+String(v??'').replace(/^[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
 return '\uFEFF'+[['Categoría','Jornada','Local','Visitante','Marcador publicado','Cancha','Fecha y hora'],...rows.map(r=>[r.category,r.round,r.home,r.away,fixtureScore(r),r.field,r.date])].map(r=>r.map(escape).join(',')).join('\r\n');
}
const model={labels,seasons,validSnapshot,fixtureRows,fixtureScore,fixtureIso,weekRange,filterDateRange,reportCSV};
if(typeof module==='object'&&module.exports)module.exports=model;
if(!root?.document)return;
if(root.LJR_LEAGUE_SUMMARY)return;
root.LJR_LEAGUE_SUMMARY=model;
const doc=root.document, routes=new Set(['home','competition','pc-fixtures','standings','pc-standings']);
const route=()=>String(root.location.hash||'').replace(/^#\/?/,'').split('?')[0]||'home';
const pc=()=>doc.documentElement.classList.contains('ljpc-unified-pc')&&doc.body.classList.contains('lj-desktop');
const get=(storage,key)=>{try{return root[storage].getItem(key)||''}catch{return ''}};
const put=(storage,key,value)=>{try{root[storage].setItem(key,value)}catch{}};
const current=r=>{const value=r==='home'?get('localStorage','ljr-champion-category'):pc()?get('sessionStorage','ljpc-selected-category'):get('localStorage','v12-fixture-cat')||get('localStorage','v62-category');return valid(value)?value:'3'};
const el=(tag,klass,txt)=>{const n=doc.createElement(tag);if(klass)n.className=klass;if(txt!==undefined)n.textContent=txt;return n};
const button=(value,handler,active)=>{const b=el('button','',value);b.type='button';if(active!==undefined)b.setAttribute('aria-pressed',String(active));b.addEventListener('click',handler);return b};
const link=(href,label,local=false)=>{const a=el('a','ljr-summary-button',label);a.href=href;if(!local){a.target='_blank';a.rel='noopener noreferrer'}return a};
const p=txt=>el('p','ljr-summary-note',txt);
const line=(name,sub,value)=>{const row=el('div','ljr-summary-row'),label=el('div','ljr-summary-name',name);if(sub)label.append(el('small','',sub));row.append(label,el('strong','ljr-summary-score',value));return row};
const select=(label,options,value,change)=>{const s=el('select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=el('option','',t);o.value=v;s.append(o)}s.value=value;s.addEventListener('change',()=>change(s.value));return s};
const group=()=>el('div','ljr-summary-links');
let [reportFrom,reportTo]=weekRange();
let reportMode='round',allWeekly=false,liveAttemptFinished=false;
let snapshot=null,live=null,failed=false,tab='goals',phase='regular',round='all',team='',sig='',queued=false,lastId='',lastRoute='',region,revision=0;
function update(){
 const r=route(),screen=doc.getElementById('screen');
 region=doc.getElementById('ljr-league-summary')||region;
 if(!routes.has(r)||!screen?.firstElementChild||doc.documentElement.classList.contains('ljr-preboot')){region?.remove();sig='';return}
 const id=current(r);
 if(lastId!==id||lastRoute!==r){round='all';team='';lastId=id;lastRoute=r;}
 if(!region){region=el('section');region.id='ljr-league-summary';region.setAttribute('aria-label','Resumen oficial de la liga')}
 const now=JSON.stringify([r,id,tab,phase,round,team,revision,failed,reportMode,reportFrom,reportTo,allWeekly]);
 if(now!==sig||!region.firstElementChild){sig=now;render(id,r)}
 if(pc()){
  const anchor=doc.getElementById('ljr-current-champions')||doc.getElementById('ljr-pc-public-extras')||doc.getElementById('ljpc-unified-pc-footer');
  if(region.parentElement!==doc.body){if(anchor?.parentElement===doc.body)anchor.before(region);else doc.body.append(region)}
 }else{
  const anchor=screen.querySelector('#ljr-current-champions')||screen.querySelector('#ljr-public-advertisements');
  if(anchor){if(region.parentElement!==screen||!(region.compareDocumentPosition(anchor)&Node.DOCUMENT_POSITION_FOLLOWING))anchor.before(region)}
  else if(region.parentElement!==screen)screen.append(region);
 }
}
function render(id,r){
 const data=snapshot?.categories?.[id],head=el('div','ljr-summary-header');
 head.append(el('h2','','Resumen oficial'));
 if(r==='home'){
  head.append(select('Categoría del resumen oficial',order.map(k=>[k,labels[k]]),id,v=>{put('localStorage','ljr-champion-category',v);update();root.dispatchEvent(new Event('storage'));region.querySelector('select')?.focus()}));
 }else head.append(el('strong','',labels[id]));
 region.replaceChildren(head);
 if(!data){region.append(p(failed?'No se pudo cargar el resumen verificado. Consulta la fuente oficial.':'Consultando resumen oficial…'),link(official+'/?categoria='+id,'Abrir fuente oficial'));return}
 const counts=el('div','ljr-summary-counts');
 ['Equipos','Partidos jugados','Partidos pendientes','Jugadores'].forEach((label,i)=>{const tile=el('div','ljr-summary-stat');tile.append(el('strong','',String(data.counts[i])),el('span','',label));counts.append(tile)});
 region.append(counts);
 const tabs=el('div','ljr-summary-tabs');tabs.setAttribute('aria-label','Secciones del resumen');
 for(const [value,label] of [['goals','Goleo'],['recent','Resultados'],['discipline','Disciplina'],['reports','Reportes']]){
  tabs.append(button(label,()=>{tab=value;update();[...region.querySelectorAll('.ljr-summary-tabs button')].find(b=>b.textContent===label)?.focus()},tab===value));
 }
 region.append(tabs);
 const panel=el('div','ljr-summary-panel');panel.setAttribute('aria-label',{'goals':'Goleadores y equipos','recent':'Resultados recientes','discipline':'Disciplina de la última jornada publicada','reports':'Reportes deportivos'}[tab]);
 if(tab==='goals'){
  const phaseBar=el('div','ljr-summary-tabs');
  phaseBar.append(button('Temporada regular',()=>{phase='regular';update()},phase==='regular'),button('Finales / Liguilla',()=>{phase='finals';update()},phase==='finals'),button('Equipos con más goles',()=>{phase='teams';update()},phase==='teams'));panel.append(phaseBar);
  const rows=phase==='teams'?data.goals:data[phase];
  if(!rows.length)panel.append(p('No hay goleo de finales publicado para esta categoría.'));
  rows.forEach((a,i)=>panel.append(phase==='teams'?line((i+1)+'. '+a[0],'',a[1]+' goles'):line((i+1)+'. '+a[0],a[1],a[2]+' goles')));
  panel.append(link(official+'/tabla-goleo/?categoria='+id,'Ver tabla de goleo oficial'));
 }else if(tab==='recent'){
  panel.append(el('h3','','Resultados recientes'));
  for(const a of data.recent){const row=line(a[0]+' · '+a[1],a[3],a[2]);const l=link(official+'/cedula-arbitral/'+a[4]+'/','Ver cédula');const sub=el('small');sub.append(l);row.firstElementChild.append(sub);panel.append(row)}
  if(!data.recent.length)panel.append(p('No hay resultados recientes publicados.'));
  panel.append(link(official+'/reportes/jornadas/completo/?temporada='+seasons[id],'Todos los juegos oficiales'));
 }else if(tab==='discipline'){
  panel.append(p('Tarjetas de la fase o jornada más reciente mostrada por la fuente; no son los totales acumulados.'));
  for(const [k,label] of [['yellow','Amarillas'],['red','Rojas']]){panel.append(el('h3','',label));if(!data[k].length)panel.append(p('Sin tarjetas '+label.toLowerCase()+' en el resumen publicado.'));else data[k].forEach(a=>panel.append(line(a[0],a[1],String(a[2]))))}
  const links=group();links.append(link(official+'/tabla-tarjetas/?categoria='+id,'Tabla de tarjetas'),link(official+'/tabla-castigados/?categoria='+id,'Castigados oficiales'));panel.append(links);
  if(data.suspensionsPublished)panel.append(p('La fuente muestra sanciones en esta categoría; consulta la lista oficial.'));
 }else{
  const weekly=reportMode==='week',rows=weekly&&allWeekly?order.flatMap(k=>fixtureRows(live,k)):fixtureRows(live,id);
  const modes=el('div','ljr-summary-tabs');
  modes.append(button('Por jornada',()=>{reportMode='round';update()},!weekly),button('Por semana',()=>{reportMode='week';update()},weekly));panel.append(modes);
  const form=el('div','ljr-summary-form');
  if(weekly){
   const dateField=(name,value,change)=>{const label=el('label','',name),field=el('input');field.type='date';field.value=value;field.setAttribute('aria-label',name);field.addEventListener('change',()=>change(field.value));label.append(field);return label};
   form.append(dateField('Fecha inicio',reportFrom,v=>{reportFrom=v;update()}),dateField('Fecha fin',reportTo,v=>{reportTo=v;update()}));
   const allLabel=el('label','','Todas las categorías'),check=el('input');check.type='checkbox';check.checked=allWeekly;check.setAttribute('aria-label','Todas las categorías');check.addEventListener('change',()=>{allWeekly=check.checked;update()});allLabel.prepend(check);form.append(allLabel,button('Semana actual',()=>{[reportFrom,reportTo]=weekRange();update()}));
  }else{
   const rounds=[...new Set(rows.map(x=>x.round).filter(Boolean))],label=el('label','','Jornada');label.append(select('Jornada del reporte',[['all','Todas'],...rounds.map(x=>[x,x])],round,v=>{round=v;update()}));form.append(label);
  }
  const invalid=weekly&&(!reportFrom||!reportTo||reportFrom>reportTo);
  const shown=weekly?filterDateRange(rows,reportFrom,reportTo):round==='all'?rows:rows.filter(x=>x.round===round);
  if(shown.length){
   form.append(button('Descargar CSV',()=>{const url=URL.createObjectURL(new Blob([reportCSV(shown)],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='Liga-Juventino-juegos-'+(weekly&&allWeekly?'todas':id)+(weekly?'-'+reportFrom+'-'+reportTo:'')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}));
   if(!root.Capacitor?.isNativePlatform?.()&&typeof root.print==='function')form.append(button('Imprimir reporte',()=>{
    const report=el('section');report.id='ljr-week-print-only';report.append(el('h1','','Liga Juventino Rosas · '+(weekly?'Juegos de la semana':'Juegos por jornada')),el('p','',weekly?reportFrom+' / '+reportTo:labels[id]+' · '+(round==='all'?'Todas las jornadas':round)));
    for(const f of shown)report.append(el('p','',[f.category,f.round,f.date,f.field,f.home+' · '+fixtureScore(f)+' · '+f.away].filter(Boolean).join(' | ')));
    doc.getElementById(report.id)?.remove();doc.body.append(report);doc.body.classList.add('ljr-report-printing');
    const cleanup=()=>{doc.body.classList.remove('ljr-report-printing');report.remove();root.removeEventListener('afterprint',cleanup)};
    root.addEventListener('afterprint',cleanup,{once:true});try{root.print()}catch{cleanup()}
   }));
  }
  const loaded=weekly&&allWeekly?order.some(k=>Array.isArray(live?.categories?.[k]?.fixtures)):Array.isArray(live?.categories?.[id]?.fixtures);
  const message=invalid?'Selecciona un intervalo válido: la fecha de inicio debe ser anterior o igual a la fecha final.':!loaded?(liveAttemptFinished?'No se pudo consultar el registro de partidos disponible.':'Cargando registro de partidos…'):shown.length?shown.length+' juegos del registro deportivo disponible.':weekly?'No hay partidos con fecha publicada en el intervalo seleccionado, según los datos disponibles.':'No hay partidos publicados para esta jornada en el registro disponible.';
  panel.append(el('h3','',weekly?'Juegos de la semana':'Juegos por jornada'),form,p(message));
  const list=el('div','ljr-summary-report-list');
  for(const f of shown)list.append(line(f.home+' · '+f.away,[weekly?f.category:'',f.round,f.date,f.field].filter(Boolean).join(' · '),fixtureScore(f)));panel.append(list);
  const roster=live?.categories?.[id]?.rosters||{};const teams=Object.keys(roster).filter(k=>Array.isArray(roster[k])).sort((a,b)=>a.localeCompare(b,'es'));
  if(teams.length){
   if(team&&!teams.includes(team))team='';
   panel.append(el('h3','','Registro deportivo por equipo'));
   const label=el('label','','Equipo ');label.append(select('Equipo del registro deportivo',[['','Selecciona equipo'],...teams.map(t=>[t,t])],team,v=>{team=v;update()}));panel.append(label);
   if(team){panel.append(p(roster[team].length+' nombres deportivos disponibles en el registro local. No incluye CURP ni documentos personales.'));const names=el('div','ljr-summary-report-list');for(const name of roster[team])if(typeof name==='string')names.append(line(name,'',''));panel.append(names)}
  }
  const links=group();links.append(link(official+'/reportes/jornadas/?temporada='+seasons[id],'Juegos por jornada'),link(official+'/reportes/jornadas/completo/?temporada='+seasons[id],'Todos los juegos'),link(official+'/reporte-semanal/','Juegos de la semana'),link(official+'/reportes/altas/','Altas oficiales'),link('#/players','Jugadores de la app azul',true));panel.append(links);
 }
 region.append(panel,p('Fuente verificada el '+snapshot.verifiedOn+' · datos deportivos públicos.'),link(official+'/?categoria='+id,'Consultar categoría original'));
}
function queue(){if(queued)return;queued=true;root.requestAnimationFrame(()=>{queued=false;update()})}
async function fetchData(path){
 const native=root.Capacitor?.isNativePlatform?.()||['capacitor:','file:'].includes(root.location.protocol);
 const urls=native?['https://jairo-franco-team.github.io/App-liga-/data/'+path,new URL('data/'+path,doc.baseURI).href]:[new URL('data/'+path,doc.baseURI).href];
 for(const url of urls){try{const r=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000)});if(r.ok)return await r.json()}catch{}}
 return null;
}
function start(){
 const observer=new MutationObserver(queue);observer.observe(doc.body,{childList:true,subtree:true});
 const modeObs=new MutationObserver(queue);modeObs.observe(doc.documentElement,{attributes:true,attributeFilter:['class']});modeObs.observe(doc.body,{attributes:true,attributeFilter:['class','data-app-route']});
 ['hashchange','storage','focus','liga:category'].forEach(e=>root.addEventListener(e,queue));doc.addEventListener('change',queue);doc.addEventListener('click',queue);
 fetchData('dashboard-verified.json').then(x=>{if(validSnapshot(x))snapshot=x;else failed=true;revision++;queue()});
 fetchData('official-live.json').then(x=>{if(x?.categories)live=x;liveAttemptFinished=true;revision++;queue()});
 queue();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(typeof window==='object'?window:null);
