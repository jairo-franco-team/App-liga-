import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:4178/App-liga-/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4178','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:950},hasTouch:width===691});
  for(const route of ['home','pc-fixtures','pc-standings','pc-draws','video','history','club-store','pc-tools']){
   await page.goto(url+'?mode=desktop#/'+route);
   const group=page.locator('#ljpc-unified-pc-header details[data-ljpc-u-group="Más"]');
   const summary=group.locator('summary'),panel=group.locator('.ljpc-u-dropdown');
   await summary.waitFor({timeout:30000});await summary.click();await panel.waitFor();
   const main=await panel.locator(':scope > button').allTextContents();
   assert.deepEqual(main.map(s=>s.trim()),['Gaming','Datos','Equipos','Noticias','Historia','Sobre','Tienda (clubes)']);
   const history=panel.locator('[data-ljpc-u-history-toggle]');await history.click();
   const sub=panel.locator('.ljpc-u-history-submenu');await sub.waitFor();
   assert.deepEqual((await sub.locator('button').allTextContents()).map(s=>s.trim()),['Temporadas','Estadísticas históricas','Vídeos','Equipos','Más títulos']);
   const b=await panel.boundingBox(),row=await history.boundingBox();
   const expectedWidth=Math.max(208,Math.min(320,width*.3025));
   assert.ok(Math.abs(b.width-expectedWidth)<3&&b.x>=0&&b.x+b.width<=width+1,JSON.stringify({width,route,b}));
   assert.ok(Math.abs(row.height-Math.max(38,Math.min(56,width*.056)))<4,JSON.stringify(row));
   if(route==='home')await page.screenshot({path:'pc-audit/more-menu-history-'+width+'.png'});
   await panel.locator('[data-ljpc-u-extra-toggle="Gaming"]').click();
   assert.equal(await sub.isVisible(),false,'Only one submenu open');
   await panel.locator('[data-ljpc-u-extra-toggle="Datos"]').click();
   assert.equal(await panel.locator('[data-ljpc-u-extra-menu="Gaming"]').isVisible(),false);
   assert.equal(await panel.locator('[data-ljpc-u-extra-menu="Datos"]').isVisible(),true);
   await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
   if(route==='pc-tools'){
    const root=page.locator('[data-ljpc-more-uefa]');
    await root.waitFor({timeout:30000});
    const geo=await root.evaluate(el=>({root:el.getBoundingClientRect().width,screen:document.getElementById('screen').getBoundingClientRect().width,quick:el.querySelector('.ljpc-mas-quick').getBoundingClientRect().width,main:el.querySelector('.ljpc-mas-main').getBoundingClientRect().width}));
    assert.equal(await root.evaluate(el=>el.parentElement.id),'screen','More must mount outside legacy wrappers');
    console.log('[Más '+width+'px] native panel '+JSON.stringify(geo));
    assert.ok(geo.root>=Math.min(1392,geo.screen)*.93&&Math.abs(geo.quick-geo.main)<=2,JSON.stringify(geo));
   }
   console.log('[Más '+width+'px] '+route+' menu geometry and controls verified');
  }
  await page.goto(url+'?mode=desktop#/home');
  const group=page.locator('#ljpc-unified-pc-header details[data-ljpc-u-group="Más"]');
  await group.locator('summary').click();
  await group.locator('[data-ljpc-u-history-toggle]').click();
  await group.locator('[data-ljpc-u-history-section="temporadas"]').click();
  await page.waitForFunction(()=>location.hash.startsWith('#/history'));
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-history-pc-tab')),'temporadas');
  await page.close();
 }
}finally{await browser?.close();server.kill()}
