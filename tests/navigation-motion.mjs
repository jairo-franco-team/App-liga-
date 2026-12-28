// Run after npm run build. Install Playwright or set PLAYWRIGHT_MODULE.
// Optional CHROMIUM_EXECUTABLE_PATH selects a preinstalled Chromium.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
let page,previous;
try {
 page=await b.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
 // Install before boot so asynchronously replaced screen nodes are also observed.
 await page.addInitScript(()=>{
  const original=Element.prototype.animate;
  window.__entryFrames=[];window.__entryMotion=[];
  Element.prototype.animate=function(frames,options){
   const animation=original.apply(this,arguments),screen=this;
   if(screen.id==='screen'&&document.getElementById('screen')===screen){
    window.__entryFrames.push(frames);
    const record={url:location.hash,from:frames?.[0]?.translate,samples:[],finished:false};
    window.__entryMotion.push(record);
    animation.finished.then(()=>{record.finished=true}).catch(()=>{record.cancelled=true});
    animation.ready.then(()=>{
     const sample=()=>{
      if(!screen.isConnected||document.getElementById('screen')!==screen)return;
      const style=getComputedStyle(screen);
      record.samples.push({x:parseFloat(style.translate)||0,visible:style.visibility==='visible'&&Number(style.opacity)>0});
      if(!record.finished&&!record.cancelled)requestAnimationFrame(sample);
     };
     sample();
    }).catch(()=>{});
   }
   return animation;
  };
 });
 const errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.stack));
 page.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()])});
 await page.route('**/*',async route=>{
   if(new URL(route.request().url()).origin!=='http://app.test')return route.abort();
   let urlPath=new URL(route.request().url()).pathname.replace(/^\/App-liga-\//,'/');
   if(urlPath==='/')urlPath='/index.html';
   const file=path.join(root,'dist',urlPath);
   try{
     const body=fs.readFileSync(file),ext=path.extname(file).slice(1);
     await route.fulfill({body,contentType:({html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg'})[ext]||'application/octet-stream'});
   }catch{await route.fulfill({status:404,body:'Not found'})}
 });


 await page.goto('http://app.test/?mode=apk#/competition',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.getElementById('screen')?.scrollHeight>0&&!document.documentElement.classList.contains('ljr-preboot')&&!document.documentElement.classList.contains('ljr-route-staging'));
 await page.waitForFunction(()=>{const s=document.getElementById('screen'),d=document.scrollingElement;return document.body.dataset.appRoute==='competition'&&(s.scrollHeight-s.clientHeight>=650||d.scrollHeight-d.clientHeight>=650)});
 // The fixture list can jump to the current match during initial rendering.
 // Establish the exact test position after that layout, never during the back check.
 await page.waitForFunction(()=>window.LJR_NAVIGATION && !window.LJR_NAVIGATION.isRestoring());
 await page.waitForFunction(async()=>{
  const screen=document.getElementById('screen');
  if(!screen || window.LJR_NAVIGATION.isRestoring())return false;
  const target=screen.scrollHeight-screen.clientHeight>=650 ? screen : window;
  target.scrollTo({top:650,behavior:'instant'});
  const atTarget=()=>screen.isConnected && Math.abs((target===window?scrollY:screen.scrollTop)-650)<5;
  for(let i=0;i<3;i++){
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(!atTarget())return false;
  }
  return true;
 },null,{polling:150,timeout:10000});
 previous=await page.evaluate(()=>{const position={windowY:scrollY,screenY:document.getElementById('screen').scrollTop};window.__entryFrames=[];window.__entryMotion=[];location.hash='#/leagueData';return position});
 assert.ok(previous.windowY>0||previous.screenY>0,'competition has a real prior scroll position');
 await page.waitForFunction(()=>window.__entryMotion.some(r=>r.url==='#/leagueData'&&r.from==='100% 0'&&r.samples.some(s=>s.visible&&s.x>1)),{},{timeout:5000});
 assert.ok(await page.evaluate(()=>window.__entryMotion.some(r=>r.url==='#/leagueData'&&r.from==='100% 0'&&r.samples.some(s=>s.visible&&s.x>1))),'visible page actually slides in from the right');
 await page.waitForFunction(()=>window.__entryMotion.some(r=>r.url==='#/leagueData'&&r.finished));
 await page.locator('[data-v33-back]').click();
 await page.waitForFunction(()=>location.hash==='#/competition');
 await page.waitForFunction(()=>window.__entryMotion.some(r=>r.url==='#/competition'&&r.from==='-100% 0'&&r.samples.some(s=>s.visible&&s.x < -1)),{},{timeout:5000});
 await page.waitForFunction(()=>window.__entryMotion.some(r=>r.url==='#/competition'&&r.finished));
 // Wait for the restorer's actual completion (it can take up to 8s), then
 // assert the original position rather than accepting a transient match.
 await page.waitForFunction(()=>window.LJR_NAVIGATION&& !window.LJR_NAVIGATION.isRestoring(),{},{timeout:10000});
 assert.equal(await page.evaluate(()=>location.hash),'#/competition');
 const restored=await page.evaluate(()=>({windowY:scrollY,screenY:document.getElementById('screen').scrollTop}));
 const matches=position=>(previous.windowY>0&&Math.abs(position.windowY-previous.windowY)<5)||(previous.screenY>0&&Math.abs(position.screenY-previous.screenY)<5);
 assert.ok(matches(restored),'previous window or screen scroll restored after settling: '+JSON.stringify({previous,restored}));
 await page.waitForTimeout(500);
 const stable=await page.evaluate(()=>({windowY:scrollY,screenY:document.getElementById('screen').scrollTop}));
 assert.ok(matches(stable),'restored scroll remains stable: '+JSON.stringify({previous,restored,stable}));
 await page.evaluate(()=>location.hash='#/history');await page.waitForTimeout(450);await page.evaluate(()=>location.hash='#/more');await page.waitForTimeout(750);
 assert.equal(await page.evaluate(()=>location.hash),'#/more');assert.deepEqual(errors,[]);
 assert.equal(await page.evaluate(()=>{const api=window.LJR_OFFICIAL_API;return api.getData().categories===api.getData().categories}),true,'official reads reuse unchanged data');
 console.log('PASS: visible forward/reverse page slides, leagueData back alias and exact previous scroll; rapid navigation stable');
}catch(error){
 console.error('Expected previous scroll:',JSON.stringify(previous));
 console.error('Navigation motion diagnostic:',JSON.stringify(await page?.evaluate(()=>({
  route:location.hash,direction:window.LJR_NAVIGATION?.direction?.(),
  staging:document.documentElement.classList.contains('ljr-route-staging'),
  reduced:document.body.dataset.v1300Reduced,
  records:window.__entryMotion?.map(r=>({...r,samples:r.samples.slice(0,8)})),
  screen:document.getElementById('screen')?{visibility:getComputedStyle(document.getElementById('screen')).visibility,translate:getComputedStyle(document.getElementById('screen')).translate,scrollTop:document.getElementById('screen').scrollTop}:null
 }))));
 throw error;
}finally{await b.close()}
