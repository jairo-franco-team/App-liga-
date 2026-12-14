import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:4177/App-liga-/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4177','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:950},hasTouch:width===691});
  await page.goto(url+'?mode=desktop#/pc-draws');
  const rec=page.locator('.u18-drawrecommended'),cards=rec.locator('.u18-drawreccards>a'),footer=page.locator('#ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"]');
  await rec.waitFor({timeout:30000});await footer.waitFor();
  assert.equal(await cards.count(),2);
  const boxes=await cards.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),i=e.querySelector('img').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,iw:i.width,ih:i.height}}));
  assert.ok(Math.abs(boxes[0].y-boxes[1].y)<3,'two horizontal cards');
  assert.ok(boxes.every(b=>b.w/b.h>2.4&&b.w/b.h<5.5&&Math.abs(b.iw/b.w-.48)<.04&&Math.abs(b.ih-b.h)<4),JSON.stringify(boxes));
  assert.equal(await page.locator('.u18-drawofficial').count(),0);
  assert.equal(await page.locator('#ljpc-unified-pc-footer').count(),1);
  const legacy=await page.locator('.u18-original').first().boundingBox(),rb=await rec.boundingBox();
  assert.ok(legacy.y<rb.y,'legacy tools above recommendations');
  const images=await cards.locator('img').evaluateAll(async imgs=>{await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode().catch(()=>{})}));return imgs.map(i=>i.naturalWidth)});
  assert.ok(images.every(w=>w>0),'local article images load');
  const sponsor=footer.locator('.ljpc-draw-support'),grid=footer.locator('.ljpc-tv-footer-grid'),legal=footer.locator('.ljpc-tv-legal');
  await sponsor.waitFor();await grid.waitFor();await legal.waitFor();
  assert.equal(await grid.locator(':scope > section').count(),4);
  const sb=await sponsor.boundingBox(),gb=await grid.boundingBox(),lb=await legal.boundingBox();
  assert.ok(sb.y>=rb.y+rb.height-3&&gb.y>=sb.y+sb.height-3&&lb.y>=gb.y+gb.height-3,'footer sections in reference order');
  await rec.scrollIntoViewIfNeeded();await page.screenshot({path:'pc-audit/draws-lower-'+width+'.png'});
  await page.screenshot({path:'pc-audit/draws-full-'+width+'.png',fullPage:true});
  const crests=page.locator('.u18-draw-pot-item img.u18-crest,.u18-entrants img.u18-crest');
  const expected=await page.locator('.u18-draw-pot-item:has(b),.u18-entrants>div').count();
  assert.ok(expected>=11,'Expected official team entries: '+expected);
  const placeholders=await page.locator('.u18-draw-pot-item .u18-empty,.u18-entrants .u18-empty').evaluateAll(es=>es.map(e=>({team:e.parentElement.textContent,reason:e.title})));
  assert.equal(await crests.count(),expected,'Missing team crests: '+JSON.stringify(placeholders));
  const results=await crests.evaluateAll(async imgs=>{await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));return imgs.map(i=>({name:i.alt,width:i.naturalWidth,src:i.getAttribute('src')}))});
  assert.ok(results.every(x=>x.width>0),JSON.stringify(results.filter(x=>!x.width)));
  assert.ok(results.every(x=>x.src.includes('pc-crests-v16/')),JSON.stringify(results.filter(x=>!x.src.includes('pc-crests-v16/'))));
  console.log('[Sorteos '+width+'px] '+results.length+' visible team crest images decoded, '+expected+' expected');

  await cards.first().click();
  await page.waitForFunction(()=>location.hash==='#/pc-fixtures'||document.documentElement.dataset.ljpc18Route==='pc-fixtures');
  await page.close();
 }
}finally{await browser?.close();server.kill()}
