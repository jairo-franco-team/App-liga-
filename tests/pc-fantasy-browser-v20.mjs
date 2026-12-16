import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4179/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 await mkdir('pc-audit',{recursive:true});browser=await chromium.launch();
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto('http://127.0.0.1:4179/App-liga-/?mode=desktop#/fantasy');
  const root=page.locator('#ljpc-fantasy-uefa');await root.waitFor({timeout:30000});
  const assertNoClippedPcWidth=async()=>{
   await page.locator('#ljpc-unified-pc-footer').waitFor();
   const metrics=await page.evaluate(()=>{
    const viewport=document.documentElement.clientWidth;
    return {viewport,documentWidth:document.documentElement.scrollWidth,edges:
     ['body','#screen','#ljpc-fantasy-uefa','#ljpc-unified-pc-footer',
      '.pcfy-players-panel','.pcfy-filterbar'].map(selector=>{
       const rect=document.querySelector(selector).getBoundingClientRect();
       return {selector,left:rect.left,right:rect.right};
      })};
   });
   assert.ok(metrics.documentWidth<=metrics.viewport+1,JSON.stringify(metrics));
   for(const edge of metrics.edges)assert.ok(edge.left>=-1&&edge.right<=metrics.viewport+1,
    edge.selector+' clips at '+width+'px: '+JSON.stringify(edge));
  };
  await assertNoClippedPcWidth();
  await page.goto('http://127.0.0.1:4179/App-liga-/?mode=desktop#/fantasyTeam');
  await root.locator('.pcfy-filterbar').waitFor({timeout:30000});
  await assertNoClippedPcWidth();
  assert.equal(await root.locator('[data-pcfy-slot]').count(),15);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#ljpc-fantasy-uefa .pcfy-cols')).gridTemplateColumns.split(' ').length===2);
  const l=await root.locator('.pcfy-team-panel').boundingBox(),r=await root.locator('.pcfy-players-panel').boundingBox();
  assert.ok(r.x>=l.x+l.width-2,'side by side');
  for(const selector of ['#ljpc-contextual-sec-bar','#ljpc-pc-top','#screen > .v22-fantasy-master']){const el=page.locator(selector);if(await el.count())assert.equal(await el.first().isVisible(),false,selector);}
  await root.locator('[data-pcfy-tab="rules"]').click();await root.locator('.pcfy-info').waitFor();
  await root.locator('.pcfy-tabs [data-pcfy-tab="create"]').click();await root.locator('.pcfy-pitch').waitFor();
  await root.locator('[data-pcfy-slot="1"]').click();assert.equal(await root.locator('[data-pcfy-slot="1"]').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:'pc-audit/fantasy-'+width+'.png',fullPage:true});
  await root.getByRole('link',{name:'Todos los juegos',exact:true}).click();
  await page.waitForURL('**/gaming/index.html?mode=desktop');
  await page.getByRole('heading',{name:'Gaming',exact:true,level:1}).waitFor();
  await page.close();
 }
}finally{await browser?.close();server.kill();}
