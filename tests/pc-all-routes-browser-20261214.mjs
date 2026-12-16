import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const width=Number(process.argv[2]||1440);
const url='http://127.0.0.1:4179/App-liga-/';
const main=await readFile('src/main.js','utf8'),parity=await readFile('src/desktop-parity-20261008.js','utf8');
const views=main.slice(main.indexOf('const views={')+13,main.indexOf('\n\ndocument.addEventListener',main.indexOf('const views={')));
const viewRoutes=[...views.matchAll(/(?:^|,)\s*(?:'([a-zA-Z][\w-]*)'|([a-zA-Z][\w-]*)):(?=\(\)=>|[\w$]+(?:,|\}))/g)].map(m=>m[1]||m[2]);
const native=parity.match(/const nativeRoutes=\[([\s\S]*?)\];/)?.[1]||'';
const nativeRoutes=[...native.matchAll(/'([^']+)'/g)].map(m=>m[1]);
const explicit=['home','pc-fixtures','pc-standings','pc-draws','pc-simulator','pc-data','pc-scorers','pc-team-compare','pc-calendar','pc-notifications','pc-tools','about','gaming','gamingPortal','bracket','draws','safe-data','safe-performance','safe-notifications','safe-about','v4-calendar','v4-matchcenter','v4-discipline','calendar','monthlyCalendar','calendarMonthly','whereToWatch','v38About','v38Home','leagueData','televisados','accountPrivacy','accountPreferences','accountAdvisor','accountCloud'];
const routes=[...new Set([...explicit,...viewRoutes,...nativeRoutes])];
assert.ok(routes.length>=85,'Route inventory unexpectedly incomplete: '+routes.length);
const pages=['index','about','services','portfolio','blog','contact'];
const results=[];
let referenceNav;
const navMetrics=page=>page.locator('#ljpc-unified-pc-header').evaluate(header=>{
 const bar=header.querySelector('.ljpc-u-nav'), b=bar.getBoundingClientRect();
 const tabs=[...bar.querySelectorAll('.ljpc-u-links>button,.ljpc-u-links>details>summary')];
 const round=n=>Math.round(n*10)/10;
 return {width:round(b.width),height:round(b.height),tabs:tabs.map(el=>{
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return {label:el.textContent.trim(),x:round(r.x-b.x+bar.querySelector('.ljpc-u-links').scrollLeft),width:round(r.width),height:round(r.height),font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,padding:s.padding,lineHeight:s.lineHeight};
 })};
});
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4179','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
const out='pc-audit/all-routes';
await mkdir(out,{recursive:true});
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width,height:950},hasTouch:width===691});
 page.setDefaultTimeout(10000);
 async function check(key,target,standalone=false){
  try{
   await page.goto(target,{waitUntil:'domcontentloaded'});
   if(key==='quiz')await page.waitForFunction(()=>location.hash.split('?')[0]==='#/quizArena',{},{timeout:20000});
   if(key==='positions'){
    await page.waitForFunction(()=>location.hash.split('?')[0]==='#/pc-standings',{},{timeout:20000});
    await page.getByRole('heading',{name:'Clasificación de la fase liga',exact:true}).first().waitFor({timeout:20000});
   }
   const header=page.locator('#ljpc-unified-pc-header'),footer=page.locator('#ljpc-unified-pc-footer');
   await header.waitFor();await footer.waitFor();
   if(!standalone)await header.locator(':scope>.v26-global-bar').waitFor({timeout:30000});
   await page.locator('#ljr-route-loader').waitFor({state:'hidden',timeout:20000}).catch(()=>{});
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   if(!standalone){
    const top=await header.evaluate(h=>{const rows=h.querySelectorAll(':scope>.v26-global-bar'),r=rows[0],n=h.querySelector('.ljpc-u-nav'),b=r.getBoundingClientRect();return {rows:rows.length,buttons:r.querySelectorAll('[data-v26-open-menu]').length,logins:h.querySelectorAll('.ljpc-u-login').length,loginInRow:!!r.querySelector('.ljpc-u-login'),pseudo:getComputedStyle(h,'::before').display,height:b.height,gap:n.getBoundingClientRect().top-b.bottom};});
    assert.equal(top.rows,1);assert.equal(top.buttons,1);assert.equal(top.logins,1);assert.equal(top.loginInRow,true);assert.equal(top.pseudo,'none','Duplicate CSS topbar on '+key);assert.ok(Math.abs(top.height-36)<1&&Math.abs(top.gap)<1,'Topbar geometry '+JSON.stringify(top));
   }
   const metrics=await navMetrics(page);
   const navAlignment=await header.locator('.ljpc-u-links>button,.ljpc-u-links>details>summary').evaluateAll(items=>items.map(el=>{
    const box=el.getBoundingClientRect();
    const content=[...el.childNodes].flatMap(node=>{
     if(node.nodeType===Node.TEXT_NODE&&node.textContent.trim()){
      const range=document.createRange();range.selectNodeContents(node);return [...range.getClientRects()];
     }
     return node.nodeType===Node.ELEMENT_NODE?[node.getBoundingClientRect()]:[];
    }).filter(r=>r.width&&r.height);
    const t=Math.min(...content.map(r=>r.top)),b=Math.max(...content.map(r=>r.bottom));
    return {label:el.textContent.trim(),readable:content.length>0&&content.every(r=>
     r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1),
     centered:Math.abs((t+b-box.top-box.bottom)/2)<=5,
     inViewport:box.left>=-1&&box.right<=document.documentElement.clientWidth+1&&box.height>=24};
   }));
   assert.equal(navAlignment.length,6,'Tab count on '+key);
   assert.ok(navAlignment.every(x=>x.readable&&x.centered&&x.inViewport),
    'Misaligned or clipped navigation on '+key+': '+JSON.stringify(navAlignment));
   if(!referenceNav)referenceNav=metrics;
   assert.deepEqual(metrics,referenceNav,'Navigation geometry/type drift on '+key);
   const group=header.locator('details[data-ljpc-u-group="Más"]'),summary=group.locator('summary'),panel=group.locator('.ljpc-u-dropdown');
   if(await group.evaluate(el=>el.open,undefined,{timeout:30000}))await summary.click();
   await summary.click({timeout:20000,noWaitAfter:true});await panel.waitFor();
   assert.deepEqual((await panel.locator(':scope>button').allTextContents()).map(s=>s.trim()),['Gaming','Datos','Equipos','Noticias','Historia','Sobre','Tienda (clubes)']);
   const history=panel.locator('[data-ljpc-u-history-toggle]');
   await history.click({timeout:20000,noWaitAfter:true});
   await panel.locator('.ljpc-u-history-submenu').waitFor({state:'visible'});
   assert.equal(await history.getAttribute('aria-expanded'),'true');
   assert.equal(await panel.locator('.ljpc-u-history-submenu button').count(),5);
   const box=await panel.boundingBox(),bar=await header.locator('.ljpc-u-nav').boundingBox();
   assert.ok(box&&Math.abs(box.width-Math.max(208,Math.min(320,width*.3025)))<3&&box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));
   assert.ok(bar&&Math.abs(bar.height-(width<=820?58:80))<2,'Shared header height '+JSON.stringify(bar));
   await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
   assert.deepEqual(await navMetrics(page),referenceNav,'Navigation changed after opening Más on '+key);
   const surface=standalone?page.locator('main').first():['quizArena','quiz'].includes(key)?page.locator('#v612-quiz-portal'):key==='fantasyTeam'?page.locator('#ljpc-fantasy-uefa'):page.locator('#screen');
   await surface.waitFor({timeout:20000});
   // Avoid a forced full rendered-text layout on the large search results tree.
   const layout=await surface.evaluate(el=>({width:el.getBoundingClientRect().width,children:el.childElementCount,text:(el.textContent||'').trim().length}),undefined,{timeout:30000});
   assert.ok(layout.width>0&&layout.children>0,'Empty surface '+JSON.stringify(layout));
   assert.equal(await header.count(),1);assert.equal(await footer.count(),1);
   results.push({route:key,pass:true,layout,nav:bar.height});
   console.log('[PC all '+width+'px] '+key+' OK');
  }catch(e){
   results.push({route:key,pass:false,error:String(e).slice(0,1200)});
   console.error('[PC all '+width+'px] '+key+' FAILED '+String(e).slice(0,2400));
   await page.screenshot({path:out+'/'+key.replace(/[^a-z0-9_-]/gi,'_')+'-failure.png'}).catch(()=>{});
  }
 }
 for(const r of routes)await check(r,url+'?mode=desktop#/'+(r==='pc-simulator'?'pc-standings?simulator=1':r));
 for(const p of pages)await check('gaming-'+p,url+'gaming/'+p+'.html?mode=desktop',true);
 await page.close();
}finally{
 await browser?.close();server.kill();
 await writeFile(out+'/report.json',JSON.stringify({width,registeredRoutes:routes.length,standalonePages:pages.length,results},null,2));
}
const failed=results.filter(x=>!x.pass);
console.log('[PC all '+width+'px] '+results.filter(x=>x.pass).length+'/'+(routes.length+pages.length)+' route checks passed');
assert.equal(failed.length,0,JSON.stringify(failed));
