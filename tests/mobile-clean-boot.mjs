/* Compiled app: inspect actual DOM insertions and every visible frame, not just
   the finished page. External services are blocked; production code is intact. */
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'artifacts/mobile-clean-boot');
const native=!!process.env.ANDROID_PUBLIC_DIR;
const dist=resolve(root,process.env.ANDROID_PUBLIC_DIR||'dist');
const aliases=native?JSON.parse(readFileSync(resolve(dist,'../liga-asset-aliases.json'),'utf8')):{};
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const missing=[];
const delegated=['accountPrivacy','accountPreferences','accountAdvisor','accountCloud','leagueData','safe-about','televisados'];
const themes={ligaControl:'sport',leagueTools:'facets',discipline:'facets',recruitment:'sport',refereeOffline:'sport',cedulas:'orbit',players:'orbit',v38Weekly:'cyan',bracketBuilder:'facets',publicationCenter:'prism',profile:'prism',accountPassword:'orbit',accountDevices:'facets',accountSecurity:'prism',accountPrivacy:'orbit',accountPreferences:'cyan',accountAdvisor:'facets',notifications:'cyan',permissionBuilder:'orbit',matchCenter:'sport',quiniela:'prism',matchday:'sport',agendaBuilder:'cyan',weatherFields:'cyan',cedulaBuilder:'orbit',rulebook:'facets',ligaQR:'prism',televisados:'sport',v38Alerts:'cyan',suspensionTool:'facets',accountEdit:'orbit',news:'prism',search:'cyan',scheduleChanges:'facets',credentialBuilder:'orbit'};
try{
 const page=await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='https://royal.test')return route.abort();
  let name=decodeURIComponent(url.pathname.replace(/^\/App-liga-\//,''));if(!name||name==='/')name='index.html';
  name=name.replace(/^\//,'');const file=resolve(dist,aliases[name]||name);
  try{await route.fulfill({body:readFileSync(file),contentType:({'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.woff2':'font/woff2'})[extname(file)]||'text/html'});}
  catch{missing.push(name);await route.fulfill({status:404,body:'Missing packaged asset'});}
 });
 await page.addInitScript(({delegated,themes})=>{
  window.__cleanBoot={homeWrites:[],wrongFrames:[],frames:0,tvBootFrames:0,tvBootLeaks:[]};
  const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  Object.defineProperty(Element.prototype,'innerHTML',{...descriptor,set(value){
   const route=document.body?.dataset.appRoute;
   if(this.id==='screen'&&delegated.includes(route)&&String(value).includes('data-v15-home-feature'))window.__cleanBoot.homeWrites.push(route);
   return descriptor.set.call(this,value);
  }});
  function frame(){
   const screen=document.getElementById('screen'),route=location.hash.replace(/^#\/?/,'').split('?')[0]||document.body?.dataset.appRoute;
   const expected=themes[route];
   const startup=document.documentElement.matches('.ljr-preboot,.ljr-route-staging,.ljr-insets-loading')||document.body?.classList.contains('v7-startup-lock')||document.getElementById('v7Startup');
   if(startup&&route==='video'){
    window.__cleanBoot.tvBootFrames++;
    for(const b of document.querySelectorAll('.v17-tv-profile,.v16-tv-original-header')){const c=getComputedStyle(b);if(c.display!=='none'&&c.visibility!=='hidden'&&b.getBoundingClientRect().width>0)window.__cleanBoot.tvBootLeaks.push({stage:document.documentElement.className,startup:!!document.getElementById('v7Startup')});}
   }
   if(screen&&expected&&screen.children.length&&screen.firstElementChild?.attributes.length&&getComputedStyle(screen).visibility==='visible'&&!screen.firstElementChild.matches('[data-ljr-reference-mount],[data-v569-auth-mount]')){
    window.__cleanBoot.frames++;
    if(screen.dataset.capturedDesign!==expected&&window.__cleanBoot.wrongFrames.length<30)window.__cleanBoot.wrongFrames.push({route,expected,actual:screen.dataset.capturedDesign});
   }
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 },{delegated,themes});
 // The app uses a fixed header. Every home story must start below it
 // in both the mobile web build and the assets actually packaged in Android.
 await page.goto('https://royal.test/App-liga-/?mode='+(native?'apk':'mobile')+'#/home',{waitUntil:'domcontentloaded'});
 await page.locator('#screen>.stories .story-ring').first().waitFor();
 for(const width of [360,390,412]){
  await page.setViewportSize({width,height:915});
  await page.waitForFunction(()=>{
   const screen=document.querySelector('#screen'),header=document.querySelector('#app>.topbar'),ring=screen?.querySelector(':scope>.stories .story-ring');
   return !!(header&&ring&&screen.scrollTop===0&&ring.getBoundingClientRect().top>=header.getBoundingClientRect().bottom-.5);
  },undefined,{timeout:10000});
  const edges=await page.locator('#screen>.stories').evaluate(rail=>{
   const first=rail.querySelector('.story:first-of-type'),last=rail.querySelector('.story:last-of-type'),viewport=document.documentElement.clientWidth;
   const header=document.querySelector('#app>.topbar'),screen=document.querySelector('#screen');
   rail.scrollLeft=0;
   const start=first.getBoundingClientRect(),bounds=rail.getBoundingClientRect(),h=header.getBoundingClientRect(),sc=screen.getBoundingClientRect();
   rail.scrollLeft=rail.scrollWidth;
   const end=last.getBoundingClientRect();
   const colors=[document.body,document.querySelector('#app'),header,screen,rail].map(e=>getComputedStyle(e).backgroundColor);
   rail.scrollLeft=0;
   return {start:start.left,end:viewport-end.right,full:[bounds,h,sc].every(r=>Math.abs(r.left)<1&&Math.abs(r.right-viewport)<1),colors};
  });
  assert.ok(edges.full,'Home header, scroll area and stories fill both edges at '+width+'px: '+JSON.stringify(edges));
  assert.ok(edges.start>=14&&edges.end>=14,'Both ends of story rail have visible gutters: '+JSON.stringify(edges));
  assert.equal(new Set(edges.colors).size,1,'Home edge colors are continuous: '+JSON.stringify(edges));
  const paint=await page.evaluate(()=>{const h=document.querySelector('#app>.topbar'),r=document.querySelector('#screen>.stories'),s=document.querySelector('#screen'),a=document.querySelector('#app');return {header:getComputedStyle(h).backgroundImage,attachment:getComputedStyle(h).backgroundAttachment,flat:[r,s,a].every(e=>getComputedStyle(e).backgroundImage==='none'),overlays:['::before','::after'].every(p=>getComputedStyle(r,p).display==='none'||getComputedStyle(r,p).content==='none')}});
  assert.ok(paint.header.includes('radial-gradient')&&paint.attachment.split(',').every(x=>x.trim()==='scroll')&&paint.flat&&paint.overlays,'Home white-blue illumination stays in header; no rectangular moving rail backgrounds: '+JSON.stringify(paint));
  await page.screenshot({path:resolve(out,(native?'native':'web')+'-home-glow-'+width+'.png')});
 }
 // Cold TV URL: the splash must never inherit the body-owned profile icon.
 await page.goto('https://royal.test/App-liga-/?mode='+(native?'apk':'mobile')+'#/video',{waitUntil:'domcontentloaded'});
 await page.locator('body > .v17-tv-profile[data-v16-pinned]').waitFor({state:'visible',timeout:15000});
 const tvBootAudit=await page.evaluate(()=>window.__cleanBoot);
 assert.ok(tvBootAudit.tvBootFrames>0,'Cold TV boot sampled actual loading frames');
 assert.deepEqual(tvBootAudit.tvBootLeaks,[],'TV account is never painted over cold-start or route-loading artwork');
 assert.equal(await page.locator('#v7Startup').count(),0,'Splash leaves before the account is shown');
 const cdp=await page.context().newCDPSession(page);
 async function swipeUp(direction=1){
  const w=page.viewportSize().width;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:w/2,y:540}]});
  for(let i=1;i<=12;i++){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:w/2,y:540-direction*i*30}]});
   await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }
 for(const width of [360,390,412]){
  await page.setViewportSize({width,height:915});
  await page.goto('https://royal.test/App-liga-/'+(native?'?mode=apk':'')+'#/home',{waitUntil:'domcontentloaded'});
  await page.locator('#screen>.stories .story-ring').first().waitFor();
  await page.waitForFunction(()=>!!window.LJR_MAIN_ROUTE?.go);
  await page.evaluate(()=>window.LJR_MAIN_ROUTE.go('video'));
  const tvProfile=page.locator('body > .v17-tv-profile[data-v16-pinned]');
  await tvProfile.waitFor({state:'visible',timeout:15000});
  // Width alone is insufficient while the forward-navigation animation is still translating the screen.
  await page.waitForFunction(()=>{const e=document.querySelector('#screen');return e&&e.querySelector('.v17-tv-hero')&&!document.documentElement.classList.contains('ljr-route-staging')&&!e.getAnimations().some(a=>a.playState==='running')&&Math.abs(parseFloat(getComputedStyle(e).translate)||0)<.5});
  await page.waitForTimeout(250);
  const tvEdges=()=>page.evaluate(()=>({width:document.documentElement.clientWidth,rects:['#screen','.v17-tv','.v17-tv-hero'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return {selector:s,left:r.left,right:r.right,width:r.width,position:c.position,translate:c.translate,transform:c.transform}})}));
  const verifyEdges=async phase=>{const g=await tvEdges();assert.ok(g.rects.every(r=>Math.abs(r.left)<1&&Math.abs(r.right-g.width)<1),'TV fills viewport '+phase+' at '+width+': '+JSON.stringify(g));};
  await verifyEdges('after entry');
  const originalHeader=page.locator('body > .v16-tv-original-header');
  const fixedBrand=originalHeader.locator('.v17-tv-brand');
  const verifyOriginalHeader=async phase=>{
   assert.equal(await page.locator('body > .v16-tv-fixed-header').count(),0,'No obsolete additional fixed bar '+phase);
   assert.equal(await page.locator('.v17-tv-brand').count(),1,'Only the original TV brand exists '+phase);
   assert.equal(await fixedBrand.count(),1,'Original TV brand is in the fixed original top slice '+phase);
   const info=await page.evaluate(()=>{
    const h=document.querySelector('body > .v16-tv-original-header'),s=document.querySelector('#screen'),hero=s.querySelector('.v17-tv-hero'),brand=h.querySelector('.v17-tv-brand'),art=h.querySelector('.v16-tv-header-art'),r=h.getBoundingClientRect(),b=brand.getBoundingClientRect(),title=hero.querySelector('.v17-tv-title').getBoundingClientRect(),style=getComputedStyle(h),heroStyle=getComputedStyle(hero);
    return {top:r.top,left:r.left,right:r.right,bottom:r.bottom,brandBottom:b.bottom,screenTop:s.getBoundingClientRect().top,heroTop:hero.getBoundingClientRect().top+s.scrollTop,titleTop:title.top+s.scrollTop,width:document.documentElement.clientWidth,position:style.position,background:style.backgroundColor,backgroundImage:style.backgroundImage,border:style.borderBottomWidth,shadow:style.boxShadow,feedBackground:getComputedStyle(s.querySelector('.v17-tv-content')).backgroundColor,scroll:s.scrollTop,artOpacity:Number(getComputedStyle(art).opacity),artHeight:art.offsetHeight,heroHeight:hero.offsetHeight,artSame:getComputedStyle(art).backgroundImage===heroStyle.backgroundImage,shadeSame:getComputedStyle(art.querySelector('.v16-tv-header-shade')).backgroundImage===getComputedStyle(hero,'::after').backgroundImage,hit:h.contains(document.elementFromPoint(innerWidth/2,8))};
   });
   assert.ok(Math.abs(info.top)<1&&Math.abs(info.left)<1&&Math.abs(info.right-info.width)<1&&info.position==='fixed'&&info.hit,'Original header remains fixed and masks scrolling content '+phase+': '+JSON.stringify(info));
   assert.ok(info.bottom>=info.brandBottom&&info.bottom<info.titleTop&&Math.abs(info.screenTop)<1&&Math.abs(info.heroTop)<1,'No additional vertical layout height or displaced hero '+phase+': '+JSON.stringify(info));
   assert.ok(info.artHeight===info.heroHeight&&info.artSame&&info.shadeSame,'Initial hero artwork stays aligned with the original hero '+phase+': '+JSON.stringify(info));
   assert.ok(info.background==='rgba(0, 0, 0, 0)'&&info.backgroundImage.includes(info.feedBackground)&&info.backgroundImage.includes('rgba(0, 0, 0, 0)')&&info.border==='0px'&&info.shadow==='none','Scrolled top uses the existing feed blue and a soft lower edge, not an extra strip '+phase+': '+JSON.stringify(info));
   assert.ok(Math.abs(info.artOpacity-(1-Math.min(1,Math.max(0,info.scroll/64))))<.025,'Only the decorative artwork fades with scroll, never the controls '+phase+': '+JSON.stringify(info));
  };
  await originalHeader.waitFor({state:'visible'});
  await verifyOriginalHeader('after entry');
  // Recover any stale V1466e markup without reintroducing its additional row.
  await page.evaluate(()=>{
   const brand=document.querySelector('body > .v16-tv-original-header .v17-tv-brand');
   const obsolete=document.createElement('header');
   obsolete.className='v16-tv-fixed-header';
   obsolete.style.cssText='position:fixed;inset:0 0 auto;height:84px;background:#091b76';
   obsolete.appendChild(brand);document.body.appendChild(obsolete);
  });
  await page.waitForFunction(()=>!document.querySelector('body > .v16-tv-fixed-header')&&!!document.querySelector('body > .v16-tv-original-header .v17-tv-brand'));
  await verifyOriginalHeader('after stale header recovery');
  assert.ok(await fixedBrand.evaluate(e=>{const c=getComputedStyle(e);return c.position==='absolute'&&c.backgroundImage==='none'&&c.backgroundColor==='rgba(0, 0, 0, 0)'&&e.getAttribute('role')==='button'}),'Original logo retains its transparent appearance and functional return-to-top control');
  await page.waitForFunction(()=>{const img=document.querySelector('body > .v16-tv-original-header .v17-tv-logo');return img?.dataset.v16Fallback==='1'&&img.complete&&img.naturalWidth>0},undefined,{timeout:10000});
  const brandBefore=await fixedBrand.boundingBox();
  const before=await tvProfile.boundingBox();
  assert.equal(await page.locator('#screen').evaluate(e=>getComputedStyle(e).getPropertyValue('--v16-account-clearance').trim()),'','The original TV content has no reserved account width');
  assert.ok(before&&before.width>0&&before.height>0,'Visible TV profile at '+width);
  assert.ok(await tvProfile.evaluate(e=>e.matches(':popover-open')&&getComputedStyle(e).position==='fixed'),'The real TV icon alone uses the viewport top layer');
  // Simulate Chrome's browser toolbar shifting the reported visual viewport
  // during normal 1x scrolling. The raw icon rect must not follow it.
  await page.evaluate(()=>{
   const v=visualViewport;Object.defineProperty(v,'offsetTop',{configurable:true,get:()=>123});
   Object.defineProperty(v,'offsetLeft',{configurable:true,get:()=>7});
   v.dispatchEvent(new Event('scroll'));v.dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(100);
  const toolbarShift=await tvProfile.boundingBox();
  assert.ok(toolbarShift&&Math.abs(toolbarShift.y-before.y)<1&&Math.abs(toolbarShift.x-before.x)<1,'Normal browser toolbar offsets cannot move the TV icon');
  await page.evaluate(()=>{delete visualViewport.offsetTop;delete visualViewport.offsetLeft;visualViewport.dispatchEvent(new Event('resize'))});
  // Even a browser reporting a non-unit scale and shifting offsets must not
  // rewrite the main functional login's original fixed coordinates.
  const originalAnchor=await tvProfile.evaluate(e=>({top:e.style.getPropertyValue('--v16-account-top'),right:e.style.getPropertyValue('--v16-account-right')}));
  assert.ok(/^\d+(?:\.\d+)?px$/.test(originalAnchor.top)&&/^\d+(?:\.\d+)?px$/.test(originalAnchor.right),'The original top/right anchor is captured in pixels');
  await page.evaluate(()=>{
   const v=visualViewport;
   for(const [k,val] of [['scale',1.15],['offsetTop',101],['offsetLeft',9],['width',innerWidth-65]])Object.defineProperty(v,k,{configurable:true,get:()=>val});
   v.dispatchEvent(new Event('scroll'));v.dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(100);
  const zoomReported=await tvProfile.boundingBox();
  assert.ok(zoomReported&&Math.abs(zoomReported.y-before.y)<1&&Math.abs(zoomReported.x-before.x)<1,'Reported viewport scale/offset changes cannot shift the main account');
  assert.deepEqual(await tvProfile.evaluate(e=>({top:e.style.getPropertyValue('--v16-account-top'),right:e.style.getPropertyValue('--v16-account-right')})),originalAnchor,'Fixed pixel anchor is unchanged');
  await page.evaluate(()=>{for(const k of ['scale','offsetTop','offsetLeft','width'])delete visualViewport[k];visualViewport.dispatchEvent(new Event('resize'))});
  // Re-rendering the hero can create its legacy control again. Preserve the original node.
  await tvProfile.evaluate(e=>{e.dataset.v1466dIdentity='original';const clone=e.cloneNode(true);delete clone.dataset.v16Pinned;document.querySelector('.v17-tv-hero').append(clone)});
  await page.waitForFunction(()=>document.querySelectorAll('.v17-tv-profile').length===1);
  assert.equal(await tvProfile.getAttribute('data-v1466d-identity'),'original','Pinned TV account survives hero redraw');
  // Wait for route transitions to settle before touching the actual surface.
  await page.waitForFunction(()=>{const e=document.querySelector('#screen'),hit=document.elementFromPoint(innerWidth/2,540);return e&&e.contains(hit)&&e.scrollHeight>e.clientHeight+100&&getComputedStyle(e).visibility==='visible'});
  await page.waitForTimeout(700);
  await page.evaluate(()=>{window.__v1466dFrames=[];window.__v1466dTracking=true;const frame=()=>{if(!window.__v1466dTracking)return;const b=document.querySelector('body > .v17-tv-profile[data-v16-pinned]'),r=b?.getBoundingClientRect(),v=visualViewport;window.__v1466dFrames.push(r?{x:r.x,y:r.y,scroll:document.querySelector('#screen').scrollTop,visible:r.width>0&&r.height>0&&getComputedStyle(b).visibility==='visible',hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}:null);requestAnimationFrame(frame)};requestAnimationFrame(frame)});
  await swipeUp();
  if(await page.locator('#screen').evaluate(e=>e.scrollTop)<100){await page.waitForTimeout(250);await swipeUp()}
  try{await page.waitForFunction(()=>document.querySelector('#screen')?.scrollTop>=100,undefined,{timeout:10000})}catch(error){console.error('[Mobile TV] touch diagnostic',await page.evaluate(()=>{const e=document.querySelector('#screen'),hit=document.elementFromPoint(innerWidth/2,540);return {scrollTop:e.scrollTop,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,hit:hit?.outerHTML.slice(0,200),chain:Array.from((function*(n){while(n){yield n;n=n.parentElement}})(hit),n=>({tag:n.tagName,id:n.id,cls:String(n.className).slice(0,100),touch:getComputedStyle(n).touchAction,overflow:getComputedStyle(n).overflowY}))}}));throw error}
  await verifyEdges('after swipe');
  await verifyOriginalHeader('after swipe');
  await tvProfile.waitFor({state:'visible'});
  assert.equal(await tvProfile.getAttribute('data-v16-viewport-suspended'),null,'Account is never suspended by scroll');
  // A feed redraw while scrolled must preserve the same functional, pinned icon.
  await page.evaluate(()=>{const b=document.querySelector('body > .v17-tv-profile[data-v16-pinned]'),clone=b.cloneNode(true);delete clone.dataset.v16Pinned;document.querySelector('.v17-tv-hero').append(clone);visualViewport.dispatchEvent(new Event('resize'))});
  await page.waitForFunction(()=>document.querySelectorAll('.v17-tv-profile').length===1);
  await tvProfile.waitFor({state:'visible'});
  await swipeUp(-1);await swipeUp();await page.waitForTimeout(350);
  const trace=await page.evaluate(()=>{window.__v1466dTracking=false;return window.__v1466dFrames});
  const unstable=trace.filter(f=>!f||!f.visible||!f.hit||Math.abs(f.x-before.x)>=1.5||Math.abs(f.y-before.y)>=1.5);
  assert.ok(trace.length>5&&trace.some(f=>f&&f.scroll>100)&&!unstable.length,'TV account is continuously visible, fixed and tappable in every touch-scroll frame at '+width+'px: '+JSON.stringify(unstable.slice(0,8)));
  assert.equal(await tvProfile.getAttribute('data-v1466d-identity'),'original','Same functional account stays visible throughout scrolling');
  for(const target of [0,250,700,0,450]){
   await page.evaluate(n=>document.querySelector('#screen').scrollTo({top:n,behavior:'instant'}),target);
   await page.waitForTimeout(50);
   const rect=await tvProfile.boundingBox();
   assert.ok(rect&&Math.abs(rect.x-before.x)<1&&Math.abs(rect.y-before.y)<1,'Main account retains its entry anchor at scroll '+target);
  }
  assert.deepEqual(await tvProfile.evaluate(e=>({top:e.style.getPropertyValue('--v16-account-top'),right:e.style.getPropertyValue('--v16-account-right')})),originalAnchor,'Touch and programmatic scrolling never rewrite the anchor');
  const previousTransform=await page.evaluate(()=>{const e=document.body,prior=[e.style.getPropertyValue('transform'),e.style.getPropertyPriority('transform')];e.style.setProperty('transform','translateY(-40px)','important');return prior});
  const rootMoved=await tvProfile.boundingBox();
  await page.evaluate(([value,priority])=>{if(value)document.body.style.setProperty('transform',value,priority);else document.body.style.removeProperty('transform')},previousTransform);
  assert.ok(rootMoved&&Math.abs(rootMoved.y-before.y)<1,'Body transform cannot carry TV account off the viewport');
  const brandAfter=await fixedBrand.boundingBox();
  assert.ok(brandBefore&&brandAfter&&Math.abs(brandBefore.x-brandAfter.x)<1&&Math.abs(brandBefore.y-brandAfter.y)<1,'The left logo/name also stays fixed at the original coordinate');
  const after=await tvProfile.boundingBox();
  assert.ok(after&&Math.abs(before.x-after.x)<1&&Math.abs(before.y-after.y)<1,'TV profile stays at the same viewport anchor during scrolling at '+width+'px');
  await page.setViewportSize({width,height:780});
  await page.waitForTimeout(200);
  await verifyEdges('after resize');
  await verifyOriginalHeader('after resize');
  // Move each CTA just below the original fixed crop and verify it can be tapped.
  for(const selector of ['.v17-tv-cta.secondary','.v439-connect-trigger']){
   const target=page.locator(selector).first();await target.waitFor({state:'visible',timeout:10000});
   const hit=await target.evaluate(async e=>{const s=document.querySelector('#screen');const boundary=document.querySelector('body > .v16-tv-original-header').getBoundingClientRect().bottom;s.scrollTo({top:s.scrollTop+e.getBoundingClientRect().top-boundary-12,behavior:'instant'});await new Promise(requestAnimationFrame);const r=e.getBoundingClientRect();return {hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),target:r.toJSON()}});
   assert.ok(hit.hit,'TV header cannot cover '+selector+' at '+width+'px: '+JSON.stringify(hit));
   await tvProfile.waitFor({state:'visible'});
  }
  await page.evaluate(()=>{const s=document.querySelector('#screen');s.scrollTo({top:Math.min(350,s.scrollHeight-s.clientHeight),behavior:'instant'})});
  await page.waitForFunction(()=>document.querySelector('#screen').scrollTop>100);
  await verifyOriginalHeader('deep scrolled content');
  await fixedBrand.tap();
  await page.waitForFunction(()=>document.querySelector('#screen').scrollTop<=2);
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.v16-tv-header-art')).opacity)>.96);
  await verifyOriginalHeader('returned to the initial artwork');
  await page.evaluate(()=>document.querySelector('#screen').scrollTo({top:32,behavior:'instant'}));
  await page.waitForFunction(()=>Math.abs(Number(getComputedStyle(document.querySelector('.v16-tv-header-art')).opacity)-.5)<.025);
  await verifyOriginalHeader('partial scroll blends without changing the layout');
  await page.evaluate(()=>document.querySelector('#screen').scrollTo({top:350,behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('#screen').scrollTop>100);
  await tvProfile.waitFor({state:'visible'});
  const resized=await tvProfile.boundingBox();
  assert.ok(resized&&Math.abs(before.x-resized.x)<1&&Math.abs(before.y-resized.y)<1,'TV profile stays fixed after mobile browser viewport resize');
  assert.ok(await tvProfile.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),'TV profile remains tappable while content is actually scrolled');
  await page.screenshot({path:resolve(out,(native?'native':'web')+'-tv-touch-'+width+'.png')});
  await tvProfile.tap();
  await page.waitForFunction(()=>!document.querySelector('body > .v17-tv-profile[data-v16-pinned]')&&/profile|accountLogin/.test(location.hash));
  assert.equal(await page.locator('body > .v17-tv-profile').count(),0,'TV account is removed on navigation to login/profile');
  assert.equal(await page.locator('body > .v16-tv-fixed-header,body > .v16-tv-original-header').count(),0,'TV header is removed on navigation to login/profile');
 }
 console.log('[Mobile TV] original brand and account fixed at 360/390/412px; original hero artwork blends into the existing feed blue without a separate strip, border or extra height; initial/mid/deep/return scroll appearance, brand and profile actions, resize, redraw and splash verified');
 await page.setViewportSize({width:412,height:915});
 // All initial delegated URLs must mount their actual module without Home.
 for(const route of delegated){
  await page.goto('https://royal.test/App-liga-/?mode=mobile#/'+route,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.LJR_MAIN_ROUTE?.go);
  await page.waitForTimeout(1300);
  const result=await page.evaluate(()=>({audit:window.__cleanBoot,text:document.getElementById('screen')?.textContent.trim(),placeholder:!!document.querySelector('#screen>:only-child:is([data-ljr-reference-mount],[data-v569-auth-mount])')}));
  assert.equal(result.placeholder,false,route+' must mount actual content');assert.ok(result.text?.length>15,route+' has real controls/content');
  assert.deepEqual(result.audit.homeWrites,[],route+' cold boot cannot construct Home');assert.deepEqual(result.audit.wrongFrames,[],route+' has no visible legacy frame');
 }
 for(const route of [...Object.keys(themes),...delegated]){
  await page.evaluate(r=>window.LJR_MAIN_ROUTE.go(r),route);await page.waitForTimeout(1100);
  const audit=await page.evaluate(()=>window.__cleanBoot);
  assert.deepEqual(audit.homeWrites,[],'No delegated page constructs Home during navigation');
  assert.deepEqual(audit.wrongFrames,[],'Every visible captured frame has the approved design');
 }
 const audit=await page.evaluate(()=>window.__cleanBoot);assert.ok(audit.frames>10,'Sampler observes actual painted mobile controls');
 if(native){
  // Request the actual removed URLs through the native manifest boundary,
  // including query strings. Production fetch/image code is not stubbed.
  const report=JSON.parse(readFileSync(resolve(root,'android-asset-report.json'),'utf8'));
  for(const name of Object.keys(aliases)){
   const result=await page.evaluate(async name=>{
    const response=await fetch('/App-liga-/'+name+'?native-asset-audit=1');
    const bytes=await response.arrayBuffer();const hash=await crypto.subtle.digest('SHA-256',bytes);
    return {status:response.status,sha256:Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')};
   },name);
   assert.equal(result.status,200,name+' original URL remains reachable');assert.equal(result.sha256,report.inventory[name].sha256,name+' original bytes preserved');
  }
 }
 // Optional external data is aborted; local script/design assets may not be missing.
 const critical=missing.filter(name=>/\.(?:js|css|png|jpe?g|webp|svg|woff2)(?:$|\?)/i.test(name));
 assert.deepEqual([...new Set(critical)],[],'No missing packaged script, design, logo or font');
 await page.screenshot({path:resolve(out,native?'native-packaged.png':'compiled-mobile.png')});
 writeFileSync(resolve(out,native?'native-report.json':'web-report.json'),JSON.stringify({native,frames:audit.frames,delegatedRoutes:delegated,capturedRoutes:Object.keys(themes),homeWrites:audit.homeWrites,wrongFrames:audit.wrongFrames,aliasesVerified:Object.keys(aliases).length,missing},null,2));
 console.log(JSON.stringify({native,visibleFrames:audit.frames,initialRoutes:delegated.length,capturedRoutes:Object.keys(themes).length,aliasURLsVerified:Object.keys(aliases).length,legacyFrames:audit.wrongFrames.length}));
 // The public route guard redirects visitors. Verify the protected form
 // separately with a local owner fixture, with external traffic blocked.
 await page.evaluate(()=>window.LJR_MAIN_ROUTE.go('suspensionTool'));
 await page.waitForFunction(()=>window.LJR_MAIN_ROUTE.state.route==='leagueTools',null,{timeout:5000});
 await page.waitForTimeout(1100);
 assert.equal(await page.locator('#screen [data-v64-susp-reason]').count(),0);
 await page.evaluate(()=>{
  const media=window.LJR_MEDIA;
  if(!media||media.admin)throw Error('Expected signed-out test page');
  Object.defineProperty(media,'admin',{configurable:true,value:{id:'layout-fixture',owner:true}});
  window.LJR_MAIN_ROUTE.go('suspensionTool');
 });
 await page.locator('#screen[data-captured-design] [data-v64-susp-priority]').waitFor({state:'visible',timeout:6000});
 for(const width of [320,360,390,412,430]){
  await page.setViewportSize({width,height:915});
  await page.evaluate(()=>document.fonts.ready);
  // Resize can replace the form and start a slide after the first frame.
  // A mounted panel can be parked one screen to the right before activation.
  await page.waitForFunction(async expected=>{
   const selector='#screen[data-captured-design] [data-v64-susp-priority]';
   const field=document.querySelector(selector);
   if(!field||window.innerWidth!==expected)return false;
   const start=performance.now();
   const first=field.getBoundingClientRect();
   if(first.left>=expected||first.right<=0)return false;
   do{
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(document.querySelector(selector)!==field||window.innerWidth!==expected)return false;
    const rect=field.getBoundingClientRect();
    if(['x','y','width','height'].some(k=>Math.abs(rect[k]-first[k])>0.5))return false;
    for(let el=field;el;el=el.parentElement){
     if(el.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)))return false;
    }
   }while(performance.now()-start<180);
   return true;
  },width,{timeout:6000}).catch(async error=>{
   console.error('Suspension layout',width,await page.evaluate(()=>{
    const path=[];
    for(let el=document.querySelector('#screen [data-v64-susp-priority]');el;el=el.parentElement){
     const s=getComputedStyle(el);
     path.push([el.tagName,el.id,el.className,el.getBoundingClientRect().left,s.transform,s.translate,s.position,s.left,el.scrollLeft]);
    }
    return [innerWidth,window.LJR_MAIN_ROUTE.state.route,path];
   }));
   throw error;
  });
  const boxes=await page.evaluate(()=>['match','venue','reason','priority'].map(key=>{
   const field=document.querySelector('#screen [data-v64-susp-'+key+']');
   const label=field.closest('label').querySelector('b');
   const r=field.getBoundingClientRect(),t=label.getBoundingClientRect();
   return {key,label:t.top,labelBottom:t.bottom,top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};
  }));
  for(const [i,r] of boxes.entries()){
   const info=width+'px '+JSON.stringify(boxes);
   assert.ok(r.height>=44&&r.right-r.left>0&&r.left>=-1&&r.right<=width+1,'Select fits viewport '+info);
   assert.ok(r.labelBottom>r.label&&r.top>=r.labelBottom-1,'Label above control '+info);
   if(i)assert.ok(r.label>=boxes[i-1].bottom+4,'Separate consecutive fields '+info);
  }
  console.log('PASS suspension form '+width+'px, gap before Prioridad '+Math.round(boxes[3].label-boxes[2].bottom)+'px');
 }
}finally{await browser.close();}
