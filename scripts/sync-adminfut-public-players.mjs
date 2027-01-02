/* Auditoría de datos deportivos públicos de AdminFut. Jamás persiste datos privados. */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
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
// Conservative per-run budget: do not attempt additional requests after 429.
function createPublicReadGate({limit=40,fetchImpl=fetch}={}){
 let requests=0,blocked='';
 const stopReason=()=>blocked||(requests>=limit?'Presupuesto de consultas alcanzado':'');
 return {
  canRead:()=>!stopReason(),
  stats:()=>({requests,limit,stoppedReason:stopReason()||null}),
  async read(url){
   if(stopReason())throw Error(stopReason());
   requests++;
   const response=await fetchImpl(url,{headers:{accept:'text/html,application/json','user-agent':'Liga Juventino Rosas audit (public reports)'},signal:AbortSignal.timeout(25000),redirect:'manual'});
   if([401,403,429].includes(response.status)||(response.status>=300&&response.status<400)){blocked='HTTP '+response.status+': acceso o límite de la fuente; se detienen las consultas hasta la próxima revisión programada';throw Error(blocked);}
   if(!response.ok)throw Error('HTTP '+response.status);
   return await response.text();
  }
 };
}
function registrationOrder(date=new Date()){
 const priority=['5','4','1','2','3'];
 const day=Math.floor(date.getTime()/86400000)-Math.floor(Date.UTC(2026,11,25)/86400000);
 const offset=((day%priority.length)+priority.length)%priority.length;
 return [...priority.slice(offset),...priority.slice(0,offset)].map(id=>CATS.find(([category])=>category===id));
}
async function batch(list,count,action){let i=0;await Promise.all(Array.from({length:count},async()=>{while(i<list.length){const x=list[i++];await action(x);await pause(420)}}))}
function teamOptions(html){const sel=html.match(/<select\b(?=[^>]*name=["']equipo["'])[^>]*>([\s\S]*?)<\/select>/i)?.[1]||'';return [...sel.matchAll(/<option\b[^>]*value=["'](\d+)["'][^>]*>([\s\S]*?)<\/option>/gi)].map(x=>({id:x[1],team:clean(x[2])})).filter(x=>x.team)}
function parsePlayers(html){const table=html.match(/<table\b[^>]*>[\s\S]*?<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1]||'';const players=[],seen=new Set();for(const tr of table.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){const cell=[...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x=>x[1]);if(cell.length<5)continue;
 // Se usa foto (0), nombre (1), dorsal (3) y posición (4); no se accede a los documentos (2).
 const name=clean(cell[1].match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1]||cell[1]),position=clean(cell[4]),dorsal=clean(cell[3]);if(!name||seen.has(norm(name))||/selecciona una categoria/i.test(norm(name)))continue;seen.add(norm(name));
 let photo='';const src=cell[0].match(/<img\b[^>]*src=["']([^"']+)/i)?.[1];if(src){try{const u=new URL(decode(src));if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&u.pathname.includes('/jugadores/'))photo=u.href}catch{}}
 players.push({name,...(position?{position}:{}),...(dorsal&&dorsal!=='—'&&dorsal!=='-'?{dorsal}:{}),...(photo?{photo}:{})})}return players}
const isOwnedPortrait=url=>typeof url==='string'&&/^https:\/\/res\.cloudinary\.com\/lnuaqdst\/image\/upload\/v\d+\/liga-juventino-rosas\/jugadores\/[^/?#]+$/.test(url);
// AdminFut renders the same public Cloudinary image at 120 px in its cards.
// Strip only this known, non-content-changing transformation; keep versions,
// cloud names, paths and all genuine changes distinct.
function portraitAsset(url){
 if(typeof url!=='string')return url;
 return url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)w_120,c_limit,f_auto,q_auto\/(v\d+\/jugadores\/[^?#]+)$/,'$1$2');
}
function mappedPortrait(url,replacements={}){
 if(!url)return undefined;
 const exact=replacements[url];
 if(isOwnedPortrait(exact))return exact;
 const original=replacements[portraitAsset(url)];
 return isOwnedPortrait(original)?original:undefined;
}
function preferVerifiedPortrait(current,incoming,replacements={}){
 if(!incoming)return current;
 const own=mappedPortrait(incoming,replacements);
 if(own)return own;
 if(isOwnedPortrait(incoming))return incoming;
 // Existing verified library portrait stays until a new source photo is mirrored
 // and explicitly mapped to this library. Never replace it with a raw external URL.
 if(isOwnedPortrait(current))return current;
 // A resizing URL is not a new portrait. Retain the original-quality URL.
 if(current&&portraitAsset(current)===portraitAsset(incoming))return current;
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
async function syncDirectReports(d,counters,gate,previous={}){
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
    if(!gate.canRead()){out[key]=retainVerifiedReport(previous[category]?.[key],{status:'deferred',source:url});return;}
    const html=await gate.read(url);const t=tableFor(html,headers);
    if(!t||!t.rows.length){
      const headings=[...html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map(m=>clean(m[1])).filter(x=>/gole|tarjet|castig|disciplina|jugador/i.test(x)).slice(0,12);
      const classes=[...new Set([...html.matchAll(/\bclass=["']([^"']+)["']/gi)].flatMap(m=>m[1].split(/\s+/)).filter(x=>/card|player|jugador|gole|tarjet|castig|ranking|stat|badge/i.test(x)))].slice(0,60);
      const links=[...new Set([...html.matchAll(/href=["']([^"']+)["']/gi)].map(m=>decode(m[1])).filter(x=>/^\/(?:tabla-[a-z-]+|goleadores|reportes\/[^?#]+)\/?(?:\?[^#]*)?$/i.test(x)).map(x=>x.split('?')[0]))].slice(0,30);
      out[key]=retainVerifiedReport(previous[category]?.[key],{status:'unverified-format-or-empty',source:url,headings,classes,links});return;
    }
    const known=new Set([...(c.standings||[]).flatMap(b=>b.rows||[]).map(r=>norm(r[1])),...Object.keys(c.rosters||{}).map(norm),...(c.fixtures||[]).flatMap(b=>b.rows||[]).flatMap(r=>[norm(r[2]),norm(r[6])])]);
    if(key==='fixtures'){
     if(!t.rows.every(r=>known.has(norm(r[2]))&&known.has(norm(r[6])))){out[key]=retainVerifiedReport(previous[category]?.[key],{status:'unverified-team-mismatch',source:url});return;}
     out[key]={status:'source-table-for-reconciliation',rows:t.rows.length,source:url,reportRows:t.rows};return;
    }
    const valid=key==='standings'?t.rows.length>=Math.max(3,known.size-1)&&t.rows.length<=known.size&&new Set(t.rows.map(r=>norm(r[1]))).size===t.rows.length&&t.rows.every(r=>known.has(norm(r[1]))&&r.slice(2).every(v=>/^[+-]?\d+$/.test(v))):
      key==='scorers'?t.rows.every(r=>known.has(norm(r[2]))&&numeric(r[3])&&!known.has(norm(r[1]))):
      key==='cards'?t.rows.every(r=>known.has(norm(r[2]))&&numeric(r[3])):
      t.rows.every(r=>known.has(norm(r[1]))&&r[0]);
    if(!valid){out[key]=retainVerifiedReport(previous[category]?.[key],{status:'unverified-category-or-schema',source:url});return;}
    if(JSON.stringify(c[key])!==JSON.stringify([t])){c[key]=[t];counters.tables++;c.public_sync_fields??={};c.public_sync_fields[key]={retrieved_on:new Date().toISOString().slice(0,10),source:url,note:'Direct official report; review before publication.'};}
    out[key]={status:'verified-table',rows:t.rows.length,source:url};
   }catch(e){
    const attempt={status:String(e.message).includes('HTTP 429')?'rate-limited':'unavailable',source:url,error:String(e.message).slice(0,200)};
    out[key]=retainVerifiedReport(previous[category]?.[key],attempt);
   }
  });
  console.log('[AdminFut category '+category+'] '+JSON.stringify(out));
 }
 return report;
}

// Preserve the last verified report (including fixture rows) on a failed
// or deferred request. The current attempt is explicitly marked as stale.
function retainVerifiedReport(previous,attempt){
 if(previous&&previous.source===attempt.source&&['verified-table','source-table-for-reconciliation'].includes(previous.status))
  return {...previous,lastAttempt:attempt};
 return attempt;
}
function applyOwnedPortraits(d,replacements,counters){
 for(const c of Object.values(d.categories||{}))for(const rows of Object.values(c.player_profiles||{}))for(const p of rows){
  const own=mappedPortrait(p.photo,replacements);
  if(isOwnedPortrait(own)&&own!==p.photo){p.photo=own;counters.photo++;}
 }
}


// Recent public registration observations are a review cache, not a publication.
// A changed canonical roster/profile invalidates the cached observation for that team.
const REGISTRATION_WINDOW_DAYS=14;
// A category filter can contain clubs from another division. Only reconcile
// teams present in this category's verified standings; new clubs wait for the
// standings or an explicit category confirmation instead of contaminating it.
function verifiedCategoryTeam(c,team){
 const key=norm(team);
 return !!key&&(c?.standings||[]).some(table=>(table.rows||[]).some(row=>norm(row[1])===key));
}
function teamBaseline(c,team){
 const key=norm(team);
 const rosterKey=Object.keys(c.rosters||{}).find(k=>norm(k)===key);
 const profileKey=Object.keys(c.player_profiles||{}).find(k=>norm(k)===key);
 return createHash('sha256').update(JSON.stringify([rosterKey||null,c.rosters?.[rosterKey]||[],profileKey||null,c.player_profiles?.[profileKey]||[]])).digest('hex');
}
const dayStamp=date=>date.toISOString().slice(0,10);
function recentDate(value,now){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const t=Date.parse(value+'T00:00:00Z'),delta=Date.parse(dayStamp(now)+'T00:00:00Z')-t;
 return Number.isFinite(delta)&&delta>=0&&delta<REGISTRATION_WINDOW_DAYS*86400000&&new Date(t).toISOString().slice(0,10)===value;
}
function registrationOptions(items){
 if(!Array.isArray(items))return [];
 const seen=new Set(),names=new Set();
 const out=[];
 for(const item of items){
  if(!item||typeof item.id!=='string'||!/^\d+$/.test(item.id)||typeof item.team!=='string'||!norm(item.team)||item.team.length>150)return [];
  if(seen.has(item.id)||names.has(norm(item.team)))return [];
  seen.add(item.id);names.add(norm(item.team));out.push({id:item.id,team:item.team});
 }
 return out.length>=3?out:[];
}
function sanitizeRegistrationPlayers(items){
 if(!Array.isArray(items))return [];
 const out=[],seen=new Set();
 for(const p of items){
  if(!p||typeof p.name!=='string'||!norm(p.name)||p.name.length>180||seen.has(norm(p.name)))continue;
  seen.add(norm(p.name));const player={name:p.name};
  for(const key of ['position','dorsal'])if(typeof p[key]==='string'&&p[key]&&p[key].length<=100)player[key]=p[key];
  if(typeof p.photo==='string')try{const u=new URL(p.photo);if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&u.pathname.includes('/jugadores/'))player.photo=u.href;}catch{}
  out.push(player);
 }
 return out;
}
function dailyReadState(checkpoint,previous,now){
 const date=dayStamp(now);
 const saved=checkpoint.dailyReads?.date===date?checkpoint.dailyReads:null;
 const sameDay=previous.auditDateUtc===date||Object.entries(previous.registrationCoverage||{}).some(([id,state])=>state.verified>0&&previous.cumulativeRegistrationCoverage?.[id]?.listCheckedOn===date);
 const source=sameDay?(previous.dailyRequestBudget||previous.requestBudget):null;
 // The checkpoint and the public audit may be written by different tasks.
 // Never let an older checkpoint reset the higher shared daily count or a block.
 const count=Math.min(40,Math.max(0,Math.trunc(Number(source?.count??source?.requests)||0),Math.trunc(Number(saved?.count)||0)));
 const blocked=[saved?.blocked,source?.blocked,source?.stoppedReason].find(v=>/^HTTP (?:3\d\d|401|403|429):/.test(v||''))||null;
 return {date,count,blocked};
}
function prioritizeRegistrationOrder(order,checkpoint,d,now){
 const pending=([id])=>{const cat=checkpoint.categories[id];return !cat?Infinity:cat.options.filter(item=>verifiedCategoryTeam(d.categories?.[id],item.team)&&!recentTeamObservation(checkpoint,id,item,d.categories?.[id]||{},now)).length};
 return [...order].sort((a,b)=>{const x=pending(a),y=pending(b);return x===y?0:x===Infinity?-1:y===Infinity?1:y-x});
}
// A blank generic registration screen is not proof that a team has zero
// registrations. Require its own public team page, matching team and category,
// and the explicit empty-plantilla message between the section labels.
function confirmsEmptyTeamDetail(html,item,c){
 if(!item?.team||!c?.name||!/^\d+$/.test(item.id||''))return false;
 const safe=String(html||'').replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<!--[\s\S]*?-->/g,' ');
 const title=clean(safe.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
 const heading=[...safe.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].some(m=>norm(clean(m[1]))===norm(item.team));
 if(!heading||!norm(title).includes(norm(item.team))||!norm(title).includes(norm(c.name)))return false;
 const visible=norm(clean(safe.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i,' ')));
 return visible.includes(norm(c.name))&&visible.includes('PLANTILLASINJUGADORESREGISTRADOSGOLEADORES');
}
function normalizeRegistrationCheckpoint(raw,now){
 const out={version:1,source:SITE,categories:{}};
 if(raw?.version!==1||raw.source!==SITE)return out;
 const daily=raw.dailyReads;
 if(daily?.date===dayStamp(now)&&Number.isInteger(daily.count)&&daily.count>=0&&daily.count<=40)out.dailyReads={date:daily.date,count:daily.count,blocked:/^HTTP (?:3\d\d|401|403|429):/.test(daily.blocked||'')?daily.blocked:null};
 for(const [id,season] of CATS){
  const old=raw.categories?.[id];if(old?.season!==season||!recentDate(old.listCheckedOn,now))continue;
  const options=registrationOptions(old.options);if(!options.length)continue;
  const next=out.categories[id]={season,listCheckedOn:old.listCheckedOn,options,observations:{}};
  for(const item of options){
   const record=old.observations?.[item.id];
   if(record?.team!==item.team||!recentDate(record.checkedOn,now)||!/^[a-f0-9]{64}$/.test(record.baseline||''))continue;
   const players=sanitizeRegistrationPlayers(record.players);
   const empty=record.emptyConfirmed===true&&Array.isArray(record.players)&&record.players.length===0&&record.source===SITE+'/equipo/'+item.id+'/';
   if(players.length||empty)next.observations[item.id]={team:item.team,checkedOn:record.checkedOn,baseline:record.baseline,...(/^[a-f0-9]{64}$/.test(record.appliedBaseline||'')?{appliedBaseline:record.appliedBaseline}:{}),players,...(empty?{emptyConfirmed:true,source:record.source}:{})};
  }
 }
 return out;
}
function updateRegistrationList(checkpoint,category,season,options,now){
 const checked=registrationOptions(options);if(!checked.length)return false;
 const prior=checkpoint.categories[category];
 const next=checkpoint.categories[category]={season,listCheckedOn:dayStamp(now),options:checked,observations:{}};
 if(prior?.season===season)for(const item of checked){
  const record=prior.observations[item.id];if(record?.team===item.team)next.observations[item.id]=record;
 }
 return true;
}
function recentTeamObservation(checkpoint,category,item,c,now){
 const cat=checkpoint.categories[category],record=cat?.observations?.[item.id];
 if(!recentDate(cat?.listCheckedOn,now)||record?.team!==item.team||!recentDate(record.checkedOn,now)||![record.baseline,record.appliedBaseline].includes(teamBaseline(c,item.team)))return null;
 // Empty teams are checked again on a new day; they may register players.
 if(record.emptyConfirmed&&record.checkedOn!==dayStamp(now))return null;
 return record;
}
function rememberRegistrationTeam(checkpoint,category,item,c,players,now){
 const valid=sanitizeRegistrationPlayers(players),cat=checkpoint.categories[category];
 if(!valid.length||!cat?.options.some(x=>x.id===item.id&&x.team===item.team))return false;
 cat.observations[item.id]={team:item.team,checkedOn:dayStamp(now),baseline:teamBaseline(c,item.team),players:valid};
 return true;
}
function rememberEmptyRegistrationTeam(checkpoint,category,item,c,html,now){
 const cat=checkpoint.categories[category];
 if(!cat?.options.some(x=>x.id===item.id&&x.team===item.team)||!confirmsEmptyTeamDetail(html,item,c))return false;
 cat.observations[item.id]={team:item.team,checkedOn:dayStamp(now),baseline:teamBaseline(c,item.team),players:[],emptyConfirmed:true,source:SITE+'/equipo/'+item.id+'/'};
 return true;
}
function applyRegistrationCheckpoint(d,checkpoint,counters,replacements,now){
 const out={};
 for(const [category] of CATS){
  const cat=checkpoint.categories[category],c=d.categories?.[category];
  const state=out[category]={status:'deferred',listed:0,verified:0,players:0,listCheckedOn:null,oldestObservation:null};
  if(!c||!cat||!recentDate(cat.listCheckedOn,now))continue;
  state.listed=cat.options.length;state.listCheckedOn=cat.listCheckedOn;
  for(const item of cat.options){
   if(!verifiedCategoryTeam(c,item.team)){
    (state.unverifiedCategoryTeams??=[]).push(item.team);continue;
   }
   const record=recentTeamObservation(checkpoint,category,item,c,now);
   if(!record)continue;
   if(record.emptyConfirmed){
    (state.confirmedEmptyTeams??=[]).push({team:item.team,source:record.source,checkedOn:record.checkedOn});
   }else mergeTeam(c,item.team,record.players,counters,replacements);
   record.appliedBaseline=teamBaseline(c,item.team);
   state.verified++;state.players+=record.players.length;
   if(!state.oldestObservation||record.checkedOn<state.oldestObservation)state.oldestObservation=record.checkedOn;
  }
  state.status=state.verified===state.listed?'complete-recent-window':state.verified?'partial-recent-window':'unverified';
 }
 return out;
}

// The daily scheduled audit gives registrations the first 15 reads, leaving
// enough of a fresh 40-read budget to inspect all 25 official table reports.
function registrationReadCeiling(priority,limit){
 return priority==='scheduled'?Math.min(15,limit):priority==='players'?limit:Math.max(0,limit-4);
}
async function main(){
 const a=resolve(ROOT,'data/official-live.json'),b=resolve(ROOT,'public/data/official-live.json'),sa=await readFile(a,'utf8'),sb=await readFile(b,'utf8');
 if(sa!==sb)throw Error('La fuente canónica difiere de la pública: se detiene para no sobrescribir cambios.');
 const d=JSON.parse(sa),counters={added:0,profiles:0,photo:0,position:0,dorsal:0,names:0,tables:0,scores:0,cedulas:0},cats={};
 const priority=process.env.ADMINFUT_PRIORITY||'reports';
 const playersFirst=priority==='players',scheduled=priority==='scheduled';
 const now=new Date();
 const portraitManifest=JSON.parse(await readFile(resolve(ROOT,'public/data/pc-player-photos.json'),'utf8'));
 const auditPath=resolve(ROOT,'data/adminfut-public-audit.json');let previous={};
 try{previous=JSON.parse(await readFile(auditPath,'utf8'))}catch{}
 const cachePath=process.env.ADMINFUT_REGISTRATION_CHECKPOINT;
 let cached={};
 if(cachePath)try{cached=JSON.parse(await readFile(cachePath,'utf8'));}catch{}
 const checkpoint=normalizeRegistrationCheckpoint(cached,now);
 const daily=dailyReadState(checkpoint,previous,now);
 const gate=createPublicReadGate({limit:daily.blocked?0:Math.min(playersFirst?24:40,40-daily.count)});
 const order=prioritizeRegistrationOrder(registrationOrder(now),checkpoint,d,now);
 // The explicitly requested registration-only review must not change scores,
 // cards, tables or other public reports. Keep the previous report history.
 let officialReport=playersFirst||scheduled?(previous.directReports||{}):await syncDirectReports(d,counters,gate,previous.directReports||{});
 const coverage=Object.fromEntries(CATS.map(([id])=>[id,{status:'deferred',listed:0,verified:0,reused:0,failed:0}]));
 let listedTeams=0;
 const canReadRegistration=()=>gate.canRead()&&gate.stats().requests<registrationReadCeiling(priority,gate.stats().limit);
 // The same daily budget is shared by all public reports, team lists and player pages.
 // Rotating categories within that budget gives previously deferred categories a turn.
 for(const [category,season] of order){
  if(!canReadRegistration())break;
  const state=coverage[category],c=d.categories[category];if(!c)continue;
  const base=SITE+'/reportes/registro/?categoria='+category+'&temporada='+season;
  try{
   const stored=checkpoint.categories[category];
   const options=stored?.listCheckedOn===dayStamp(now)?stored.options:teamOptions(await gate.read(base));
   if(stored?.listCheckedOn!==dayStamp(now)&&!updateRegistrationList(checkpoint,category,season,options,now)){state.status='unverified-list';continue;}
   state.listed=options.length;listedTeams+=options.length;state.status='partial';
   // Rotate the team start as well, so a larger category can be covered across days.
   const teamOffset=Math.floor(now.getTime()/86400000)%options.length;
   const teamOrder=[...options.slice(teamOffset),...options.slice(0,teamOffset)];
   for(const item of teamOrder){
    if(!verifiedCategoryTeam(c,item.team)){
     (state.unverifiedCategoryTeams??=[]).push(item.team);continue;
    }
    if(recentTeamObservation(checkpoint,category,item,c,now)){state.reused++;continue;}
    if(!canReadRegistration())break;
    await pause(900);
    try{
     const players=parsePlayers(await gate.read(base+'&equipo='+item.id));
     if(!rememberRegistrationTeam(checkpoint,category,item,c,players,now)){
      if(!players.length&&canReadRegistration()){
       await pause(900);
       const detail=await gate.read(SITE+'/equipo/'+item.id+'/');
       if(rememberEmptyRegistrationTeam(checkpoint,category,item,c,detail,now)){state.verified++;state.emptyConfirmed=(state.emptyConfirmed||0)+1;continue;}
      }
      state.failed++;continue;
     }
     cats[category]??={teams:0,players:0};cats[category].teams++;cats[category].players+=players.length;state.verified++;
    }catch(e){state.failed++;console.warn('Registro categoría '+category+': '+e.message);}
   }
   if(state.verified===state.listed&&state.failed===0)state.status='complete';
   else if(state.verified+state.reused===state.listed&&state.failed===0)state.status='complete-recent-window';
  }catch(e){state.status='unavailable';console.warn('Listado categoría '+category+': '+e.message);}
 }
 const cumulativeRegistrationCoverage=applyRegistrationCheckpoint(d,checkpoint,counters,portraitManifest.replacements,now);
 // Keep the usual table audits; scheduled runs simply reverse the order so
 // the remaining teams get checked before spending the budget on reports.
 if(scheduled&&gate.canRead())officialReport=await syncDirectReports(d,counters,gate,previous.directReports||{});
 

 // Cédulas use only spare budget, never 158 consecutive requests. Previous
 // completed checks remain historical and are not reported as fresh coverage.
 const cedulas=Object.entries(d.categories).flatMap(([category,c])=>(c.cedulas||[]).map(x=>({...x,category})));
 const day=Math.floor(now.getTime()/86400000),offset=cedulas.length?(day*4)%cedulas.length:0;
 const sample=[...cedulas.slice(offset),...cedulas.slice(0,offset)].slice(0,4);
 let attempted=0,verified=0;const foundMismatches=[];
 for(const c of sample){
  if(playersFirst||!gate.canRead())break;
  await pause(900);attempted++;
  try{
   const html=await gate.read(SITE+'/cedula-arbitral/'+c.id+'/');const score=parseCedulaScore(html,c.local,c.away);if(!score)continue;
   const rows=d.categories[c.category].fixtures?.[0]?.rows||[];const found=rows.filter(r=>norm(r[2])===norm(c.local)&&norm(r[6])===norm(c.away));
   if(found.length!==1)continue;
   verified++;
   if(found[0][3]!==score[0]||found[0][5]!==score[1])foundMismatches.push({category:c.category,id:c.id,home:c.local,away:c.away,score,previous:[found[0][3],found[0][5]]});
  }catch(e){console.warn('Cédula no verificada: '+e.message);}
 }
 const stats=gate.stats();
 const block=/^HTTP (?:3\d\d|401|403|429):/.test(stats.stoppedReason||'')?stats.stoppedReason:null;
 checkpoint.dailyReads={date:daily.date,count:daily.count+stats.requests,blocked:daily.blocked||block};
 if(cachePath)await writeFile(cachePath,JSON.stringify(checkpoint)+'\n',{mode:0o600});
 const report={source:SITE,auditDateUtc:daily.date,dailyRequestBudget:{...checkpoint.dailyReads,limit:40},directReports:officialReport,categories:cats,registrationCoverage:coverage,cumulativeRegistrationCoverage,registrationPriority:order.map(([id])=>id),auditPriority:priority,requestBudget:gate.stats(),
  cedulasChecked:Number(previous.cedulasChecked)||0,cedulaScoreDifferences:previous.cedulaScoreDifferences||[],
  cedulasAudit:{total:cedulas.length,attempted,verified,status:verified===cedulas.length&&cedulas.length>0?'complete':attempted?'partial':'deferred',newDifferences:foundMismatches}};
 applyOwnedPortraits(d,portraitManifest.replacements,counters);
 if(['added','profiles','photo','position','dorsal','names'].some(k=>counters[k]>0))d.player_registry_revision={verified_at:now.toISOString(),source:SITE,scope:'sports-registrations-only'};
 const changed=Object.values(counters).some(x=>x>0),reportChanged=JSON.stringify(report)!==JSON.stringify(previous);
 if(changed){const text=JSON.stringify(d,null,2)+'\n';await writeFile(a,text);await writeFile(b,text);}
 if(reportChanged)await writeFile(auditPath,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({listedTeams,registrationCoverage:coverage,cumulativeRegistrationCoverage,requestBudget:gate.stats(),dailyRequestBudget:report.dailyRequestBudget,cedulasAudit:report.cedulasAudit,updates:counters,changed:changed||reportChanged}));
}
export {verifiedCategoryTeam,teamOptions,parsePlayers,mergeTeam,parseCedulaScore,syncGreenMirror,publicTables,tableFor,mergeOfficialFixtures,createPublicReadGate,registrationOrder,portraitAsset,retainVerifiedReport,teamBaseline,normalizeRegistrationCheckpoint,updateRegistrationList,recentTeamObservation,rememberRegistrationTeam,applyRegistrationCheckpoint,dailyReadState,prioritizeRegistrationOrder,registrationReadCeiling,confirmsEmptyTeamDetail,rememberEmptyRegistrationTeam};
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1});

