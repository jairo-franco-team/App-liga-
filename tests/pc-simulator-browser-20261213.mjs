import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4175','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try {
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4175/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto('http://127.0.0.1:4175/App-liga-/?mode=desktop#/pc-standings');
  await page.locator('#ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"]').waitFor({timeout:30000});
  await page.locator('#ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"]').click();
  await page.locator('.u18-simpage').waitFor();
  await page.waitForFunction(()=>document.documentElement.dataset.ljpc18Route==='pc-simulator');
  assert.ok(page.url().includes('simulator=1'),'direct simulator route');
  await page.locator('#ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"][aria-current="page"]').waitFor();
  const bg=locator=>locator.evaluate(el=>getComputedStyle(el).backgroundColor);
  const activeTab=page.locator('[data-u18-sim-view="league"]');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-u18-sim-view="league"]')).backgroundColor==='rgb(255, 255, 255)');
  assert.equal(await bg(activeTab),'rgb(255, 255, 255)','active league tab white');
  assert.equal(await bg(page.locator('#ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"]')),'rgb(0, 217, 255)','active simulator navigation cyan');
  const left=await page.locator('.u18-simleft').boundingBox(),right=await page.locator('.u18-simright').boundingBox();
  assert.ok(right.x>=left.x+left.width-2,'two-column simulator');
  const plus=page.locator('[data-u18-step="1"]').first();
  if(await plus.count()){assert.equal(await bg(plus),'rgb(255, 255, 255)','score control white');await plus.hover();assert.equal(await bg(plus),'rgb(255, 255, 255)','score hover white');await plus.click();assert.ok(Number(await page.locator('[data-u18-score]').first().inputValue())>=1)}
  await page.screenshot({path:'pc-audit/simulator-'+width+'.png'});
  await page.locator('[data-u18-sim-view="bracket"]').click();
  await page.locator('.u18-standings-bracket').waitFor();
  assert.equal(await bg(page.locator('[data-u18-sim-view="bracket"]')),'rgb(255, 255, 255)','active bracket tab white');
  const ko=page.locator('.u18-standings-bracket .ljr-knockout');
  if(await ko.count()){await ko.locator('[data-ko-stage="final"]').click();await page.waitForFunction(()=>document.querySelector('.u18-standings-bracket .ljr-knockout')?.dataset.koStage==='final');}
  await page.screenshot({path:'pc-audit/simulator-bracket-'+width+'.png'});
  await page.goto('http://127.0.0.1:4175/App-liga-/?mode=desktop#/pc-draws');
  await page.locator('.u18-drawstage').waitFor({timeout:30000});
  await page.screenshot({path:'pc-audit/draws-'+width+'.png'});
  await page.close();
 }
}finally{await browser?.close();server.kill();}
