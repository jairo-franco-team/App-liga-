import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
async function assertHomePalette(page){
 const expectations=[
  ['#ljr-current-champions .ljr-champion-card','backgroundColor','rgb(13, 18, 103)'],
  ['#ljr-current-champions .ljr-champion-select','backgroundColor','rgb(25, 60, 169)'],
  ['#ljr-current-champions .ljr-champion-select','color','rgb(255, 255, 255)'],
  ['#ljr-current-champions .ljr-champion-label','color','rgb(255, 255, 255)'],
  ['#ljr-league-summary','backgroundColor','rgb(13, 18, 103)'],
  ['#ljr-league-summary .ljr-summary-stat','backgroundColor','rgb(23, 37, 131)'],
  ['#ljr-league-summary button[aria-pressed="true"]','backgroundColor','rgb(23, 70, 200)'],
  ['#ljr-league-summary button[aria-pressed="true"]','color','rgb(255, 255, 255)'],
  ['#ljr-public-advertisements .ljr-ad-card','backgroundColor','rgb(13, 18, 103)'],
  ['#ljr-public-advertisements .ljr-ad-title','color','rgb(255, 255, 255)'],
  ['#ljr-public-advertisements-secondary .ljr-ad-card','backgroundColor','rgb(13, 18, 103)']
 ];
 for(const [selector,property,expected] of expectations){
  const element=page.locator(selector).first();await element.waitFor({state:'visible'});
  assert.equal(await element.evaluate((e,p)=>getComputedStyle(e)[p],property),expected,selector+' '+property);
 }
}
async function assertRestoredMedia(page){
 const champion=page.locator('#ljr-current-champions');
 await champion.locator('select').selectOption('4');
 await champion.locator('.ljr-champion-name',{hasText:'TAVERA FC'}).waitFor({state:'visible'});
 const poster=champion.locator('img.ljr-champion-poster');await poster.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('#ljr-current-champions img.ljr-champion-poster')?.naturalWidth>0);
 const p=await poster.evaluate(e=>({local:new URL(e.src).origin===location.origin,path:new URL(e.src).pathname,w:e.naturalWidth,h:e.naturalHeight,fit:getComputedStyle(e).objectFit,linked:!!e.closest('a'),columns:getComputedStyle(e.closest('.ljr-champion-card')).gridTemplateColumns.trim().split(/\s+/).length,ratio:e.getBoundingClientRect().width/e.getBoundingClientRect().height}));
 assert.equal(p.local,true);assert.match(p.path,/\/assets\/season-2026\/champions\/tavera-copa-2026\.png$/);assert.deepEqual([p.w,p.h],[600,469]);assert.equal(p.fit,'contain');assert.equal(p.linked,false);assert.equal(p.columns,1);assert.ok(Math.abs(p.ratio-600/469)<.02,'original poster aspect ratio');
 assert.equal(await champion.locator('a[href]').count(),0,'no external links on champion card');
 const ad=page.locator('#ljr-public-advertisements .ljr-ad-example').filter({has:page.getByRole('heading',{name:'TuPedidoJR · Ejemplo',exact:true})});
 await ad.getByRole('heading',{name:'TuPedidoJR · Ejemplo'}).waitFor({state:'visible'});
 const img=ad.locator('img.ljr-ad-image');await img.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('#ljr-public-advertisements img.ljr-ad-image')?.naturalWidth>0);
 const a=await img.evaluate(e=>({local:new URL(e.src).origin===location.origin,path:new URL(e.src).pathname,w:e.naturalWidth,h:e.naturalHeight,fit:getComputedStyle(e).objectFit,linked:!!e.closest('a')}));
 assert.equal(a.local,true);assert.match(a.path,/\/ads-media\/tupedidojr-20261227\.jpg$/);assert.deepEqual([a.w,a.h],[900,267]);assert.equal(a.fit,'contain');assert.equal(a.linked,false);assert.equal(await ad.locator('a[href]').count(),0,'original ad is not an outgoing link');
}
async function assertNewExample(page,selector,file,kind='image'){
 selector+=(kind==='video'?':has(video[src$="/'+file+'"])':':has(img[src$="/'+file+'"])');
 const card=page.locator(selector);await card.waitFor({state:'visible',timeout:20000});
 // Scroll the card before waiting for lazy media. The media box must already have geometry.
 const reserved=await card.locator(kind==='video'?'video':'img.ljr-ad-image').evaluate(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,width:e.getAttribute('width'),height:e.getAttribute('height')}));
 assert.ok(reserved.w>100&&reserved.h>0&&Number(reserved.width)>0&&Number(reserved.height)>0,'bundled media reserves its dimensions: '+file+' '+JSON.stringify(reserved));
 await card.scrollIntoViewIfNeeded();
 const visual=card.locator((kind==='video'?'video':'img.ljr-ad-image')+'[src$="/'+file+'"]');await visual.waitFor({state:'visible',timeout:20000});await visual.scrollIntoViewIfNeeded();
 const details=await visual.evaluate(e=>({src:e.src,origin:new URL(e.src).origin,linked:!!e.closest('a'),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,fit:getComputedStyle(e).objectFit}));
 assert.equal(details.origin,'https://mobile.test');assert.ok(details.src.endsWith('/ads-media/'+file));assert.equal(details.linked,false);
 assert.ok(details.width>100&&details.height>0);assert.equal(details.fit,'contain');assert.equal(await card.locator('a[href]').count(),0);
 if(kind==='video'){
  assert.equal(await visual.evaluate(v=>v.autoplay),false);assert.equal(await visual.evaluate(v=>v.controls&&v.muted&&v.playsInline),true);
  assert.match(await visual.getAttribute('poster'),/ejemplo-comercio-video\.jpg$/);
  await visual.evaluate(v=>v.play());await page.waitForFunction(()=>document.querySelector('#ljr-public-advertisements video')?.currentTime>0,null,{timeout:10000});await visual.evaluate(v=>v.pause());
 }else{
  await page.waitForFunction(s=>document.querySelector(s+' img.ljr-ad-image')?.naturalWidth>0,selector,{timeout:10000});
  if(file.includes('cuadrado'))assert.equal(await visual.evaluate(e=>e.naturalWidth===e.naturalHeight),true);
 }
}
try{
 const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let blockOptionalBundle=false;
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!=='https://mobile.test')return r.abort();
  const name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,'dist',name);
  if(blockOptionalBundle&&/^assets\/index-.*\.js$/.test(name))return r.abort();
  try{await r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.mp4':'video/mp4'})[path.extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404,body:'missing'})}
 });
 blockOptionalBundle=true;
 await page.goto('https://mobile.test/?mode=apk&boot-isolation=1#/home',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go,null,{timeout:5000});
 assert.equal(await page.locator('#screen').evaluate(e=>e.children.length>0),true,'core navigation and Home work before optional feature bundles finish');
 blockOptionalBundle=false;
 await page.goto('https://mobile.test/?mode=apk#/home',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go&&!document.documentElement.classList.contains('ljr-preboot'));
 assert.equal(await page.locator('#app>.topbar').evaluate(e=>getComputedStyle(e,'::before').display),'block','Home retains its league crest over the restored artwork');
 // Home must remain usable with all non-app requests blocked, including the former reference site.
 await assertRestoredMedia(page);
 console.log('PASS: original championship poster and TuPedidoJR banner load locally without external links on mobile');
 await page.locator('#ljr-league-summary .ljr-summary-stat').first().waitFor({state:'visible'});
 for(const tab of ['Goleo','Resultados','Disciplina','Reportes']){
  await page.locator('#ljr-league-summary').getByRole('button',{name:tab,exact:true}).click();
  assert.equal(await page.locator('#ljr-league-summary a[href*="juventinorosasliga.com"]').count(),0,'no green redirect in '+tab);
 }
 await page.locator('#ljr-public-advertisements .ljr-ad-example').first().waitFor({state:'visible'});
 assert.equal(await page.locator('#ljr-public-advertisements a[href*="juventinorosasliga.com"]').count(),0);
 console.log('PASS: Home champions, reports and advertising operate independently of the reference website');
 await assertHomePalette(page);
 await assertNewExample(page,'#ljr-public-advertisements-secondary .ljr-ad-example','ejemplo-tacos-cuadrado.jpg');
 await assertNewExample(page,'#ljr-public-advertisements .ljr-ad-example','ejemplo-panaderia-banner.jpg');
 assert.equal(await page.locator('#ljr-public-advertisements .ljr-ad-example').count(),2);
 console.log('PASS: two main ads and an extra square local advertisement on Home');
 console.log('PASS: mobile Home champions, summary and advertising use the blue and white palette');
 const go=async r=>{await page.evaluate(r=>window.LJR_MAIN_ROUTE.go(r),r);await page.waitForTimeout(950)};
 await go('history');
 await page.evaluate(()=>{window.__chromeCalls=0;const sync=window.LJR_CHROME.sync;window.LJR_CHROME.sync=function(...args){window.__chromeCalls++;return sync.apply(this,args)}});
 await page.waitForTimeout(1200);
 assert.ok(await page.evaluate(()=>window.__chromeCalls)<10,'idle history must not keep measuring/rebuilding its header');
 const back=await page.locator('.v620-history-top .ljr-chrome-actions .ljr-back-control').boundingBox();
 assert.ok(back.y>=24,'history controls must be lowered inside their header: '+back.y);
 const height=await page.locator('.v620-history-top').evaluate(e=>e.getBoundingClientRect().height);
 await page.evaluate(()=>{document.querySelector('#screen').scrollTop=240});await page.waitForTimeout(400);
 assert.ok(await page.locator('.v620-history-top').evaluate(e=>e.getBoundingClientRect().height)<height,'history collapses on scroll');
 await go('competition');const layouts=[];
 for(const tab of ['fixtures','standings','bracket']){
  await page.evaluate(tab=>{const state=window.LJR_MAIN_ROUTE.state;state.competitionTab=tab;localStorage.setItem('competitionTab',tab);window.LJR_MAIN_ROUTE.render()},tab);await page.waitForFunction(()=>!document.documentElement.classList.contains('ljr-route-staging')&&!document.body.classList.contains('ljr-nav-animating'));await page.waitForTimeout(1250);
  layouts.push(await page.evaluate(()=>{const e=document.querySelector('#screen>.tabs');const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}));
 }
 assert.deepEqual(layouts[1],layouts[0],'classification tabs keep their geometry');assert.deepEqual(layouts[2],layouts[0],'bracket tabs keep their geometry');
 await go('more');const loading=await page.evaluate(()=>{
  window.LJR_MAIN_ROUTE.go('teams');const loader=document.getElementById('ljr-route-loader'),nav=document.querySelector('.bottom-nav'),r=nav.getBoundingClientRect();
  return {visible:getComputedStyle(loader).display!=='none',nav:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.bottom-nav')===nav,circle:parseFloat(getComputedStyle(loader.querySelector('i')).width),animation:getComputedStyle(loader.querySelector('i')).animationName,tinyLoader:document.getElementById('ljr-boot')?getComputedStyle(document.getElementById('ljr-boot')).display:'none'};
 });
 assert.equal(loading.visible,true,'navigation has a loading indicator');assert.equal(loading.nav,true,'loading reference keeps bottom navigation visible and usable');assert.ok(loading.circle>=48,'loading circle is larger');
 assert.equal(loading.animation,'none','single route loading ring remains fixed, without spinning');
 assert.equal(loading.tinyLoader,'none','small duplicate bootstrap loader is hidden on mobile');
 await page.waitForTimeout(1100);assert.equal(await page.locator('#ljr-route-loader').isVisible(),false,'loading indicator releases the new view');
 await page.evaluate(()=>{
  function event(type,x){const e=new Event(type,{bubbles:true});Object.defineProperty(e,type==='touchend'?'changedTouches':'touches',{value:[{clientX:x,clientY:350}]});document.querySelector('#screen').dispatchEvent(e)}
  event('touchstart',8);event('touchend',140);
 });await page.waitForTimeout(1100);assert.equal(await page.evaluate(()=>location.hash),'#/more','edge swipe returns to the previous section');
 // Five individually colored bottom-nav icons, even after other screens render.
 const rainbow=await page.locator('.bottom-nav .nav-item[data-route] .nav-icon').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.closest('.nav-item').getAttribute('data-route'),getComputedStyle(n).color])));
 for(const [route,color] of Object.entries({home:'rgb(255, 93, 131)',competition:'rgb(255, 200, 88)',video:'rgb(87, 239, 163)',fantasy:'rgb(69, 207, 255)',more:'rgb(178, 139, 255)'})){
  assert.equal(rainbow[route],color,route+' keeps its own rainbow navigation icon color');
 }
 await go('ligaQR');
 const qr=await page.locator('.v64-qr-frame').boundingBox(),title=await page.locator('.v64-qr-intro').boundingBox();
 assert.ok(title.y+title.height<=qr.y,'QR introduction stays above the code');
 assert.equal(await page.locator('.v64-qr-frame img').evaluate(e=>e.complete&&e.naturalWidth>0),true,'bundled QR loads with every external request blocked');
 await go('quizArena');
 assert.equal(await page.locator('#ljr-game-back').count(),0,'quiz splash has no newly injected arrow');
 assert.equal(await page.locator('.v1390-before-start summary').isVisible(),true,'quiz ranking remains in the visible game portal');
 await page.locator('[data-v531-quiz-start]').first().click();await page.waitForTimeout(500);
 const originalBack=page.locator('#v612-quiz-portal [data-v531-view="hub"] [data-v531-quiz-back]');
 assert.equal(await originalBack.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),true,'the game fallback arrow never covers its original hub arrow');
 await go('quiniela');
 // Quiniela is a delegated async mount; check AFTER the game has mounted and
 // the ranking observer has been notified, not at an arbitrary RAF boundary.
 await page.waitForFunction(()=>document.querySelectorAll('[data-v1390-ranking]').length===1,null,{timeout:6000});
 const rank=page.locator('[data-v1390-ranking]');assert.equal(await rank.count(),1,'game ranking is unique');
 assert.equal(await page.locator('[data-ljr-offline-link]').count()>0,true,'offline section is available');
 assert.deepEqual(errors,[],'no JavaScript errors');
 fs.mkdirSync(path.resolve(root,'artifacts/mobile-shell'),{recursive:true});await page.screenshot({path:path.resolve(root,'artifacts/mobile-shell/quiniela.png')});
 console.log('PASS: lowered/collapsible headers, stable competition tabs, loader, edge back, QR, game ranking and offline access');
 // The forced mobile preview on a wide browser must retain the *same* existing account control.
 await page.goto('https://mobile.test/?mode=apk#/predictorSix',{waitUntil:'domcontentloaded'});
 const intro=page.locator('.v589-page.intro');
 await intro.locator('[data-v1390-ranking] summary').waitFor({state:'visible'});
 for(const expanded of [false,true]){
  if(expanded)await intro.locator('summary').first().click();
  const boxes=await intro.evaluate(root=>['.v589-intro-copy','.v589-intro-actions','[data-v1390-ranking]'].map(sel=>root.querySelector(sel).getBoundingClientRect().toJSON()));
  assert.ok(boxes[0].bottom<=boxes[1].top+1&&boxes[1].bottom<=boxes[2].top+1,'Ranking and actions fit below instructions '+JSON.stringify(boxes));
 }
 await page.locator('[data-v589-guest]').click();
 const second=page.locator('[data-v589-journey="2"]');
 await second.waitFor({state:'visible'});
 await second.click();
 const selected=await second.textContent();
 const beforeX=await second.evaluate(b=>b.getBoundingClientRect().x);
 await page.evaluate(()=>window.dispatchEvent(new Event('ljr:official-data')));
 assert.equal(await second.getAttribute('aria-pressed'),'true');
 assert.equal(await second.textContent(),selected);
 assert.ok(Math.abs(await second.evaluate(b=>b.getBoundingClientRect().x)-beforeX)<2);
 assert.equal(await page.locator('.v589-switch').evaluate(e=>getComputedStyle(e).position),'relative');
 console.log('PASS: Pronostica Seis ranking flows below actions and selected round remains stable');
 for(const mode of ['mobile','apk']){
  await page.goto('https://mobile.test/?mode='+mode+'#/jrControl',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go&&!document.documentElement.classList.contains('ljr-preboot'));
  await page.locator('#screen .v726-tools-page').waitFor({state:'attached',timeout:15000});
  assert.equal(await page.evaluate(()=>location.hash),'#/leagueTools');
  assert.equal(await page.locator('[data-liga-tools]:visible,[data-v569-admin-link]:visible,.ljr-cms-entry:visible,[data-route="jrControl"]:visible,[data-route="publicationCenter"]:visible').count(),0);
  assert.ok(await page.locator('#screen [data-route="ligaQR"]').count()>0);
  assert.equal(await page.locator('[data-v105-route="jrControl"]:visible,[data-v105-action="audit"]:visible,[data-v606-hub]:visible').count(),0);
  await page.evaluate(()=>window.LJR_MAIN_ROUTE.go('publicationCenter'));
  assert.equal(await page.evaluate(()=>location.hash),'#/leagueTools');
 }
 await page.goto('https://mobile.test/?mode=mobile&panel=liga#/home',{waitUntil:'load'});
 await page.locator('.liga-media-modal input[name="username"]').first().waitFor({state:'attached',timeout:15000});
 assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('ljr-owner-session')),false);
 assert.equal(await page.locator('.ljr-cms-entry:visible,[data-liga-tools]:visible').count(),0);
 console.log('PASS: public mobile and APK hide management and redirect private routes');
 const wide=await browser.newPage({viewport:{width:1363,height:936}});
 await wide.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!=='https://mobile.test')return r.abort();
  const name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,'dist',name);
  try{await r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.mp4':'video/mp4'})[path.extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404,body:'missing'})}
 });
 try{
  await wide.goto('https://mobile.test/?mode=mobile#/home',{waitUntil:'domcontentloaded'});
  await wide.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go&&!document.documentElement.classList.contains('ljr-preboot')&&!document.documentElement.classList.contains('ljr-route-staging')&&document.body.dataset.appRoute==='home');
  const profile=wide.getByRole('button',{name:'Mi perfil',exact:true});
  await profile.waitFor({state:'visible'});
  const measure=()=>profile.evaluate(e=>{const r=e.getBoundingClientRect(),h=e.closest('header').getBoundingClientRect(),a=document.querySelector('#app').getBoundingClientRect(),g=e.closest('.ljr-chrome-right');return {x:r.x,y:r.y,w:r.width,h:r.height,headerHeight:h.height,headerTop:h.top,appRight:a.right,groupPosition:getComputedStyle(g).position,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),scroll:window.scrollY}});
  const before=await measure();
  assert.equal(await profile.count(),1,'one original profile control');
  assert.ok(Math.abs(before.y-13)<1&&Math.abs(before.appRight-before.x-before.w-14)<1,'original top/right insets: '+JSON.stringify(before));
  assert.deepEqual([before.w,before.h],[32,32],'original icon size');
  for(const target of [1200,2400]){
   await wide.evaluate(y=>window.scrollTo(0,y),target);
   await wide.waitForFunction(y=>window.scrollY>=y-50,target);
   const after=await measure();
   assert.ok(Math.abs(after.x-before.x)<1&&Math.abs(after.y-before.y)<1,'profile remains at its original position after page scroll: '+JSON.stringify({before,after}));
   assert.equal(after.groupPosition,'fixed','only the original right-side control is viewport-fixed');
   assert.deepEqual([after.w,after.h,after.headerHeight],[before.w,before.h,before.headerHeight],'no new bar or change to original control dimensions');
   assert.ok(after.headerTop<0,'original header continues to scroll; no full-width fixed bar');
   assert.equal(after.hit,true,'profile remains usable after scroll: '+JSON.stringify(after));
   assert.equal(await wide.locator('#app>.topbar').count(),1,'no duplicate header');
  }
  await wide.evaluate(()=>window.scrollTo(0,0));
  await wide.waitForFunction(()=>window.scrollY===0);
  assert.ok(Math.abs((await measure()).y-before.y)<1,'profile restores its exact initial position');
  console.log('PASS: forced mobile preview profile stays fixed at the original location');
  await assertRestoredMedia(wide);
  console.log('PASS: original championship poster and TuPedidoJR banner load locally without external links on wide mobile');
  await assertHomePalette(wide);
  console.log('PASS: forced wide mobile Home uses the same blue and white palette');
  await assertNewExample(wide,'#ljr-public-advertisements-secondary .ljr-ad-example','ejemplo-tacos-cuadrado.jpg');
  for(const [route,file,kind] of [['competition','ejemplo-deportes-banner.jpg'],['standings','ejemplo-barberia-cuadrado.jpg'],['scorers','ejemplo-bebidas-animado.gif'],['news','ejemplo-comercio-banner.jpg'],['video','ejemplo-comercio-video.mp4','video']]){
   await wide.goto('https://mobile.test/?mode=mobile#/'+route,{waitUntil:'domcontentloaded'});
   await wide.waitForFunction(()=>!document.documentElement.classList.contains('ljr-preboot')&&!document.documentElement.classList.contains('ljr-route-staging'));
   await assertNewExample(wide,'#ljr-public-advertisements .ljr-ad-example',file,kind);
  }
  await wide.goto('https://mobile.test/?mode=mobile#/competition',{waitUntil:'domcontentloaded'});
  await assertNewExample(wide,'#ljr-public-advertisements .ljr-ad-example','ejemplo-taller-banner.jpg');
  assert.equal(await wide.locator('#ljr-public-advertisements .ljr-ad-example').count(),2);
  console.log('PASS: all nine own advertising examples load across Home, competition, standings, scorers, news and video; square images, GIF and playable silent video');
 }finally{await wide.close()}
 // Regression: forced PC in an Android browser that reports desktop screen
 // metrics. The browser width, not its advertised screen or touch capability,
 // must govern both the initial layout and the native Shadow DOM Home.
 for(const [width,mobile,touch,screenWidth] of [[390,true,false,1366],[412,true,true,1366],[691,false,false,1366],[980,false,false,1366],[1440,false,false,1440]]){
  const page=await browser.newPage({viewport:{width,height:844},screen:{width:screenWidth,height:900},isMobile:mobile,hasTouch:touch,serviceWorkers:'block'});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());if(u.origin!=='https://mobile.test')return r.abort();
   const name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,'dist',name);
   try{await r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.mp4':'video/mp4'})[path.extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404,body:'missing'})}
  });
  try{
   await page.goto('https://mobile.test/?mode=desktop#/home',{waitUntil:'domcontentloaded'});
   await page.locator('#ljpc-exact-html-home[data-pc-native-home="ready"]').waitFor({state:'visible',timeout:40000});
   await page.locator('#ljpc-unified-pc-header .ljpc-u-links').waitFor({state:'visible',timeout:30000});
   if(width<=520)await page.waitForFunction(()=>getComputedStyle(document.querySelector('.ljpc-u-links')).display==='grid',{},{timeout:15000});
   assert.equal(await page.locator('.ljr-cms-entry:visible,[data-liga-tools]:visible,[data-v569-admin-link]:visible').count(),0,'desktop visitor does not see management');
   const fit=await page.evaluate(()=>{
    const rect=e=>{const r=e?.getBoundingClientRect();return r?{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,scroll:e.scrollWidth,client:e.clientWidth}:null};
    const root=document.querySelector('#ljpc-exact-html-home').shadowRoot;
    const nav=document.querySelector('.ljpc-u-links'),header=document.querySelector('#ljpc-unified-pc-header');
    const names=['page layout container','stories list container','stories wrapper','banner container','hero section container','featured hero article card','highlighted articles sidebar','news section container','news row 1 container','news row 2 container','video highlights section','spotlight videos section'];
    const boxes=Object.fromEntries(names.map(name=>[name,rect(root.querySelector('[data-name="'+name+'"]'))]));
    return {viewport:innerWidth,visual:visualViewport.width,scale:visualViewport.scale,meta:document.querySelector('meta[name="viewport"]').content,body:rect(document.body),screen:rect(document.getElementById('screen')),header:rect(header),nav:rect(nav),links:[...nav.children].map(e=>rect(e.matches('details')?e.querySelector('summary'):e)),scores:rect(header.querySelector('.ljpc-u-matchlist')),all:rect(header.querySelector('.ljpc-u-all')),boxes,htmlScroll:document.documentElement.scrollWidth,desktop:document.body.classList.contains('lj-desktop')};
   });
   assert.ok(fit.desktop&&fit.meta.includes('width=device-width')&&Math.abs(fit.viewport-width)<=2&&Math.abs(fit.visual-width)<=2&&Math.abs(fit.scale-1)<0.03,'PC viewport is not forced/zoomed: '+JSON.stringify(fit));
   const inside=box=>box&&box.width>0&&box.height>0&&box.left>=-2&&box.right<=width+2;
   assert.ok([fit.header,fit.screen,fit.scores,fit.all,...Object.values(fit.boxes)].every(inside),'PC Home sections must fit viewport: '+JSON.stringify(fit));
   assert.ok(fit.htmlScroll<=width+2,'Document horizontal overflow: '+JSON.stringify(fit));
   if(width<=520){
    assert.equal(fit.links.length,6);
    assert.ok(fit.links.every(inside),'Six PC navigation controls remain visible: '+JSON.stringify(fit.links));
    assert.ok(fit.all.top>=fit.scores.bottom-2,'All matches link must not shrink or cover the results rail');
   }
   await page.locator('#ljr-public-advertisements-secondary .ljr-ad-example').waitFor({state:'visible',timeout:40000});
   assert.equal(await page.locator('#ljr-pc-public-extras > #ljr-public-advertisements .ljr-ad-example').count(),2);
   if(width===390){
    await page.locator('#ljpc-exact-html-home [data-name="next story button"]').click();
    await page.waitForFunction(()=>document.querySelector('#ljpc-exact-html-home').shadowRoot.querySelector('[data-name="stories wrapper"]').scrollLeft>10,{},{timeout:10000});
    await page.locator('#ljpc-unified-pc-header .ljpc-u-links button[data-ljpc-u-go="pc-fixtures"]').click();
    await page.locator('#ljr-public-advertisements img[src$="/ejemplo-taller-banner.jpg"]').waitFor({state:'visible',timeout:40000});
    assert.equal(await page.locator('#ljr-public-advertisements .ljr-ad-example').count(),2);
    assert.equal(await page.evaluate(()=>innerWidth),width);
   }
   console.log('PASS forced PC responsive '+width+'px: original navigation, match rail, stories, banner, hero, lower cards and ads fit the real viewport (desktop screen report '+screenWidth+'px)');
  }finally{await page.close()}
 }
 // Cambio de contraseña con API simulada y sin cuentas reales.
 for(const width of [360,412,1366]){
  const page=await browser.newPage({viewport:{width,height:760}});
  try{
   const requests=[];
   const username=width===360?'presidente':width===412?'editor-test':'';
   await page.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='https://local.test')return route.abort();
    if(u.pathname==='/api/login')return route.fulfill({json:{token:'mock-session',admin:{username,name:'Prueba',owner:false}}});
    if(u.pathname==='/api/password'){
     requests.push(req.postDataJSON());
     return requests.length===1?route.fulfill({status:422,json:{error:'Revisa la clave'}}):route.fulfill({json:{ok:true}});
    }
    if(u.pathname.startsWith('/api/'))return route.fulfill({json:{items:[]}});
    return route.fulfill({contentType:'text/html',body:'<main id="screen"></main>'});
   });
   await page.goto('https://local.test/');
   await page.evaluate(()=>{window.LJR_V569_AUTH={currentAccount:()=>({phone:'5551234567'})}});
   await page.addStyleTag({path:path.join(root,'public/media-ui.css')});
   await page.addScriptTag({path:path.join(root,'public/media-client.js')});
   await page.addScriptTag({path:path.join(root,'src/v620-admin-access-biometric.js')});
   await page.evaluate(()=>window.LJR_MEDIA.login());
   await page.fill('[name=username]',username||'otra-cuenta');
   await page.fill('[name=password]','clave-simulada-1');
   await page.click('form [type=submit]');
   await page.click('[data-password]');
   const form=page.locator('[data-password-change]');
   await form.locator('[name=password]').fill('clave-simulada-2');
   await form.locator('[name=confirmation]').fill('clave-simulada-3');
   await form.locator('button').click();
   assert.equal(requests.length,0);
   await form.locator('[name=confirmation]').fill('clave-simulada-2');
   await form.locator('button').click();
   await page.waitForSelector('[data-status]:has-text("Revisa la clave")');
   assert.equal(await page.evaluate(()=>localStorage.getItem('liga-media-session')),'mock-session');
   await form.locator('button').click();
   await page.waitForSelector('[data-status]:has-text("Contraseña guardada")');
   assert.deepEqual(requests,[{password:'clave-simulada-2'},{password:'clave-simulada-2'}]);
   assert.equal(await page.inputValue('[name=username]'),username);
   assert.equal(await page.inputValue('[name=password]'),'');
   assert.equal(await page.evaluate(()=>localStorage.getItem('liga-media-session')),null);
   assert.equal(page.url(),'https://local.test/');
   console.log('PASS cambio de contraseña dentro de la app',width);
  }finally{await page.close()}
 }
 // Isolated admin login with simulated authenticators. No external requests.
 for(const mode of ['unsupported','native','denied','web','cancel']){
  const page=await browser.newPage({viewport:{width:360,height:740}});
  try{
   let checks=0;
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/api/me'){
     checks++;
     return route.fulfill({status:mode==='denied'?401:200,json:{admin:{name:'Mock',owner:true}}});
    }
    if(url.pathname==='/api/media')return route.fulfill({json:{items:[]}});
    return route.fulfill({contentType:'text/html',body:'<main id="screen"></main>'});
   });
   await page.goto('https://local.test/');
   await page.evaluate(mode=>{
    if(['native','denied'].includes(mode))window.LJR_ADMIN_BIOMETRIC={
     hasSession:async()=>({saved:true}),unlockSession:async()=>({token:'mock'})
    };
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable=async()=>mode!=='unsupported';
    navigator.credentials.get=async()=>{
     if(mode==='cancel')throw new DOMException('cancel','NotAllowedError');
     return {};
    };
   },mode);
   await page.addScriptTag({path:path.join(root,'public/media-client.js')});
   await page.evaluate(()=>{
    localStorage.setItem('ljr-admin-webauthn-v620',JSON.stringify({credentialId:'YWJj'}));
    localStorage.setItem('liga-media-session','mock');
    localStorage.setItem('ljr-admin-remember-v620',JSON.stringify({expiresAt:Date.now()+60000}));
   });
   await page.addScriptTag({path:path.join(root,'src/v620-admin-access-biometric.js')});
   await page.evaluate(()=>window.LJR_MEDIA.login(()=>document.body.dataset.done='yes'));
   await page.waitForSelector('[data-v620-phone]');
   const button=page.getByRole('button',{name:/Entrar con huella/});
   assert.equal(await button.count(),mode==='unsupported'?0:1);
   assert.equal(await page.locator('[data-v620-register-bio]').isChecked(),false);
   const valid=['native','web'].includes(mode);
   if(mode!=='unsupported'){
    await button.click();
    await page.waitForSelector(valid?'body[data-done=yes]':'[data-status]:has-text("contraseña")',{timeout:10000});
   }
   assert.equal(checks,['unsupported','cancel'].includes(mode)?0:1);
   assert.equal(await page.evaluate(()=>!!window.LJR_MEDIA.admin),valid);
   console.log('PASS biometric admin',mode);
  }finally{await page.close()}
 }
 // Isolated feed: no real network, no media prefetch below the fold.
 {
  const page=await browser.newPage({viewport:{width:390,height:740}});
  try{
   let calls=0;
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/api/media'){
     calls++;
     return route.fulfill({json:{items:[{id:'fixture',placement:'home',kind:'video',mime:'video/mp4',category:'all',title:'Local'}]}});
    }
    if(url.pathname.startsWith('/api/file/'))return route.fulfill({status:204});
    return route.fulfill({contentType:'text/html',body:'<main id="screen"><div style="height:3200px"></div></main>'});
   });
   await page.goto('https://local.test/');
   await page.evaluate(()=>{
    window.hiddenFixture=true;
    Object.defineProperty(document,'hidden',{get:()=>window.hiddenFixture});
    window.showFeed=()=>{
     window.hiddenFixture=false;
     document.dispatchEvent(new Event('visibilitychange'));
    };
   });
   await page.addScriptTag({path:path.join(root,'public/media-client.js')});
   assert.equal(calls,0);
   await page.evaluate(()=>{window.showFeed();window.showFeed()});
   const preview=page.locator('video[data-preview-src]');
   await preview.waitFor({state:'attached'});
   assert.equal(await preview.getAttribute('src'),null);
   await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
   await page.locator('video[src*="/api/file/fixture"]').waitFor({state:'attached'});
   await page.evaluate(()=>window.showFeed());
   assert.equal(calls,1);
   console.log('PASS deferred video preview and single foreground media refresh');
  }finally{await page.close()}
 }
