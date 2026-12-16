import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Cloudinary portraits use the same verified public data in PC, mobile and APK',()=>{
 const canonical=read('data/official-live.json');assert.equal(canonical,read('public/data/official-live.json'));
 const data=JSON.parse(canonical),map=JSON.parse(read('public/data/pc-player-photos.json')).replacements;
 const norm=s=>String(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 const own=new Set(Object.values(map));assert.ok(own.size>=388);
 let covered=0;for(const c of Object.values(data.categories))for(const row of (c.scorers||[]).flatMap(t=>t.rows||[])){
  const hit=Object.entries(c.player_profiles||{}).filter(([team])=>norm(team)===norm(row[2])).flatMap(([,rows])=>rows).filter(p=>norm(p.name)===norm(row[1]));
  if(hit.length===1&&own.has(hit[0].photo))covered++;
 }
 assert.ok(covered>=404,'verified scorer portrait coverage: '+covered);
 for(const url of own)assert.match(url,/^https:\/\/res\.cloudinary\.com\/lnuaqdst\/image\/upload\/v\d+\/liga-juventino-rosas\/jugadores\/[^/?#]+$/);
});
