/* Auditoría de datos deportivos públicos de AdminFut. Jamás persiste datos privados. */
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const SITE='https://www.juventinorosasliga.com';
const GREEN_URL='https://raw.githubusercontent.com/jairofrancog7-star/Liga_Futbol/main/data/official-live.json';
const CATS=[['1','2'],['2','6'],['3','3'],['4','5'],['5','4']];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const decode=s=>String(s||'').replace(/&(?:amp|nbsp|quot|ntilde|Ntilde|aacute|eacute|iacute|oacute|uacute);/g,x=>({'&amp;':'&','&nbsp;':' ','&quot;':'"','&ntilde;':'ñ','&Ntilde;':'Ñ','&aacute;':'á','&eacute;':'é','&iacute;':'í','&oacute;':'ó','&uacute;':'ú'}[x]||x)).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(Number(x)));
const clean=s=>decode(String(s||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')).trim();
const pause=ms=>new Promise(f=>setTimeout(f,ms));
async function readPage(url){for(let i=0;i<3;i++){try{const r=await fetch(url,{headers:{accept:'text/html,application/json','user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'},signal:AbortSignal.timeout(25000)});if(r.status===429){const retry=Math.min(60000,Math.max(15000,Number(r.headers.get('retry-after')||0)*1000));if(i<2)await pause(retry);throw Error('HTTP 429')}if(!r.ok)throw Error('HTTP '+r.status);return await r.text()}catch(e){if(i===2)throw Error('Fallo de lectura '+new URL(url).pathname+': '+e.message);await pause(1400*(i+1))}}}
async function batch(list,count,action){let i=0;await Promise.all(Array.from({length:count},async()=>{while(i<list.length){const x=list[i++];await action(x);await pause(420)}}))}
function teamOptions(html){const sel=html.match(/<select\b(?=[^>]*name=["']equipo["'])[^>]*>([\s\S]*?)<\/select>/i)?.[1]||'';return [...sel.matchAll(/<option\b[^>]*value=["'](\d+)["'][^>]*>([\s\S]*?)<\/option>/gi)].map(x=>({id:x[1],team:clean(x[2])})).filter(x=>x.team)}
function parsePlayers(html){const table=html.match(/<table\b[^>]*>[\s\S]*?<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1]||'';const players=[],seen=new Set();for(const tr of table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){const cell=[...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>x[1]);if(cell.length<5)continue;
 // Se usa foto (0), nombre (1), dorsal (3) y posición (4); no se accede a los documentos (2).
 const name=clean(cell[1]),position=clean(cell[4]),dorsal=clean(cell[3]);if(!name||seen.has(norm(name))||/selecciona una categoria/i.test(norm(name)))continue;seen.add(norm(name));
 let photo='';const src=cell[0].match(/<img\b[^>]*src=["']([^"']+)/i)?.[1];if(src){try{const u=new URL(decode(src));if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&u.pathname.includes('/jugadores/'))photo=u.href}catch{}}
 players.push({name,...(position?{position}:{}),...(dorsal&&dorsal!=='—'&&dorsal!=='-'?{dorsal}:{}),...(photo?{photo}:{})})}return players}
const isOwnedPortrait=url=>typeof url==='string'&&/^https:\/\/res\.cloudinary\.com\/lnuaqdst\/image\/upload\/v\d+\/liga-juventino-rosas\/jugadores\/[^/?#]+$/.test(url);
function preferVerifiedPortrait(current,incoming,replacements={}){
 if(!incoming)return current;
 const own=replacements[incoming];
 if(isOwnedPortrait(own))return own;
 if(isOwnedPortrait(incoming))return incoming;
 // Existing verified library portrait stays until a new source photo is mirrored
 // and explicitly mapped to this library. Never replace it with a raw external URL.
 if(isOwnedPortrait(current))return current;
 return incoming;
}
function mergeTeam(c,team,players,counters,portraitReplacements={}){c.rosters||={};c.player_profiles||={};const rk=Object.keys(c.rosters).find(x=>norm(x)===norm(team))||team,pk=Object.keys(c.player_profiles).find(x=>norm(x)===norm(team))||team;const roster=c.rosters[rk]||[],profiles=c.player_profiles[pk]||[],known=new Map(roster.map((name,index)=>[norm(name),index])),byName=new Map(profiles.map(p=>[norm(p.name),p]));
 for(const p of players){const k=norm(p.name);if(!known.has(k)){known.set(k,roster.length);roster.push(p.name);counters.added++}else if(roster[known.get(k)]!==p.name){roster[known.get(k)]=p.name;counters.names=(counters.names||0)+1}let q=byName.get(k);if(!q){q={name:p.name,position:p.position||'No especificada',dorsal:p.dorsal||'—'};profiles.push(q);byName.set(k,q);counters.profiles++}else if(q.name!==p.name){q.name=p.name;counters.names=(counters.names||0)+1}for(const attr of ['photo','position','dorsal']){const next=attr==='photo'?preferVerifiedPortrait(q.photo,p.photo,portraitReplacements):p[attr];if(next&&q[attr]!==next){q[attr]=next;counters[attr]++}}}
 const seenRoster=new Set();c.rosters[rk]=roster.filter(name=>{const k=norm(name);if(!k||seenRoster.has(k))return false;seenRoster.add(k);return true});
 const seenProfiles=new Set();c.player_profiles[pk]=profiles.filter(p=>{const k=norm(p?.name);if(!k||seenProfiles.has(k))return false;seenProfiles.add(k);return true});}
function syncGreenMirror(d,green,counters){
 if(!green?.categories)return;
 for(const [catId,gCat] of Object.entries(green.categories)){
  const c=d.categories?.[catId];if(!c||!gCat)continue;
  if(Array.isArray(gCat.standings)&&gCat.standings.every(b=>(b.rows||[]).every(r=>Array.isArray(r)&&r.length>=10))){
   if(JSON.stringify(c.standings)!==JSON.stringify(gCat.standings)){c.standings=gCat.standings;counters.tables=(counters.tables||0)+1}
  }
  for(const key of ['scorers','cards','suspensions','counts','dashboard']){
   if(gCat[key]&&JSON.stringify(c[key])!==JSON.stringify(gCat[key])){c[key]=gCat[key];counters.tables=(counters.tables||0)+1}
  }
  if(Array.isArray(gCat.cedulas)){
   c.cedulas||=[];const ids=new Set(c.cedulas.map(x=>x.id));
   for(const ced of gCat.cedulas){if(ced?.id&&!ids.has(ced.id)){c.cedulas.push(ced);ids.add(ced.id);counters.cedulas=(counters.cedulas||0)+1}}
  }
  const rows=c.fixtures?.[0]?.rows,gRows=gCat.fixtures?.[0]?.rows;
  if(Array.isArray(rows)&&Array.isArray(gRows)){
   const decisions=c.fixture_decisions||{};
   for(const row of rows){
    if(decisions[row[0]]||String(row[8]||'').startsWith('11/10/2026')||(row[2]==='SAN ANTONIO FC'&&row[6]==='TAVERA FC'&&row[8]==='10/10/2026 12:00'))continue;
    const hit=gRows.find(g=>String(g[1])===String(row[1])&&norm(g[2])===norm(row[2])&&norm(g[6])===norm(row[6]));
    if(hit&&/^\d+$/.test(String(hit[3]))&&/^\d+$/.test(String(hit[5]))&&(row[3]!==hit[3]||row[5]!==hit[5])){
     row[3]=hit[3];row[5]=hit[5];if(hit[7])row[7]=hit[7];if(hit[9])row[9]=hit[9];counters.scores=(counters.scores||0)+1;
    }
   }
  }
 }
}
function parseCedulaScore(html,home,away){const txt=clean(html.replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' ')).slice(0,1700);const escape=s=>String(s).replace(/[\^$.*+?()[\]{}|\\]/g,'\\$&').replace(/\s+/g,'\\s+');const r=txt.match(new RegExp(escape(home)+'\\s+(\\d+)\\s*-\\s*(\\d+)\\s+'+escape(away),'i'));return r?[r[1],r[2]]:null}

/* Direct public tables. Only validated, category-matched reports may enter the review proposal.
   Never convert an ambiguous dash into zero; never advance a guessed winner. */
function publicTables(html){
 const tables=[];
 for(const t of String(html).matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
  let headers=[],rows=[];
  for(const m of t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
   const cs=[...m[1].matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
   if(!cs.length)continue;
   if(cs.some(x=>x[1].toLowerCase()==='th')&&!headers.length)headers=cs.map(x=>clean(x[2]));
   else if(cs.every(x=>x[1].toLowerCase()==='td'))rows.push(cs.map(x=>clean(x[2])));
  }
  if(headers.length)tables.push({headers,rows:rows.filter(r=>r.length===headers.length)});
 }
 return tables;
}
function tableFor(html,headers){
 const keys=headers.map(norm);
 return publicTables(html).find(t=>t.headers.length===keys.length&&t.headers.every((h,i)=>norm(h)===keys[i]));
}
const numeric=v=>/^\d+$/.test(String(v??'').trim());
const matchKey=r=>[norm(r[1]).replace(/^JORNADA/,''),norm(r[2]),norm(r[6])].join('|');
function mergeOfficialFixtures(c,rows,counters){
 const list=c.fixtures?.[0]?.rows;if(!Array.isArray(list)||!rows.length)return false;
 const teams=new Set((c.standings||[]).flatMap(b=>b.rows||[]).map(r=>norm(r[1])));
 if(!rows.every(r=>r.length===10&&teams.has(norm(r[2]))&&teams.has(norm(r[6]))&&norm(r[2])!==norm(r[6])&&r[1]))return false;
 const seen=new Set(),ids=new Set(list.map(r=>String(r[0])));let changed=false;
 for(const raw of rows){
  const r=raw.slice(),key=matchKey(r)+'|'+String(r[8]||'').split(' ')[0];if(seen.has(key))continue;seen.add(key);
  r[1]=String(r[1]).replace(/^Jornada\s+/i,'');
  const matches=list.filter(x=>matchKey(x)===matchKey(r));
  const old=matches.find(x=>String(x[8]).split(' ')[0]===String(r[8]).split(' ')[0])||(matches.length===1?matches[0]:null);
  if(old){
   if(c.fixture_decisions?.[old[0]])continue;
   if(numeric(old[3])&&numeric(old[5])&&(!numeric(r[3])||!numeric(r[5])))continue;
   if(numeric(old[3])&&numeric(old[5])&&(old[3]!==r[3]||old[5]!==r[5]))continue; // conflicting prior score requires review
   const next=[old[0],...r.slice(1)];if(JSON.stringify(old)!==JSON.stringify(next)){old.splice(0,old.length,...next);counters.scores++;changed=true;}
  }else{
   let id='adminfut-'+c.id+'-'+String(r[0]);let n=1;while(ids.has(id))id='adminfut-'+c.id+'-'+String(r[0])+'-'+n++;
   r[0]=id;ids.add(id);list.push(r);counters.scores++;changed=true;
  }
 }
 return changed;
}
async function syncDirectReports(d,counters){
 const report={};
 for(const [category,season] of CATS){
  const c=d.categories?.[category];if(!c)continue;
  const out=report[category]={};
  const suffix='?categoria='+category+'&temporada='+season;
  const options=[
   ['fixtures',SITE+'/reportes/jornadas/completo/?temporada='+season,['#','Jornada','Local','Goles','vs','Goles','Visitante','Campo','Fecha/Hora','Árbitro']],
   ['standings',SITE+'/tabla-posiciones/'+suffix,['#','Equipo','PJ','PG','PE','PP','GF','GC','DIF','PTS']],
   ['scorers',SITE+'/tabla-goleo/'+suffix,['#','Jugador','Equipo','Goles']],
   ['cards',SITE+'/tabla-tarjetas/'+suffix,['Tipo','Jugador','Equipo','Total']],
   ['suspensions',SITE+'/tabla-castigados/'+suffix,['Jugador','Equipo','Castigo','Pendientes']]
  ];
  await batch(options,1,async ([key,url,headers])=>{
   try{
    const html=await readPage(url);const t=tableFor(html,headers);
    if(!t||!t.rows.length){
      const headings=[...html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(m=>clean(m[1])).filter(x=>/gole|tarjet|castig|disciplina|jugador/i.test(x)).slice(0,12);
      const classes=[...new Set([...html.matchAll(/\bclass=["']([^"']+)["']/gi)].flatMap(m=>m[1].split(/\s+/)).filter(x=>/card|player|jugador|gole|tarjet|castig|ranking|stat|badge/i.test(x)))].slice(0,60);
      const links=[...new Set([...html.matchAll(/href=["']([^"']+)["']/gi)].map(m=>decode(m[1])).filter(x=>/^\/(?:tabla-[a-z-]+|goleadores|reportes\/[^?#]+)\/?(?:\?[^#]*)?$/i.test(x)).map(x=>x.split('?')[0]))].slice(0,30);
      out[key]={status:'unverified-format-or-empty',source:url,headings,classes,links};return;
    }
    const known=new Set([...(c.standings||[]).flatMap(b=>b.rows||[]).map(r=>norm(r[1])),...Object.keys(c.rosters||{}).map(norm),...(c.fixtures||[]).flatMap(b=>b.rows||[]).flatMap(r=>[norm(r[2]),norm(r[6])])]);
    if(key==='fixtures'){
     if(!t.rows.every(r=>known.has(norm(r[2]))&&known.has(norm(r[6])))){out[key]={status:'unverified-team-mismatch',source:url};return;}
     out[key]={status:'source-table-for-reconciliation',rows:t.rows.length,source:url,reportRows:t.rows};return;
    }
    const valid=key==='standings'?t.rows.length>=Math.max(3,known.size-1)&&t.rows.length<=known.size&&new Set(t.rows.map(r=>norm(r[1]))).size===t.rows.length&&t.rows.every(r=>known.has(norm(r[1]))&&r.slice(2).every(v=>/^[+-]?\d+$/.test(v))):
      key==='scorers'?t.rows.every(r=>known.has(norm(r[2]))&&numeric(r[3])&&!known.has(norm(r[1]))):
      key==='cards'?t.rows.every(r=>known.has(norm(r[2]))&&numeric(r[3])):
      t.rows.every(r=>known.has(norm(r[1]))&&r[0]);
    if(!valid){out[key]={status:'unverified-category-or-schema',source:url};return;}
    if(JSON.stringify(c[key])!==JSON.stringify([t])){c[key]=[t];counters.tables++;c.public_sync_fields??={};c.public_sync_fields[key]={retrieved_on:new Date().toISOString().slice(0,10),source:url,note:'Direct official report; review before publication.'};}
    out[key]={status:'verified-table',rows:t.rows.length,source:url};
   }catch(e){out[key]={status:'unavailable',source:url,error:String(e.message).slice(0,200)}}
  });
  console.log('[AdminFut category '+category+'] '+JSON.stringify(out));
 }
 return report;
}

function applyOwnedPortraits(d,replacements,counters){
 for(const c of Object.values(d.categories||{}))for(const rows of Object.values(c.player_profiles||{}))for(const p of rows){
  const own=replacements?.[p.photo];
  if(isOwnedPortrait(own)&&own!==p.photo){p.photo=own;counters.photo++;}
 }
}

async function main(){const a=resolve(ROOT,'data/official-live.json'),b=resolve(ROOT,'public/data/official-live.json'),sa=await readFile(a,'utf8'),sb=await readFile(b,'utf8');if(sa!==sb)throw Error('La fuente canónica difiere de la pública: se detiene para no sobrescribir cambios.');const d=JSON.parse(sa),tasks=[];
 const counters={added:0,profiles:0,photo:0,position:0,dorsal:0,names:0,tables:0,scores:0,cedulas:0},cats={};
 const portraitManifest=JSON.parse(await readFile(resolve(ROOT,'public/data/pc-player-photos.json'),'utf8'));
 // The older mirror is not authoritative for a fresh AdminFut audit.
 const officialReport=await syncDirectReports(d,counters);
 const auditPath=resolve(ROOT,'data/adminfut-public-audit.json');let previous={};try{previous=JSON.parse(await readFile(auditPath,'utf8'))}catch{}
 let mismatches=previous.cedulaScoreDifferences||[],cedulasCount=previous.cedulasChecked||120;
 try{
  for(const [category,season]of CATS){const url=SITE+'/reportes/registro/?categoria='+category+'&temporada='+season;const options=teamOptions(await readPage(url));if(options.length<3)throw Error('Registro de equipos incompleto: '+category);for(const x of options)tasks.push({...x,category,season})}
  const results=[];let registrationStopped=false;await batch(tasks,1,async item=>{if(registrationStopped)return;const url=SITE+'/reportes/registro/?categoria='+item.category+'&temporada='+item.season+'&equipo='+item.id;try{results.push({...item,players:parsePlayers(await readPage(url))});await pause(900)}catch(e){console.warn('Registro categoría '+item.category+': '+e.message);if(e.message.includes('HTTP 429'))registrationStopped=true}});
  if(results.length){
   for(const r of results.sort((x,y)=>x.category.localeCompare(y.category)||x.team.localeCompare(y.team))){const c=d.categories[r.category];if(!c)continue;if(!cats[r.category])cats[r.category]={teams:0,players:0};cats[r.category].teams++;cats[r.category].players+=r.players.length;if(r.players.length)mergeTeam(c,r.team,r.players,counters,portraitManifest.replacements)}
  }
  if(registrationStopped)throw Error('HTTP 429: se conservan los registros ya confirmados y se respeta el límite de acceso.');
  const cedulas=Object.entries(d.categories).flatMap(([category,c])=>(c.cedulas||[]).map(x=>({...x,category})));
  const foundMismatches=[];
  await batch(cedulas,3,async c=>{const html=await readPage(SITE+'/cedula-arbitral/'+c.id+'/');const score=parseCedulaScore(html,c.local,c.away);if(!score)return;const rows=d.categories[c.category].fixtures?.[0]?.rows||[];const found=rows.filter(r=>norm(r[2])===norm(c.local)&&norm(r[6])===norm(c.away));if(found.length===1&&(found[0][3]!==score[0]||found[0][5]!==score[1]))foundMismatches.push({category:c.category,id:c.id,home:c.local,away:c.away,score,previous:[found[0][3],found[0][5]]})});
  foundMismatches.sort((x,y)=>Number(x.category)-Number(y.category)||x.id-y.id);
  mismatches=foundMismatches;cedulasCount=cedulas.length;
 }catch(e){console.warn('Aviso:',e.message)}
 const report={source:SITE,directReports:officialReport,categories:Object.keys(cats).length?cats:(previous.categories||{}),cedulasChecked:cedulasCount,cedulaScoreDifferences:mismatches};
 applyOwnedPortraits(d,portraitManifest.replacements,counters);
 const changed=Object.values(counters).some(x=>x>0),reportChanged=JSON.stringify(report)!==JSON.stringify(previous);
 if(changed){const text=JSON.stringify(d,null,2)+'\n';await writeFile(a,text);await writeFile(b,text)}
 if(reportChanged)await writeFile(auditPath,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({teams:tasks.length,cedulas:cedulasCount,updates:counters,cedulaDifferences:mismatches.length,changed:changed||reportChanged}));
}
export {teamOptions,parsePlayers,mergeTeam,parseCedulaScore,syncGreenMirror,publicTables,tableFor,mergeOfficialFixtures};
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});
