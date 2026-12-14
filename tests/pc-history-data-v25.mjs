import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4185','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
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
  await page.goto(url+'pc-data');await page.locator('#ljr-uefa-explorer').waitFor({timeout:30000});
  await page.locator('#ljr-uefa-explorer [data-ljr-view="player"]').click();await page.locator('#ljr-uefa-explorer [data-ljr-filter="key"].active').waitFor();
  await page.locator('#ljr-uefa-explorer [data-ljr-filter="minutes"]').click();await page.locator('#ljr-uefa-explorer .ljr-uefa-empty').waitFor();
  await page.close();
 }
}finally{await browser?.close();server.kill();}
