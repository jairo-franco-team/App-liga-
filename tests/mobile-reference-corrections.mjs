import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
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
 await page.goto('https://mobile.test/?mode=apk#/home',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go&&!document.documentElement.classList.contains('ljr-preboot'));
 const go=async r=>{await page.evaluate(r=>window.LJR_MAIN_ROUTE.go(r),r);await page.waitForTimeout(1000)};
 const visible=async selector=>page.locator(selector).evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length&&getComputedStyle(n).display!=='none'&&getComputedStyle(n).visibility!=='hidden').length);


 // V1466g: exercise the persistent nav and both custom headers in handset modes.
 const labels=['Inicio','Competición','Vídeo','Fantasy','Más'];
 const checkNav=async()=>{
  const actual=await page.locator('#app>.bottom-nav .nav-item small').evaluateAll(nodes=>nodes.map(n=>({label:n.textContent,transform:getComputedStyle(n).textTransform,animation:getComputedStyle(n).animationName})));
  assert.deepEqual(actual.map(n=>n.label),labels,'bottom navigation keeps sentence case across route changes');
  assert.ok(actual.every(n=>n.transform==='none'&&n.animation==='none'),'no CSS capitalization or label animation');
 };
 const checkArrows=async()=>{
  for(const width of [360,393,412]){
   await page.setViewportSize({width,height:915});
   for(const route of ['home','more','rankings','club-store']){
    await go(route);await checkNav();
    if(route==='rankings'){
     const head=page.locator('.v32-head-unified');await head.waitFor();
     const back=await head.locator('[data-v32-back]').boundingBox();
     const title=await head.locator('h1').boundingBox();
     assert.ok(back&&title&&back.y+back.height<=title.y+1,'Rankings: back is above, not over, the title at '+width+'px');
    }
    if(route==='club-store'){
     const head=page.locator('.v510-store-head');await head.waitFor();
     const checkStoreHeader=async phase=>{
      const metrics=await head.evaluate(h=>{
       const arrow=h.querySelector('.ljr-back-control svg,[data-v447-store-back] svg'),title=h.querySelector('.v989-store-title'),brand=h.querySelector('.v989-store-kicker'),subtitle=h.querySelector('.v989-store-subtitle'),button=h.querySelector('.v989-store-jump');
       const rect=n=>n.getBoundingClientRect(),textBox=n=>{const range=document.createRange();range.selectNodeContents(n);return range.getBoundingClientRect()};
       const a=rect(arrow),t=textBox(title),k=textBox(brand),s=textBox(subtitle),b=rect(button),r=rect(h),screen=rect(document.querySelector('#screen'));
       const contains=(outer,inner)=>inner.top>=outer.top-1&&inner.left>=outer.left-1&&inner.right<=outer.right+1&&inner.bottom<=outer.bottom+1;
       const overlaps=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
       const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
       return {belowBrand:a.top>=k.bottom-1,clearTitle:!overlaps(a,t),brandVisible:contains(r,k),titleVisible:contains(r,t),subtitleVisible:contains(r,s),buttonVisible:contains(r,b)&&b.height>=30&&b.bottom<=r.bottom-6,buttonClickable:!!hit&&button.contains(hit),textOrder:k.bottom<=t.top+1&&t.bottom<=s.top+1&&s.bottom<=b.top+1,contentBelow:screen.top>=r.bottom-1,headerFits:r.left>=-1&&r.right<=innerWidth+1};
      });
      assert.ok(Object.values(metrics).every(Boolean),'Store at '+width+'px ('+phase+'): '+JSON.stringify(metrics));
     };
     await page.waitForFunction(()=>document.querySelector('.v510-store-head.ljr-scroll-header .ljr-back-control'));
     await checkStoreHeader('top');
     await page.evaluate(()=>{document.querySelector('#screen').scrollTop=260});await page.waitForTimeout(450);
     await checkStoreHeader('scrolled');
     await page.evaluate(()=>{document.querySelector('#screen').scrollTop=0});await page.waitForTimeout(450);
     await checkStoreHeader('returned to top');
     // The real button is not just visible: its original handler still focuses the category rail.
     await head.locator('.v989-store-jump').click();
     assert.ok(await page.locator('.v989-store-categories button.active').evaluate(e=>document.activeElement===e),'category jump still works');
     await page.evaluate(()=>{document.querySelector('#screen').scrollTop=0});
    }
   }
   // Reglamento owns one fixed header and a single clipped scroll surface.
   await go('rulebook');await page.waitForSelector('.v102-rulebook-control-card');
   const checkRulebook=async(initial)=>{
    const metrics=await page.evaluate(initial=>{
     const screen=document.querySelector('#screen'),head=document.querySelector('#app>.topbar'),
       title=head.querySelector('.v1012-rulebook-title'),back=head.querySelector('.ljr-back-control'),
       card=screen.querySelector('.v102-rulebook-control-card'),preview=screen.querySelector('.v60-pdf-shell'),
       reader=screen.querySelector('.v102-rulebook-scroll'),links=[...card.querySelectorAll('.v60-actions>a')];
     const r=e=>e.getBoundingClientRect(),h=r(head),s=r(screen),c=r(card),p=r(preview),t=r(title),b=r(back);
     const inside=(o,x)=>x.top>=o.top-1&&x.bottom<=o.bottom+1&&x.left>=o.left-1&&x.right<=o.right+1;
     const hit=e=>{const x=r(e),a=document.elementFromPoint(x.left+x.width/2,x.top+x.height/2);return !!a&&e.contains(a)};
     const result={headerFixed:getComputedStyle(head).position==='fixed'&&Math.abs(h.top)<1,
       screenBelow:Math.abs(s.top-h.bottom)<=1,headerText:inside(h,t)&&b.right<=t.left+1,
       backClickable:hit(back),screenScroll:getComputedStyle(screen).overflowY==='auto',
       oneScroller:getComputedStyle(reader).overflowY==='visible'};
     if(initial)Object.assign(result,{atTop:screen.scrollTop<=1,cardBelow:c.top>=h.bottom+10,
       separatedCards:p.top>=c.bottom+8,allPdfLinks:links.length===2&&links.every(a=>inside(s,r(a))&&hit(a)&&a.href.includes('.pdf'))});
     else Object.assign(result,{scrolled:screen.scrollTop>50,cardMoved:c.top<h.bottom});
     return result;
    },initial);
    assert.ok(Object.values(metrics).every(Boolean),'Rulebook '+width+'px '+(initial?'top':'scrolled')+': '+JSON.stringify(metrics));
   };
   await page.waitForSelector('.v1012-rulebook-title');await page.evaluate(()=>document.querySelector('#screen').scrollTop=0);
   await page.waitForTimeout(300);await checkRulebook(true);
   await page.evaluate(()=>document.querySelector('#screen').scrollTop=260);await page.waitForTimeout(350);await checkRulebook(false);
   await page.evaluate(()=>document.querySelector('#screen').scrollTop=0);await page.waitForTimeout(300);await checkRulebook(true);
  }
  await page.setViewportSize({width:412,height:915});
 };
 await checkArrows();

 // Match details: the V1420 admin palette must not paint a dark/cyan square
 // behind the three header icons or the active navigation tab.
 await go('match');
 await page.waitForSelector('.v28-top .v28-icon-btn');
 const checkMatchPalette=async()=>{
  const colors=await page.locator('.v28-top .v28-icon-btn').evaluateAll(nodes=>nodes.map(e=>({
   background:getComputedStyle(e).backgroundColor, image:getComputedStyle(e).backgroundImage,
   ink:getComputedStyle(e.querySelector('svg')).stroke,
   color:getComputedStyle(e).color, fill:getComputedStyle(e).webkitTextFillColor,
   active:e.classList.contains('has-active'), badgeBackground:getComputedStyle(e,'::after').backgroundColor,
   badgeFill:getComputedStyle(e,'::after').webkitTextFillColor
  })));
  assert.equal(colors.length,3);
  for(const color of colors){
   assert.equal(color.background,'rgba(0, 0, 0, 0)','match icon stays transparent');
   assert.equal(color.image,'none');
   assert.equal(color.color,'rgb(255, 255, 255)','match icon is white in both notification states');
   assert.equal(color.fill,color.color,'match icon text fill stays white');
   if(color.active){
    assert.equal(color.badgeBackground,'rgb(255, 255, 255)','active notification badge remains white');
    assert.equal(color.badgeFill,'rgb(11, 37, 197)','the checkmark stays legible on the white badge');
   }
   assert.equal(color.ink,color.color,'match glyph uses current color');
  }
  const tabs=await page.locator('.v28-tabs>.v28-tab').evaluateAll(nodes=>nodes.map(e=>({
   active:e.classList.contains('active'),background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,
   fill:getComputedStyle(e).webkitTextFillColor,underline:getComputedStyle(e,'::after').backgroundColor
  })));
  assert.equal(tabs.length,3);assert.equal(tabs.filter(t=>t.active).length,1);
  for(const tab of tabs){
   assert.equal(tab.background,'rgba(0, 0, 0, 0)');
   assert.equal(tab.color,tab.active?'rgb(24, 228, 239)':'rgb(194, 196, 221)');
   assert.equal(tab.fill,tab.color);
   if(tab.active)assert.equal(tab.underline,'rgb(24, 228, 239)');
  }
 };
 await checkMatchPalette();
 const bell=page.locator('[data-v28-notifications]');
 const initialBell=await bell.evaluate(e=>e.classList.contains('has-active'));
 for(const active of [false,true]){
  await bell.evaluate((e,active)=>{e.classList.toggle('has-active',active);e.setAttribute('aria-pressed',String(active))},active);
  await checkMatchPalette();
 }
 await bell.evaluate((e,active)=>{e.classList.toggle('has-active',active);e.setAttribute('aria-pressed',String(active))},initialBell);
 await page.locator('[data-v28-tab="info"]').click();await checkMatchPalette();
 await page.locator('[data-v28-tab="news"]').click();await checkMatchPalette();
 await go('teamDetail');assert.equal(await visible('#app>.topbar'),0,'team has just its original header');assert.equal(await page.locator('.v42-follow').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');const teamShare=await page.locator('.v42-share').boundingBox();assert.ok(Math.abs(teamShare.height-108/922*412)<1,'team action height follows the 922px reference');assert.ok(Math.abs(teamShare.width-teamShare.height)<1,'team Share is square');
 await go('playerDetail');assert.equal(await visible('#app>.topbar'),0,'player has just its own header');assert.equal(await visible('.v379-back'),1,'original player back survives');const playerCompare=await page.locator('.v386-compare').boundingBox(),playerShare=await page.locator('.v379-share').boundingBox();assert.ok(Math.abs(playerCompare.height-108/922*412)<1,'player action height follows the 922px reference');assert.ok(Math.abs(playerShare.width-playerShare.height)<1,'player Share is square');assert.ok(Math.abs(playerShare.height-playerCompare.height)<1,'player actions have equal height');
 for(const width of [360,393]){await page.setViewportSize({width,height:915});for(const route of ['teamDetail','playerDetail']){await go(route);await page.waitForFunction(()=>{const e=document.querySelector('#screen');return e&&Math.abs(e.getBoundingClientRect().x)<.5});const selector=route==='teamDetail'?'.v42-actions button':'.v386-compare,.v379-share';const boxes=await page.locator(selector).evaluateAll(es=>es.filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return {x:b.x,right:b.right,height:b.height}}));assert.ok(boxes.length>=2&&boxes.every(b=>b.x>=0&&b.right<=width&&Math.abs(b.height-108/922*width)<1),route+' reference buttons fit '+width+'px phones: '+JSON.stringify(boxes))}}await page.setViewportSize({width:412,height:915});
 await go('video');const tv=await page.locator('.v17-tv-profile').boundingBox();assert.ok(tv.x+tv.width<=412&&tv.width>=36,'TV profile has a medium hit area inside the viewport');assert.ok(await page.locator('.v17-tv-profile-icon').evaluate(e=>e.getAttribute('src').endsWith('profile-tv-reference.svg')),'TV profile SVG padding no longer shrinks its visible glyph');
 await page.evaluate(()=>{const icon=document.querySelector('.v17-tv-profile-icon');icon.dataset.stability='keep';icon.decoding='async';const probe=document.createElement('span');document.querySelector('#screen').append(probe);probe.remove()});await page.waitForTimeout(600);assert.equal(await page.locator('.v17-tv-profile-icon').getAttribute('data-stability'),'keep','TV avatar survives other page mutations and native image attributes');
 await go('teams');assert.equal(await visible('#app>.topbar'),0);assert.equal(await page.locator('[data-ljr-list-more]').count(),0,'all teams render without pagination');assert.ok(await page.locator('.v27-grid button').count()>25,'directory includes all categories');
 await go('following');assert.equal(await visible('#app>.topbar'),0);await page.locator('[data-v28-picker]').last().click();await page.waitForTimeout(500);assert.equal(await visible('#app>.topbar'),0,'team picker has no extra header');assert.ok((await page.locator('#v28Search').boundingBox()).y<80);await page.locator('[data-v28-close-picker]').click();
 for(const route of ['following','moments','club-store']){await go(route);await page.evaluate(()=>{document.querySelector('#screen').scrollTop=280});await page.waitForTimeout(500);const collision=await page.evaluate(()=>{const head=document.querySelector('.ljr-scroll-header');if(!head)return false;const back=head.querySelector('.ljr-back-control'),title=head.querySelector('h1,.v561-moments-title');if(!back||!title)return false;const a=back.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(title);const b=range.getBoundingClientRect();return a.x+a.width>b.x&&a.x<b.x+b.width&&a.y+a.height>b.y&&a.y<b.y+b.height});assert.equal(collision,false,route+' compact title clears back arrow')}
 await go('more');const box=await page.locator('#app>.topbar').boundingBox();await page.evaluate(()=>document.querySelector('#screen').scrollTop=400);await page.waitForTimeout(500);assert.deepEqual(await page.locator('#app>.topbar').boundingBox(),box,'More is static');
 await go('quizArena');assert.equal(await page.locator('#ljr-game-back').count(),0);
 await go('fantasyTeam');assert.equal(await visible('#ljr-game-back'),1);assert.equal(await visible('[data-v576-back]'),0);
 assert.equal(await page.locator('.bottom-nav .nav-item').first().textContent().then(s=>s.includes('Inicio')),true);
 assert.equal(await page.locator('#ljr-route-loader span').isVisible(),false);
 // Exercise real CMS UI with a fake server boundary: do not publish test media.
 await go('moments');assert.equal(await page.locator('[data-cms-help]').count(),0,'guest does not receive admin controls');
 await page.evaluate(()=>{
 const previous=window.LJR_MEDIA;window.__saved=[];
 window.LJR_MEDIA={...previous,admin:{id:'test-admin'},api:async(p,o={})=>{
  if(p==='content')return {items:window.__saved};if(p==='media'&&o.method==='POST')return {id:'test-video'};if(p.startsWith('media/'))return {};
  if(p.startsWith('content/')&&o.method==='PUT'){window.__saved=[{id:'test-card',...o.body,published:1}];return {revision:1}}return {items:[]};
 }};
 const slot=document.createElement('article');slot.id='admin-test-slot';slot.style.height='140px';slot.innerHTML='<img src="./app-icon.png" alt="Test slot"><img src="./app-icon.png" alt="Keep second">';document.querySelector('#screen').prepend(slot);window.LJR_CMS.editor('page',null,{route:'moments',selector:'#admin-test-slot img:nth-of-type(1)'});
 });
 await page.locator('[data-cms-file]').last().setInputFiles({name:'sample.mp4',mimeType:'video/mp4',buffer:Buffer.from('test media boundary')});await page.locator('.liga-media-modal form button[type=submit]').last().click();await page.waitForTimeout(400);
 assert.equal(await page.locator('#admin-test-slot video').count(),1,'uploaded video replaces the picture in its exact slot');assert.equal(await page.locator('#admin-test-slot video').evaluate(e=>(e.controls||!!e.closest('.v977-player')?.querySelector('[data-v977-action=play]'))&&e.preload==='none'),true,'video loads on demand');await page.evaluate(()=>window.LJR_CMS.refresh());assert.equal(await page.locator('#admin-test-slot video').count(),1,'refresh does not duplicate video');assert.equal(await page.locator('#admin-test-slot img[alt="Keep second"]').count(),1,'video replacement never touches the adjacent photograph');
 // Paste a video link, then replace it with a photograph, without remounting.
 await page.evaluate(()=>window.LJR_CMS.editor('page',window.LJR_CMS.records[0]));await page.locator('.liga-media-modal [name=mediaType]').last().selectOption('video');await page.locator('.liga-media-modal [name=image]').last().fill('https://media.test/pasted.mp4');await page.locator('.liga-media-modal form button[type=submit]').last().click();await page.waitForTimeout(250);assert.equal(await page.locator('#admin-test-slot video').getAttribute('src'),'https://media.test/pasted.mp4');
 await page.evaluate(()=>window.LJR_CMS.editor('page',window.LJR_CMS.records[0]));await page.locator('.liga-media-modal [name=mediaType]').last().selectOption('image');await page.locator('.liga-media-modal [name=image]').last().fill('https://mobile.test/app-icon.png');await page.locator('.liga-media-modal form button[type=submit]').last().click();await page.waitForTimeout(250);assert.equal(await page.locator('#admin-test-slot video').count(),0,'photo replaces previous video immediately');assert.equal(await page.locator('#admin-test-slot img').count(),2,'adjacent photograph survives both replacements');
 await page.evaluate(()=>window.LJR_CMS.editor('page',null,{route:'moments',selector:'#admin-test-slot',mediaType:'video',image:'https://media.test/container.mp4'}));await page.locator('.liga-media-modal form button[type=submit]').last().click();await page.waitForTimeout(250);assert.equal(await page.locator('#admin-test-slot video').count(),1);
 await page.evaluate(()=>window.LJR_CMS.editor('page',window.LJR_CMS.records[0]));await page.locator('.liga-media-modal [name=mediaType]').last().selectOption('image');await page.locator('.liga-media-modal [name=image]').last().fill('https://mobile.test/app-icon.png');await page.locator('.liga-media-modal form button[type=submit]').last().click();await page.waitForTimeout(250);assert.equal(await page.locator('#admin-test-slot video').count(),0,'container removes previous player when switched to image');assert.equal(await page.locator('#admin-test-slot .v977-player').count(),0,'container removes stale controls');assert.equal(await page.evaluate(()=>window.LJR_CMS.records[0].payload.background),undefined,'file-only edits do not silently paint a white box');
 await page.evaluate(()=>window.LJR_CMS.help());assert.ok(await page.locator('.liga-media-modal').last().textContent().then(t=>t.includes('Performance Zone')&&t.includes('24 horas')&&t.includes('Mis publicaciones')));
 await page.goto('https://mobile.test/?mode=mobile#/home',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.LJR_MAIN_ROUTE?.go&&!document.documentElement.classList.contains('ljr-preboot'));
 await checkArrows();
 await go('match');await page.waitForSelector('.v28-top .v28-icon-btn');await checkMatchPalette();
 assert.deepEqual(errors,[],'no runtime exceptions');console.log('PASS corrections: rulebook fixed header and single scroll, original headers, compact spacing, static More, all teams, Fantasy arrow, loader, authorised CMS video and guide');
}finally{await browser.close()}
