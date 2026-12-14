import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4185','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
// Exercise the migration adapter with one existing registered portrait. This is
// a browser-only fixture: no image or sports record is published by the test.
const snapshot=JSON.parse(await readFile('public/data/official-live.json','utf8'));
const category=snapshot.categories['3'];
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const candidate=(category.scorers?.[0]?.rows||[]).map(r=>{
 const matches=Object.entries(category.player_profiles||{}).filter(([team])=>norm(team)===norm(r[2])).flatMap(([,list])=>list).filter(p=>norm(p.name)===norm(r[1]));
 return matches.length===1&&matches[0].photo?{name:r[1],team:r[2],original:matches[0].photo}:null;
}).find(Boolean);
assert.ok(candidate,'Existing portrait required for migration test');
const fixture='https://res.cloudinary.com/demo/image/upload/pc-portrait-fixture.webp';
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4185/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});browser=await chromium.launch();
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const url='http://127.0.0.1:4185/App-liga-/?mode=desktop#/';
  await page.goto(url+'history');
  const hub=page.locator('#ljpc-pc-history-hub');await hub.waitFor({timeout:30000});
  const choose=async name=>{await page.evaluate(name=>window.dispatchEvent(new CustomEvent('ljpc:history-select',{detail:{section:name}})),name);await hub.locator('[data-ljpc-h-subpanel="'+name+'"]').waitFor({state:'visible'});};
  await choose('temporadas');await hub.locator('[data-uh-all-seasons]').click();await hub.locator('[data-uh-season-detail]').waitFor({state:'visible'});
  await choose('estadisticas');const ranks=hub.locator('[data-ljpc-h-subpanel="estadisticas"] .ljpc-uh-rank-grid4').first();
  await ranks.waitFor();assert.ok(await ranks.evaluate(el=>el.scrollWidth>el.clientWidth));
  await page.screenshot({path:'pc-audit/history-rankings-'+width+'.png',fullPage:true});
  await choose('videos');await hub.locator('[data-ljpc-h-subpanel="videos"] [data-ljpc-vid-idx="1"]').click();assert.ok(await hub.locator('[data-ljpc-vid-idx="1"].is-active').isVisible());
  await choose('historicos');const search=hub.locator('[data-ljpc-h-subpanel="historicos"] input');await search.fill('zzzz-no-club');assert.ok(await hub.locator('[data-ljpc-h-subpanel="historicos"] .ljpc-h-note').isVisible());await search.fill('');
  await choose('titulos');const row=hub.locator('[data-ljpc-h-subpanel="titulos"] details').first();await row.locator('summary').click();await page.waitForFunction(()=>document.querySelector('[data-ljpc-h-subpanel="titulos"] details')?.open===true);
  await choose('clubes');await hub.locator('[data-ljpc-club-metric="goles"]').click();assert.ok(await hub.locator('[data-ljpc-club-metric="goles"].is-active').isVisible());
  await page.goto(url+'about');await hub.locator('[data-ljpc-h-panel="sobre"]').waitFor();
  await page.route('**/data/pc-player-photos.json',route=>route.fulfill({json:{version:1,replacements:{[candidate.original]:fixture}}}));
  await page.route(fixture,route=>route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="navy"/></svg>'}));
  await page.goto(url+'pc-data');await page.locator('#ljr-uefa-explorer').waitFor({timeout:30000});
  await page.locator('#ljr-uefa-explorer [data-ljr-view="player"]').click();await page.locator('#ljr-uefa-explorer [data-ljr-filter="key"].active').waitFor();
  await page.waitForFunction(({candidate,fixture})=>Array.from(document.querySelectorAll('#ljr-uefa-explorer img[data-ljr-portrait-team]')).some(img=>img.alt===candidate.name&&img.dataset.ljrPortraitTeam===candidate.team&&img.getAttribute('src')===fixture),{candidate,fixture},{timeout:30000});
  const migrated=page.locator('#ljr-uefa-explorer img[src="'+fixture+'"]').first();
  await migrated.scrollIntoViewIfNeeded();await migrated.evaluate(img=>img.decode());
  assert.ok(await migrated.evaluate(img=>img.naturalWidth>0),'Approved cloud replacement decodes');
  await page.locator('#ljr-uefa-explorer [data-ljr-filter="minutes"]').click();await page.locator('#ljr-uefa-explorer .ljr-uefa-empty').waitFor();
  await page.close();
 }
}finally{await browser?.close();server.kill();}
