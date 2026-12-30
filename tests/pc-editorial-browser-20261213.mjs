import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try {
 for(let i=0;i<50;i++){
  try{if((await fetch('http://127.0.0.1:4173/App-liga-/')).ok)break}catch{}
  await new Promise(r=>setTimeout(r,200));
 }
 await mkdir('pc-audit',{recursive:true});
 browser=await chromium.launch({headless:true});
 for(const width of [980,1440]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  await page.goto('http://127.0.0.1:4173/App-liga-/?mode=desktop#/home',{waitUntil:'domcontentloaded'});
  const frame=page.locator('#ljpc-exact-html-home[data-pc-native-home="ready"]');
  await frame.waitFor({state:'visible',timeout:30000});
  for(const name of ['featured hero article card','highlighted articles sidebar','moments section container','news section container','video highlights section','spotlight videos section']){
   await frame.locator('[data-name="'+name+'"]').waitFor({state:'visible',timeout:30000});
  }
  await page.waitForFunction(()=>{
   const f=document.querySelector('#ljpc-exact-html-home');
   const end=f?.shadowRoot?.querySelector('[data-name="spotlight videos section"]');
   return !!end&&f.getBoundingClientRect().bottom>=end.getBoundingClientRect().bottom-3;
  },{},{timeout:30000});
  const bounds=await page.evaluate(()=>{
   const f=document.querySelector('#ljpc-exact-html-home'),footer=document.getElementById('ljpc-unified-pc-footer');
   return {end:f.getBoundingClientRect().bottom,footer:footer.getBoundingClientRect().top};
  });
  assert.ok(bounds.footer>=bounds.end-3,'Footer overlaps complete home');
  assert.equal(await page.locator('iframe#ljpc-exact-html-home').count(),0,'No iframe in native PC home');
  const geometry=await page.evaluate(()=>{
   const host=document.querySelector('#ljpc-exact-html-home');
   const header=document.querySelector('#ljpc-unified-pc-header');
   const score=header.querySelector('.ljpc-u-scorebar').getBoundingClientRect();
   const ring=host.shadowRoot.querySelector('[data-name="story ring"]').getBoundingClientRect();
   const stories=host.shadowRoot.querySelector('[data-name="stories list container"]').getBoundingClientRect();
   return {ring:ring.width, gap:stories.top-score.bottom, score:score.height};
  });
  assert.ok(Math.abs(geometry.ring-100)<=2,'Story ring width: '+JSON.stringify(geometry));
  assert.ok(geometry.gap<=12,'Unexpected space after fixtures: '+JSON.stringify(geometry));
  const notice=await frame.locator('[data-name="banner container"]').evaluate(el=>{const text=el.querySelector('[data-name="banner legal disclaimer"]'),r=el.getBoundingClientRect(),t=text.getBoundingClientRect();return {width:r.width,height:r.height,textWidth:t.width,inside:t.left>=r.left&&t.right<=r.right+1,overflow:text.scrollWidth>text.clientWidth+1}});
  assert.ok(notice.width>=650&&notice.height<=85&&notice.textWidth>=220&&notice.inside&&!notice.overflow,'Category notice compressed: '+JSON.stringify(notice));
  await frame.locator('[data-name="banner container"]').screenshot({path:'pc-audit/category-notice-'+width+'.png'});
  // Real browser input: scroll while the pointer is over the iframe.
  await page.evaluate(()=>window.scrollTo(0,0));
  const iframeBox=await page.locator('#ljpc-exact-html-home').boundingBox();
  await page.mouse.move(iframeBox.x+Math.min(200,iframeBox.width/2),Math.min(850,iframeBox.y+150));
  await page.mouse.wheel(0,550);
  await page.waitForFunction(()=>window.scrollY>80,{},{timeout:5000});
  if(width===1440){
   for(const name of ['video highlights','spotlight videos']){
    const sizes=await frame.locator('[data-name="'+name+' section"]').evaluate((section,name)=>{
     const rail=section.querySelector('[data-name="'+name+' grid"]'), card=rail.firstElementChild;
     const thumb=card.querySelector('[data-name="thumbnail container"]');
     const title=card.querySelector('[data-name="video title"]');
     const heading=section.querySelector('[data-name="section title"]');
     const r=card.getBoundingClientRect(), i=thumb.getBoundingClientRect();
     return {card:r.width,track:rail.getBoundingClientRect().width,gap:getComputedStyle(rail).columnGap,
      height:r.height,ratio:i.width/i.height,cardType:getComputedStyle(title).fontSize,
      cardWeight:getComputedStyle(title).fontWeight,headingType:getComputedStyle(heading).fontSize};
    },name);
    assert.ok(Math.abs(sizes.card-sizes.track/3.4)<=2&&Math.abs(sizes.ratio-16/9)<.025,JSON.stringify(sizes));
    assert.equal(sizes.gap,'32px');assert.equal(sizes.cardType,'20px');
    assert.equal(sizes.cardWeight,'400');assert.equal(sizes.headingType,'32px');
   }
  }
  const rail=frame.locator('[data-name="video highlights grid"]');
  const next=frame.locator('[data-name="video highlights section"] [data-name="next video button"]');
  if(await next.isEnabled()){
   const before=await rail.evaluate(el=>el.scrollLeft);
   await next.click();
   await rail.evaluate(el=>new Promise((resolve,reject)=>{let i=0;const t=setInterval(()=>{if(el.scrollLeft>0||++i>30){clearInterval(t);resolve()}},50)}));
   assert.ok(await rail.evaluate(el=>el.scrollLeft)>before,'Video arrow must scroll');
  }
  await page.screenshot({path:'pc-audit/home-'+width+'.png',fullPage:true});
  await page.close();
 }
 // Exercise native touch input on a desktop-mode phone-sized viewport.
 const touch=await browser.newPage({viewport:{width:980,height:900},hasTouch:true,deviceScaleFactor:1});
 await touch.goto('http://127.0.0.1:4173/App-liga-/?mode=desktop#/home',{waitUntil:'domcontentloaded'});
 await touch.locator('#ljpc-exact-html-home[data-pc-native-home="ready"]').waitFor({state:'visible',timeout:30000});
 await touch.waitForFunction(()=>{
  const f=document.querySelector('#ljpc-exact-html-home');
  const end=f?.shadowRoot?.querySelector('[data-name="spotlight videos section"]');
  return !!end&&f.getBoundingClientRect().bottom>=end.getBoundingClientRect().bottom-3;
 },{},{timeout:30000});
 const client=await touch.context().newCDPSession(touch);
 await touch.evaluate(()=>window.scrollTo(0,0));
 const box=await touch.locator('#ljpc-exact-html-home').boundingBox();
 const x=Math.round(box.x+box.width/2),y=Math.min(820,Math.round(box.y+320));
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let i=1;i<=8;i++){
  await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*30}]});
  await touch.waitForTimeout(20);
 }
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await touch.waitForFunction(()=>window.scrollY>60,{},{timeout:5000});
 await touch.screenshot({path:'pc-audit/home-touch-scroll.png'});
 await touch.close();
 // Match the portrait phone in the user's report: fresh recovery entry, real
 // touchscreen UA and no existing browser cache.
 const phone=await browser.newPage({viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
 await phone.goto('http://127.0.0.1:4173/App-liga-/pc-v8-loadfix1.html?mode=desktop#/home',{waitUntil:'domcontentloaded'});
 await phone.locator('#ljpc-unified-pc-header').waitFor({state:'visible',timeout:30000});
 await phone.locator('#ljpc-exact-html-home[data-pc-native-home="ready"] [data-name="story ring"]').first().waitFor({state:'visible',timeout:30000});
 assert.equal(await phone.locator('#ljpc-load-recovery').count(),0,'Phone should not show a failed-load message');
 assert.ok(await phone.evaluate(()=>getComputedStyle(document.querySelector('#ljpc-unified-pc-header')).backgroundColor!=='rgba(0, 0, 0, 0)'),'PC header has styles');
 await phone.screenshot({path:'pc-audit/home-phone-loadfix.png'});
 await phone.close();

 // V31: verify both painted edges, real viewport geometry and neutral account tab.
 const checkHeaderEdge=async page=>{
  await page.waitForFunction(()=>{
   const h=document.querySelector('#ljpc-unified-pc-header'),s=document.getElementById('ljpc-rea-uefa-master-lock');
   return h?.querySelector('.v26-global-bar')&&s?.textContent.includes('V31: viewport edge coverage');
  },{},{timeout:30000});
  await page.evaluate(()=>window.scrollTo(0,0));
  const m=await page.evaluate(()=>{
   const h=document.querySelector('#ljpc-unified-pc-header'),n=h.querySelector('.ljpc-u-nav'),top=h.querySelector('.v26-global-bar'),more=n.querySelector('details[data-ljpc-u-group="Más"]>summary');
   const b=n.getBoundingClientRect(),t=top.getBoundingClientRect(),w=document.documentElement.clientWidth;
   const edge=document.elementFromPoint(w-2,b.top+b.height/2),topEdge=document.elementFromPoint(w-2,t.top+t.height/2);
   return {documentOwned:h.parentElement===document.body,left:b.left,right:b.right,topLeft:t.left,topRight:t.right,w,docWidth:document.documentElement.scrollWidth,navPaint:edge===n||n.contains(edge),topPaint:topEdge===top||top.contains(topEdge),gradient:getComputedStyle(n).backgroundImage,topColor:getComputedStyle(top).backgroundColor,moreColor:getComputedStyle(more).color,moreBackground:getComputedStyle(more).backgroundColor,moreActive:more.classList.contains('active')};
  });
  assert.ok(m.documentOwned&&Math.abs(m.left)<=2&&Math.abs(m.right-m.w)<=2&&Math.abs(m.topLeft)<=2&&Math.abs(m.topRight-m.w)<=2&&m.docWidth<=m.w+2&&m.navPaint&&m.topPaint,'V31 uncovered header edge '+JSON.stringify(m));
  assert.match(m.gradient,/rgb\(3, 48, 247\)/);
  assert.match(m.gradient,/rgb\(0, 24, 169\)/);
  assert.match(m.gradient,/rgb\(1, 1, 84\)/);
  assert.equal(m.topColor,'rgb(0, 0, 0)');
  assert.equal(m.moreColor,'rgb(255, 255, 255)');
  assert.equal(m.moreBackground,'rgba(0, 0, 0, 0)');
  assert.equal(m.moreActive,false);
  console.log('[V31 full-width header] '+m.w+'px OK');
 };
 // V32: exercise the actual register form, not only the login route.
 const checkRegister=async page=>{
  await checkHeaderEdge(page);
  const form=page.locator('#screen .v569-page[data-v569-page="register"]');
  await form.waitFor({state:'visible',timeout:30000});
  const m=await form.evaluate(el=>{
   const r=el.getBoundingClientRect(),s=document.querySelector('#screen').getBoundingClientRect(),f=el.querySelector('.v569-form'),fields=[...el.querySelectorAll('.v569-field input')],btns=[...el.querySelectorAll('.v569-methods button,.v569-inline button,.v569-primary,.v569-link')];
   return {w:innerWidth,width:r.width,height:r.height,screen:s.width,left:r.left,right:r.right,columns:getComputedStyle(f).gridTemplateColumns.split(' ').length,fields:fields.length,checks:el.querySelectorAll('.v569-check').length,fit:[...fields,...btns].every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.left>=r.left-1&&b.right<=r.right+1&&b.height>=40})};
  });
  assert.ok(m.width>=Math.min(920,m.screen)*.87&&m.width<=922&&m.left>=-1&&m.right<=m.screen+2&&m.fit,JSON.stringify(m));
  assert.equal(m.fields,6);assert.equal(m.checks,5);
  // The register form now includes a separate Remember this device control.
  // Check all five distinct options, rather than accepting an arbitrary extra checkbox.
  for(const name of ['data-v569-face','data-v569-bio','data-v569-remember-device','data-cloud-signup','data-v569-terms']){
   assert.equal(await form.locator('.v569-check input[type="checkbox"]['+name+']').count(),1,name);
  }
  assert.equal(m.columns,m.w>=640?2:1);
  await form.locator('[data-v569-method="email"]').click();
  assert.equal(await form.getAttribute('data-method'),'email');
  await form.locator('[data-v569-method="phone"]').click();
  assert.equal(await form.getAttribute('data-method'),'phone');
  console.log('[V32 registration] '+JSON.stringify(m));
 };
 const androidPC=await browser.newPage({viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3,userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
 await androidPC.goto('http://127.0.0.1:4173/App-liga-/?mode=desktop#/accountLogin',{waitUntil:'domcontentloaded'});
 await checkHeaderEdge(androidPC);
 await androidPC.screenshot({path:'pc-audit/header-v31-android.png'});
 await androidPC.goto('http://127.0.0.1:4173/App-liga-/?mode=desktop#/accountRegister',{waitUntil:'domcontentloaded'});
 await checkRegister(androidPC);
 await androidPC.screenshot({path:'pc-audit/register-v32-android.png',fullPage:true});
 // V34: no desktop navigation item may be clipped or require horizontal scroll.
 await androidPC.waitForFunction(()=>document.getElementById('ljpc-rea-uefa-master-lock')?.textContent.includes('V34: six visible'));
 const narrowNav=androidPC.locator('#ljpc-unified-pc-header .ljpc-u-links');
 await androidPC.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
 await androidPC.waitForFunction(()=>{
  const el=document.querySelector('#ljpc-unified-pc-header .ljpc-u-links');
  return el&&getComputedStyle(el).display==='grid';
 });
 const metrics=await narrowNav.evaluate(el=>{
  const bounds=el.getBoundingClientRect(),items=[...el.children].map(c=>c.tagName==='DETAILS'?c.querySelector('summary'):c);
  return {labels:items.map(x=>x.textContent.trim()),rows:new Set(items.map(x=>Math.round(x.getBoundingClientRect().top))).size,overflow:el.scrollWidth-el.clientWidth,visible:items.every(x=>{const r=x.getBoundingClientRect();const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&r.height>=39&&r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.right<=document.documentElement.clientWidth&&r.bottom<=bounds.bottom+1&&(hit===x||x.contains(hit));})};
 });
 assert.equal(metrics.labels.length,6,JSON.stringify(metrics));
 assert.ok(metrics.labels.some(x=>x.includes('Simulador'))&&metrics.labels.some(x=>x.includes('Más'))&&metrics.rows===2&&metrics.overflow<=2&&metrics.visible,JSON.stringify(metrics));
 const more=androidPC.locator('#ljpc-unified-pc-header details[data-ljpc-u-group="Más"]');
 await more.locator('summary').click();
 await more.locator('.ljpc-u-dropdown').waitFor({state:'visible'});
 await more.locator('summary').click();
 await more.locator('.ljpc-u-dropdown').waitFor({state:'hidden'});
 console.log('[V34 narrow PC tabs] '+JSON.stringify(metrics));
 await androidPC.screenshot({path:'pc-audit/register-v34a-android.png',fullPage:true});
 await androidPC.close();

 // V21: the common footer must end the document on short and long routes.
 // Test the desktop mode on a phone width, tablet and full desktop.
 for(const width of [691,980,1440]){
  const page=await browser.newPage({viewport:{width,height:1250},hasTouch:width===691});
  const root='http://127.0.0.1:4173/App-liga-/?mode=desktop#/';
  const checkFooter=async route=>{
   await page.locator('#ljpc-unified-pc-footer').waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.getElementById('ljpc-rea-uefa-master-lock')?.textContent.includes('V21: one document footer'));
   await page.waitForFunction(()=>{
    const f=document.getElementById('ljpc-unified-pc-footer'),s=document.getElementById('screen');
    if(!f||!s)return false;
    const a=f.getBoundingClientRect(),b=s.getBoundingClientRect();
    return a.top>=b.bottom-3&&a.bottom+scrollY>=innerHeight-3&&document.documentElement.scrollHeight-(a.bottom+scrollY)<=5;
   },{},{timeout:15000});
   assert.equal(await page.locator('#ljpc-unified-pc-footer').count(),1,route+' footer unique');
   console.log('[Footer V21 '+width+'px] '+route+' document bottom verified');
  };
  await page.goto(root+'accountRegister',{waitUntil:'domcontentloaded'});
  await checkRegister(page);
  await checkFooter('accountRegister');
  await page.screenshot({path:'pc-audit/register-v32-'+width+'.png',fullPage:true});
  // V30: tall desktop viewport, complete global menu and real category navigation.
  await page.goto(root+'accountLogin',{waitUntil:'domcontentloaded'});
  await checkFooter('accountLogin');
  await checkHeaderEdge(page);
  await page.locator('[data-v26-open-menu]').click();
  const menu=page.locator('#v26-global-menu');
  await menu.waitFor({state:'visible'});
  const dimensions=await menu.evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,left:r.left,bottom:r.bottom,right:r.right,w:innerWidth,h:innerHeight,overflow:el.scrollWidth-el.clientWidth,bg:getComputedStyle(el).backgroundImage,columns:getComputedStyle(el.querySelector('.v26-menu-grid')).gridTemplateColumns.split(' ').length}});
  assert.ok(Math.abs(dimensions.top)<=2&&Math.abs(dimensions.left)<=2&&Math.abs(dimensions.right-dimensions.w)<=2&&Math.abs(dimensions.bottom-dimensions.h)<=2&&dimensions.overflow<=2&&dimensions.bg==='none'&&dimensions.columns===2,JSON.stringify(dimensions));
  const badges=menu.locator('.v26-menu-cats img');
  assert.equal(await badges.count(),5);
  await page.waitForFunction(()=>[...document.querySelectorAll('#v26-global-menu .v26-menu-cats img')].every(img=>img.complete&&img.naturalWidth>0));
  assert.equal(new Set(await badges.evaluateAll(imgs=>imgs.map(img=>img.src))).size,5);
  assert.equal(await menu.locator('.v26-menu-utilities button svg').count(),6);
  assert.equal(await menu.locator('.v26-menu-services button svg').count(),4);
  await page.screenshot({path:'pc-audit/global-menu-v30-'+width+'.png'});
  await menu.locator('[data-v26-close]').click();
  assert.equal(await menu.isVisible(),false);
  await page.screenshot({path:'pc-audit/account-login-footer-v30-'+width+'.png',fullPage:true});
  await page.locator('[data-v26-open-menu]').click();
  await menu.locator('[data-v26-category-go="4"]').click();
  await page.waitForURL('**#/pc-standings');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-selected-category')),'4');
  assert.equal(await menu.isVisible(),false);
  await page.locator('[data-v26-open-menu]').click();
  await menu.locator('[data-v26-go="pc-tools"]').click();
  await page.waitForURL('**#/pc-tools');
  assert.equal(await menu.isVisible(),false);
  for(const route of ['pc-tools','pc-notifications','ligaQR','rulebook','search','venues','weatherFields','teams','news','history','about','pc-fixtures','pc-standings','pc-draws','video','fantasy']){
   await page.goto(root+route,{waitUntil:'domcontentloaded'});
   await checkFooter(route);
   if(route==='pc-tools'){
    const more=page.locator('[data-ljpc-more-uefa]');
    await more.waitFor({state:'visible',timeout:30000});
    const quick=more.locator('.ljpc-mas-quick-card');
    assert.equal(await quick.count(),4,'four functional shortcuts');
    for(const dest of ['pc-data','news','history','rulebook']){
     const card=quick.filter({has:page.locator('svg.ljpc-mas-quick-arrow')}).and(more.locator('[data-ljpc-mas-go="'+dest+'"].ljpc-mas-quick-card'));
     await card.waitFor();assert.ok(await card.locator('.ljpc-mas-quick-icon svg').isVisible());
    }
    const legacy=page.locator('#screen .ds-about-grid');
    for(const old of await legacy.all())assert.equal(await old.isVisible(),false,'legacy placeholders hidden');
    const geo=await more.evaluate(el=>({root:el.getBoundingClientRect().width,screen:document.getElementById('screen').getBoundingClientRect().width,quick:el.querySelector('.ljpc-mas-quick').getBoundingClientRect().width,main:el.querySelector('.ljpc-mas-main').getBoundingClientRect().width}));
    assert.ok(geo.root>=Math.min(1392,geo.screen)*.93&&Math.abs(geo.quick-geo.main)<=2,'expanded aligned panel '+JSON.stringify(geo));
    await page.screenshot({path:'pc-audit/mas-'+width+'.png',fullPage:true});
    for(const dest of ['pc-data','news','history','rulebook']){
     await more.locator('.ljpc-mas-quick-card[data-ljpc-mas-go="'+dest+'"]').click();
     await page.waitForURL('**#/'+dest);
     await page.waitForFunction(()=>!document.querySelector('[data-ljpc-more-uefa]'));
     await page.evaluate(()=>{location.hash='#/pc-tools'});
     await more.locator('.ljpc-mas-quick-card').first().waitFor({state:'visible'});
    }
   }
   if(['pc-notifications','ligaQR'].includes(route))await page.screenshot({path:'pc-audit/footer-'+route+'-'+width+'.png',fullPage:true});
  }
  await page.goto(root+'club-store',{waitUntil:'domcontentloaded'});
  await checkFooter('club-store directory');
  await page.waitForFunction(()=>typeof window.LJR_V431_STORE_API?.open==='function');
  await page.evaluate(()=>window.LJR_V431_STORE_API.open('SAN JOSE FC','3'));
  await page.locator('#screen [data-v431-store]').waitFor({state:'visible',timeout:30000});
  await checkFooter('club-store detail');
  const store=await page.evaluate(()=>{
   const s=document.querySelector('#screen'),p=s.querySelector('[data-v431-store]'),r=p.getBoundingClientRect(),b=s.getBoundingClientRect();
   return {width:r.width,screen:b.width,viewport:document.documentElement.clientWidth,nav:[...document.querySelectorAll('#app>.bottom-nav,.app-shell>.bottom-nav')].every(n=>getComputedStyle(n).display==='none'),add:!!p.querySelector('.v431-add')};
  });
  assert.ok(store.width>=store.screen*.97&&store.screen>=store.viewport*.97&&store.nav&&store.add,JSON.stringify(store));
  await page.screenshot({path:'pc-audit/footer-store-'+width+'.png',fullPage:true});
  await page.close();
 }
}finally{await browser?.close();server.kill()}
