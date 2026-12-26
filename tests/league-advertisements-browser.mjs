import { chromium } from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4184/App-liga-/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4184','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
const ad={id:'test-publicidad',title:'Patrocinador de prueba privada',body:'Este anuncio solo existe en el navegador de pruebas.',image:'',url:'https://example.com/',placement:'all',enabled:true,priority:2,from:'',to:''};
try{
 let ready=false;
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}
 assert.ok(ready,'Preview server did not start');
 browser=await chromium.launch({headless:true});
 await mkdir('pc-audit',{recursive:true});
 // The public editor needs no CMS session; all catalog data is intercepted.
 for(const width of [360,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.route('**/data/advertisements.json*',r=>r.fulfill({json:{version:1,items:[ad]}}));
  await page.goto(base+'anuncios.html',{waitUntil:'domcontentloaded'});
  await page.locator('#list .ad-row').waitFor({timeout:15000});
  assert.equal(await page.locator('#list .ad-row').count(),1);
  await page.locator('[name=title]').fill('Nuevo negocio de prueba');
  await page.locator('[name=body]').fill('Promoción local');
  await page.locator('[name=placement]').selectOption('competition');
  await page.locator('#save').click();
  let payload=JSON.parse(await page.locator('#output').inputValue());
  assert.equal(payload.items.length,2);
  assert.equal(payload.items[1].placement,'competition');
  await page.locator('#list .ad-row').last().getByRole('button',{name:'Pausar'}).click();
  payload=JSON.parse(await page.locator('#output').inputValue());
  assert.equal(payload.items[1].enabled,false);
  await page.locator('#list .ad-row').last().getByRole('button',{name:'Editar'}).click();
  await page.locator('[name=title]').fill('Negocio actualizado');
  await page.locator('#save').click();
  assert.equal(JSON.parse(await page.locator('#output').inputValue()).items[1].title,'Negocio actualizado');
  page.once('dialog',d=>d.accept());
  await page.locator('#list .ad-row').last().getByRole('button',{name:'Retirar'}).click();
  assert.equal(JSON.parse(await page.locator('#output').inputValue()).items.length,1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Editor horizontal overflow at '+width);
  await page.screenshot({path:'pc-audit/ads-editor-'+width+'.png',fullPage:true});
  console.log('PASS editor local, '+width+'px (create, edit, pause, remove, export, no real writes)');
  await page.close();
 }
 // Render actual compiled app. Only the test browser sees the test advertisement.
 for(const width of [360,412,691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  const mode=width<500?'mobile':'desktop';
  await page.route('**/data/advertisements.json*',r=>r.fulfill({json:{version:1,items:[ad]}}));
  await page.goto(base+'?mode='+mode+'#/home',{waitUntil:'domcontentloaded'});
  const card=page.locator('#screen .ljr-ad-card').first();
  await card.waitFor({state:'visible',timeout:40000});
  await card.scrollIntoViewIfNeeded();
  const geometry=await card.evaluate(node=>{const r=node.getBoundingClientRect(),parent=node.parentElement,style=getComputedStyle(parent);return {left:r.left,right:r.right,width:innerWidth,position:getComputedStyle(node).position,slotDisplay:style.display,slotVisibility:style.visibility,slotHeight:parent.getBoundingClientRect().height}});
  assert.ok(geometry.left>=-2&&geometry.right<=geometry.width+2,'Advertisement overflow '+width+': '+JSON.stringify(geometry));
  assert.ok(!['fixed','sticky'].includes(geometry.position));
  assert.equal(geometry.slotDisplay,'grid');assert.equal(geometry.slotVisibility,'visible');assert.ok(geometry.slotHeight>0);
  assert.equal(await page.locator('#screen [data-ljr-advertisements]').count(),1);
  assert.equal(await card.getByRole('link',{name:'Más información'}).getAttribute('href'),'https://example.com/');
  await card.screenshot({path:'pc-audit/advertisement-'+width+'.png'});
  await page.goto(base+'?mode='+mode+'#/'+(mode==='desktop'?'pc-fixtures':'competition'),{waitUntil:'domcontentloaded'});
  await page.locator('#screen .ljr-ad-card').first().waitFor({state:'visible',timeout:40000});
  if(width===360||width===1440){
   await page.goto(base+'?mode='+mode+'#/news',{waitUntil:'domcontentloaded'});
   await page.locator('#screen .ljr-ad-card').first().waitFor({state:'visible',timeout:40000});
  }
  console.log('PASS compiled app '+mode+' '+width+'px (home, matches, layout, external link)');
  await page.close();
 }
}finally{await browser?.close();server.kill('SIGTERM')}
