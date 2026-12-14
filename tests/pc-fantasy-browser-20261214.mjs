import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4178','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try {
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4178/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto('http://127.0.0.1:4178/App-liga-/?mode=desktop#/fantasy');
  const root=page.locator('#ljpc-fantasy-uefa');
  await root.waitFor({timeout:30000});
  await page.waitForFunction(()=>document.documentElement.classList.contains('ljpc-fantasy-uefa-active')&&document.documentElement.classList.contains('ljpc-unified-pc'));
  for(const sel of ['#ljpc-pc-top','#ljpc-contextual-sec-bar','#screen > .v22-fantasy-master','#screen > .v576-builder']){
   await page.locator(sel).first().waitFor({state:'hidden'});
  }
  assert.equal(await root.locator('.pcfy-slot').count(),15,'15 slots remain');
  assert.equal(await root.locator('.pcfy-tabs button').count(),4,'four game tabs');
  const field=await root.locator('.pcfy-team-panel').boundingBox(),list=await root.locator('.pcfy-players-panel').boundingBox();
  assert.ok(list.x>=field.x+field.width-2,'desktop columns at '+width);
  assert.ok(Math.abs(list.y-field.y)<5,'panels aligned');
  for(const filter of ['position','team','price'])await root.locator('[data-pcfy-filter="'+filter+'"]').waitFor({state:'visible'});
  await root.locator('[data-pcfy-query]').fill('zzzz-no-player-zzzz');
  await root.locator('.pcfy-no-players').waitFor();
  await root.locator('[data-pcfy-query]').fill('');
  await root.locator('[data-pcfy-tab="rules"]').click();
  await root.locator('.pcfy-info').waitFor();
  await root.locator('.pcfy-tabs [data-pcfy-tab="create"]').click();
  assert.equal(await root.locator('.pcfy-slot').count(),15);
  await page.locator('#ljpc-unified-pc-footer').waitFor({state:'visible'});
  await page.screenshot({path:'pc-audit/fantasy-'+width+'.png',fullPage:true});
  await page.close();
 }
}finally{await browser?.close();server.kill();}