for(const width of [360,412,1366]){
 const page=await browser.newPage({viewport:{width,height:800}});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route('https://test.invalid/**',r=>r.fulfill({contentType:'text/html',body:'<main id="screen"></main>'}));
 await page.goto('https://test.invalid/?panel=liga#/predictorSix');
 await page.evaluate(()=>{
 window.calls=[];window.mock={id:'1',owner:true};
 window.LJR_MEDIA={admin:{id:'1',owner:true},api:async()=>({admin:mock}),modal(title,html){
 const n=document.createElement('div');n.className='liga-media-modal';n.innerHTML='<section><header><button data-close>Close</button></header>'+html+'</section>';document.body.append(n);n.querySelector('button').onclick=()=>{n.dispatchEvent(new Event('media-close'));n.remove()};return n}};
 window.LJR_CMS={open:k=>calls.push(k)};window.LJR_ADVERTISEMENTS={open:()=>calls.push('ads')};window.LJR_EDITOR_STUDIO={open:item=>calls.push(item[1])};
 const n=LJR_MEDIA.modal('Admin','<div class="ljr-admin-area"></div>');n.firstChild.className='ljr-admin-manage';
 });
 await page.addScriptTag({path:path.join(root,'src/v1075-admin-editor-center.js')});
 const open=()=>page.evaluate(()=>LJR_EDITOR_CENTER.openPages());
 await page.click('[data-editor-open=page]',{timeout:2000});
 assert.equal(await page.locator('[data-section] option').count(),29);
 assert.equal(await page.locator('[data-section] option:checked').innerText(),'Pronostica Seis');
 await page.fill('[data-page-search]','clasificacion');await page.click('[data-page-content]');
 await open();await page.fill('[data-page-search]','zzzzz');await page.click('[data-edit-ads]');
 await open();await page.click('[data-edit-saved]');
 await open();await page.click('[data-page-visual]');await page.waitForTimeout(950);
 assert.deepEqual(await page.evaluate(()=>calls),['standings','ads','design','predictorSix']);
 assert.equal(await page.locator('.liga-media-modal').count(),0);
 await open();await page.evaluate(()=>mock.owner=false);await page.click('[data-edit-ads]');
 assert.equal(await page.evaluate(()=>calls.length),4);
 await page.evaluate(()=>{LJR_MEDIA.admin=null;dispatchEvent(new Event('liga:admin'))});
 assert.equal(await page.locator('.ljr-editor-page-picker').count(),0);
 await page.evaluate(()=>{LJR_MEDIA.admin={id:'1',owner:false}});await open();
 assert.equal(await page.locator('.ljr-editor-page-picker').count(),0);
 console.log('PASS owner page picker / mocked access',width);await page.close();assert.deepEqual(errors,[]);
 }
}finally{await browser.close()}
