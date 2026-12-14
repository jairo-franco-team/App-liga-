import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4176','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4176/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [980,1440]){
  const page=await browser.newPage({viewport:{width,height:1000}});
  await page.goto('http://127.0.0.1:4176/App-liga-/?mode=desktop#/video');
  await page.locator('.u18-tv-uefa .u18-videohero').waitFor({timeout:30000});
  const hero=page.locator('.u18-videohero'),first=page.locator('.u18-videocard').first();
  const hb=await hero.boundingBox(),cb=await first.locator('.u18-poster').boundingBox();
  assert.ok(Math.abs(hb.height-width*.391)<12,'hero ratio '+JSON.stringify(hb));
  assert.ok(Math.abs(cb.width/cb.height-16/9)<.04,'16:9 poster');
  assert.ok(Math.abs(cb.width/width-.44)<.025,'two cards and next preview');
  const bar=page.locator('#ljpc-contextual-sec-bar');
  if(await bar.count())assert.equal(await bar.isVisible(),false);
  const nativeTop=page.locator('#ljpc-pc-top');
  if(await nativeTop.count())assert.equal(await nativeTop.isVisible(),false,'No duplicate native title and tabs above TV');
  const nav=await page.locator('#ljpc-unified-pc-header .ljpc-u-nav').boundingBox();
  assert.ok(nav&&Math.abs(hb.y-(nav.y+nav.height))<=6,'Hero should start immediately after main navigation: '+JSON.stringify({nav,hb}));
  const imgs=await page.locator('.u18-tv-uefa .u18-poster img').evaluateAll(async imgs=>{await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode().catch(()=>{})}));return imgs.map(i=>({src:i.getAttribute('src'),width:i.naturalWidth}))});
  assert.ok(imgs.every(i=>i.width>0),JSON.stringify(imgs.filter(i=>!i.width)));
  await page.screenshot({path:'pc-audit/liga-tv-'+width+'.png',fullPage:true});
  await page.locator('[data-u18-tv-slide="1"]').click();
  assert.equal(await hero.locator('h1').textContent(),'Grandes goles');
  await page.locator('[data-u18-tv-target="0"][data-u18-tv-shift="1"]').click();
  await page.waitForFunction(()=>document.getElementById('u18-tv-row-0').scrollLeft>20);
  await page.close();
 }
}finally{await browser?.close();server.kill();}
