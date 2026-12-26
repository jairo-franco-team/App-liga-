/* Read-only, source-backed registry refresh. No private registration records. */
const CAT_IDS=['1','2','3','4','5'];
const key=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
export function validRegistry(value){
 return !!value?.categories&&CAT_IDS.every(id=>{
  const c=value.categories[id];
  return c&&c.rosters&&c.player_profiles&&!Array.isArray(c.rosters)&&!Array.isArray(c.player_profiles)&&Object.values(c.rosters).every(rows=>Array.isArray(rows)&&rows.every(n=>typeof n==='string'))&&Object.values(c.player_profiles).every(rows=>Array.isArray(rows)&&rows.every(p=>p&&typeof p.name==='string'));
 });
}
export function registrySignature(value){
 return JSON.stringify(CAT_IDS.map(id=>[value?.categories?.[id]?.rosters||{},value?.categories?.[id]?.player_profiles||{}]));
}
export function registryRevision(value){
 const stamp=value?.player_registry_revision?.verified_at||value?.captured_at_utc||'';
 return Date.parse(stamp)||0;
}
export function publishedRegistryIsNewer(current,next){
 if(!validRegistry(next))return false;
 if(!validRegistry(current))return true;
 const a=registryRevision(current),b=registryRevision(next);
 if(b<a)return false;
 // The blue published catalog, when equally dated, can include a corrected
 // photo without changing the number of players. Compare fields, not totals.
 return b>a||registrySignature(next)!==registrySignature(current);
}
export function cleanVerifiedAliases(data,rules=data?.verified_registration_aliases){
 if(!data?.categories||!Array.isArray(rules))return data;
 const categories={...data.categories};
 let changed=false;
 for(const rule of rules){
  if(!rule||!CAT_IDS.includes(String(rule.category))||!rule.team||!rule.alias||!rule.name||key(rule.alias)===key(rule.name))continue;
  const c=categories[rule.category];if(!c)continue;
  const rt=Object.keys(c.rosters||{}).find(t=>key(t)===key(rule.team));
  const pt=Object.keys(c.player_profiles||{}).find(t=>key(t)===key(rule.team));
  if(!rt||!pt||!c.player_profiles[pt].some(p=>key(p.name)===key(rule.name)))continue;
  const roster=c.rosters[rt],profiles=c.player_profiles[pt];
  if(!roster.some(n=>key(n)===key(rule.alias))&&!profiles.some(p=>key(p.name)===key(rule.alias)))continue;
  const nextRoster=roster.filter(n=>key(n)!==key(rule.alias));
  if(!nextRoster.some(n=>key(n)===key(rule.name)))nextRoster.push(rule.name);
  categories[rule.category]={...c,rosters:{...c.rosters,[rt]:nextRoster},player_profiles:{...c.player_profiles,[pt]:profiles.filter(p=>key(p.name)!==key(rule.alias))}};
  changed=true;
 }
 return changed?{...data,categories}:data;
}
// Preserve local match decisions and every non-registry field when a new
// copy of the blue catalog arrives from GitHub Pages.
export function mergePublishedPlayerRegistry(base,next){
 if(!validRegistry(next))return base;
 if(!base?.categories)return cleanVerifiedAliases(next);
 const categories={...base.categories};
 for(const id of CAT_IDS){
  const own=next.categories[id],old=categories[id];if(!old)continue;
  const rosters={...(old.rosters||{})},profiles={...(old.player_profiles||{})};
  for(const [team,names] of Object.entries(own.rosters)){
   const t=Object.keys(rosters).find(n=>key(n)===key(team))||team;
   const list=[...(rosters[t]||[])],known=new Set(list.map(key));
   for(const name of names)if(!known.has(key(name))){list.push(name);known.add(key(name))}
   rosters[t]=list;
  }
  for(const [team,rows] of Object.entries(own.player_profiles)){
   const t=Object.keys(profiles).find(n=>key(n)===key(team))||team;
   const list=(profiles[t]||[]).map(p=>({...p})),known=new Map(list.map((p,i)=>[key(p.name),i]));
   for(const p of rows){
    const i=known.get(key(p.name)),q=i===undefined?{name:p.name}:{...list[i],name:p.name};
    for(const field of ['photo','dorsal','position'])if(p[field])q[field]=p[field];
    if(i===undefined){known.set(key(p.name),list.length);list.push(q)}else list[i]=q;
   }
   profiles[t]=list;
  }
  categories[id]={...old,rosters,player_profiles:profiles};
 }
 return cleanVerifiedAliases({...base,categories,player_registry_revision:next.player_registry_revision||base.player_registry_revision,verified_registration_aliases:next.verified_registration_aliases||base.verified_registration_aliases});
}
