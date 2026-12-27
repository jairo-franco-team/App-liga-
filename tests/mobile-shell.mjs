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
  ['#ljr-public-advertisements .ljr-ad-empty','backgroundColor','rgb(13, 18, 103)'],
  ['#ljr-public-advertisements .ljr-ad-empty-icon','backgroundColor','rgb(25, 60, 169)'],
  ['#ljr-public-advertisements .ljr-ad-empty-title','color','rgb(255, 255, 255)']
 ];
 for(const [selector,property,expected] of expectations){
  const element=page.locator(selector).first();await element.waitFor({state:'visible'});
  assert.equal(await element.evaluate((e,p)=>getComputedStyle(e)[p],property),expected,selector+' '+property);
 }
}
async function assertChampionCardFits(page){
 const card=page.locator('#ljr-current-champions .ljr-champion-card');
 await page.locator('#ljr-current-champions .ljr-champion-select').selectOption('4');
 await page.locator('#ljr-current-champions .ljr-champion-name',{hasText:'TAVERA FC'}).waitFor({state:'visible'});
 const fit=await card.evaluate(e=>{
  const poster=e.querySelector('.ljr-champion-poster'),award=poster.querySelector('.ljr-champion-poster-award'),name=e.querySelector('.ljr-champion-name'),pr=poster.getBoundingClientRect();
  const textLines=n=>{const range=document.createRange();range.selectNodeContents(n);return [...new Set([...range.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top)))].length};
  return {columns:getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length,posterOverflow:poster.scrollHeight-poster.clientHeight,allInside:[...poster.children].every(n=>{const r=n.getBoundingClientRect();return r.top>=pr.top-1&&r.bottom<=pr.bottom+1&&r.left>=pr.left-1&&r.right<=pr.right+1}),awardLines:textLines(award),nameLines:textLines(name)};
 });
 assert.equal(fit.columns,1,'mobile champion layout has one column: '+JSON.stringify(fit));
 assert.ok(fit.posterOverflow<=1&&fit.allInside,'poster grows to fit the crest and all text: '+JSON.stringify(fit));
 assert.equal(fit.awardLines,1,'CAMPEÓN is not split across lines');
 assert.equal(fit.nameLines,1,'TAVERA FC stays on one line');
}
try{
 const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let blockOptionalBundle=false;
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!=='https://mobile.test')return r.abort();
  const name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,'dist',name);
  if(blockOptionalBundle&&/^assets\/index-.*\.js$/.test(name))return r.abort();
  try{await r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404,body:'missing'})}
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
 await page.locator('#ljr-current-champions .ljr-champion-select').waitFor({state:'visible'});
 await page.locator('#ljr-current-champions .ljr-champion-select').selectOption('4');
 await page.locator('#ljr-current-champions .ljr-champion-name',{hasText:'TAVERA FC'}).waitFor({state:'visible'});
 const champion=page.locator('#ljr-current-champions');
 assert.equal(await champion.locator('a[href]').count(),0);
 await champion.locator('.ljr-champion-poster-crest').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>document.querySelector('#ljr-current-champions .ljr-champion-poster-crest')?.naturalWidth>0);
 assert.equal(await champion.locator('.ljr-champion-poster-crest').evaluate(e=>new URL(e.src).origin===location.origin),true,'poster crest is local');
 await page.locator('#ljr-league-summary .ljr-summary-stat').first().waitFor({state:'visible'});
 for(const tab of ['Goleo','Resultados','Disciplina','Reportes']){
  await page.locator('#ljr-league-summary').getByRole('button',{name:tab,exact:true}).click();
  assert.equal(await page.locator('#ljr-league-summary a[href*="juventinorosasliga.com"]').count(),0,'no green redirect in '+tab);
 }
 await page.locator('#ljr-public-advertisements .ljr-ad-empty').waitFor({state:'visible'});
 assert.equal(await page.locator('#ljr-public-advertisements a[href*="juventinorosasliga.com"]').count(),0);
 console.log('PASS: Home champions, reports and advertising operate independently of the reference website');
 await assertHomePalette(page);
 await assertChampionCardFits(page);
 console.log('PASS: narrow mobile champion card fits all text without clipping');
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
 const wide=await browser.newPage({viewport:{width:1363,height:936}});
 await wide.route('**/*',async r=>{
  const u=new URL(r.request().url());if(u.origin!=='https://mobile.test')return r.abort();
  const name=u.pathname==='/'?'index.html':u.pathname.slice(1),file=path.resolve(root,'dist',name);
  try{await r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404,body:'missing'})}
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
  await assertHomePalette(wide);
  await assertChampionCardFits(wide);
  console.log('PASS: wide forced mobile champion card stacks and fits all text without clipping');
  console.log('PASS: forced wide mobile Home uses the same blue and white palette');
 }finally{await wide.close()}
}finally{await browser.close()}
