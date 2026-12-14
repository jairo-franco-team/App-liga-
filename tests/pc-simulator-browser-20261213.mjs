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
  const prev=page.locator('[data-u18-round="-1"]'),next=page.locator('[data-u18-round="1"]');
  for(const arrow of [prev,next]){
   await arrow.locator('svg path').waitFor({state:'visible'});
   assert.equal(await bg(arrow),'rgb(255, 255, 255)','round arrow white even at boundary');
   const style=await arrow.locator('svg path').evaluate(el=>{const c=getComputedStyle(el);return {stroke:c.stroke,fill:c.fill,opacity:c.opacity}});
   assert.notEqual(style.stroke,'none','visible chevron stroke');
   assert.equal(style.fill,'none','outline chevron');
   assert.equal(style.opacity,'1','chevron not hidden');
   const bounds=await arrow.locator('svg').boundingBox();assert.ok(bounds.width>=16&&bounds.height>=16,'legible arrow');
  }
  const round=page.locator('.u18-simhead h3'),initial=await round.textContent();
  if(await next.isEnabled()){
   await next.click();
   await page.waitForFunction(before=>document.querySelector('.u18-simhead h3')?.textContent!==before,initial);
   assert.ok(await prev.isEnabled());await prev.click();
   await page.waitForFunction(before=>document.querySelector('.u18-simhead h3')?.textContent===before,initial);
  }
  assert.equal(await bg(page.locator('.u18-simright .u18-viewtabs')),'rgb(255, 255, 255)','tab track white');
  assert.equal(await bg(page.locator('[data-u18-sim-view="bracket"]')),'rgb(255, 255, 255)','inactive tab white');
  const capsule=page.locator('.u18-scorestep').first();
  if(await capsule.count()){
   const border=await capsule.evaluate(el=>{const c=getComputedStyle(el);return {width:c.borderTopWidth,style:c.borderTopStyle,radius:c.borderTopLeftRadius}});
   assert.equal(border.width,'1px');assert.equal(border.style,'solid');assert.equal(border.radius,'15px');
  }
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
