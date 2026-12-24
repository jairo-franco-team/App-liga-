/* V1466v — real alerts renderer, production decorators and CSS cascade.
   Synthetic records verify the shared card layer without sending any user data. */
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'..'),read=name=>readFileSync(resolve(root,name),'utf8');
const out=resolve(root,'artifacts/v1321-suspension');
mkdirSync(out,{recursive:true});
const main=read('src/main.js');
const fn=name=>{
 const start=main.indexOf('function '+name+'(');
 assert.ok(start>=0,name);
 const end=main.indexOf('\nfunction ',start+1);
 assert.ok(end>start,name);
 return main.slice(start,end);
};
const render=new Function(['v60Icon','v60Header','v63FeatureCard','v38AlertsView'].map(fn).join('\n')+'\nreturn v38AlertsView();')();
const legacy='@layer ljr-mobile-repairs,ljr-mobile-shell,ljr-captured-design,ljr-reference-surfaces;\n'+['mobile-shell.css','v60-league-tools.css','v1420-reference-blue-surfaces.css','v1441-captured-design.css','v105-green-app-bottom.css'].map(f=>read('src/'+f)).join('\n');
const repair=read('src/v1466u-mobile-layout-repair.css');
const expected=['notices','venues','favorites','following','notices','matchday'];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
let count=0;
try{
 for(const mode of ['mobile','apk','desktop']){
  for(const width of (mode==='desktop'?[412,1440]:[360,390,412])){
   const pc=mode==='desktop';
   const page=await browser.newPage({viewport:{width,height:915},deviceScaleFactor:1,isMobile:!pc,hasTouch:!pc});
   const fixtures='<section class="v562-panel" data-design-card="panel" data-design-variant="3"><span class="ljr-design-edge" aria-hidden="true"></span><div class="v105-card" data-design-card="row">Registro<span class="ljr-design-edge" aria-hidden="true"></span></div><button aria-selected="true" data-design-card="row">Seleccionado</button></section><section class="v562-panel" data-design-card="panel" data-design-variant="1" data-test-summary><div class="v562-sync-grid">Resumen</div><span class="ljr-design-edge" aria-hidden="true"></span></section><div data-design-paper><span class="ljr-design-edge" aria-hidden="true"></span>Documento</div>';
   await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html '+(pc?'class="ljpc-header-free-desktop"':'')+'><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body '+(pc?'class="lj-desktop"':'')+' data-app-route="v38Alerts"><main id="app"><header class="topbar"></header><main id="screen" data-captured-design="cyan">'+render+fixtures+'</main></main></body></html>'}));
   await page.goto('http://colors.test/?mode='+mode);
   await page.addStyleTag({content:'body{margin:0;color:white;font:14px Arial}#app,#screen{box-sizing:border-box;width:100%;min-width:0}'+legacy});
   const styles=()=>page.evaluate(()=>{
    const card=document.querySelector('.v63-feature-card'),edge=document.querySelector('.v562-panel>.ljr-design-edge');
    const before=getComputedStyle(card,'::before'),cs=getComputedStyle(card);
    return {pseudo:before.content,edge:getComputedStyle(edge).display,bg:cs.backgroundColor,image:cs.backgroundImage,border:cs.borderTopColor,panel:getComputedStyle(edge.parentElement).backgroundImage,summary:getComputedStyle(document.querySelector('[data-test-summary]')).backgroundImage,summarySize:getComputedStyle(document.querySelector('[data-test-summary]')).backgroundSize,summaryEdge:getComputedStyle(document.querySelector('[data-test-summary]>.ljr-design-edge')).display,paper:getComputedStyle(document.querySelector('[data-design-paper] .ljr-design-edge')).display,selected:getComputedStyle(document.querySelector('[aria-selected]')).backgroundColor};
   });
   // Let legacy hover/border transitions settle so the desktop snapshot compares final styles.
   await page.waitForTimeout(400);
   const original=await styles();
   await page.addStyleTag({content:repair});
   await page.waitForTimeout(400);
   const result=await styles();
   if(pc){assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ljr-mobile-card-color-v1466v').trim()),'','PC must not receive mobile layer');assert.deepEqual(result,original,'desktop cascade changed');await page.close();count++;continue;}
   assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ljr-mobile-card-color-v1466v').trim()),'1');
   assert.equal(result.pseudo,'none','old cyan strip remains');
   assert.equal(result.edge,'none','rainbow edge remains');
   assert.equal(result.bg,'rgb(11, 24, 86)','card palette');
   assert.equal(result.image,'none','card background must be solid');
   assert.equal(result.panel,'none','panel background must be solid');
   assert.match(original.summary,/fantasy-card/,'fixture must exercise the original Summary artwork');
   assert.equal(result.summary,original.summary,'original Summary artwork was removed');
   assert.equal(result.summarySize,'cover','Summary artwork ratio');
   assert.equal(result.summaryEdge,'none','Summary has no additional rainbow border');
   assert.equal(result.paper,original.paper,'document changed');
   assert.equal(result.selected,original.selected,'selected state changed');
   const cards=page.locator('.v63-alerts-grid .v63-feature-card');
   assert.equal(await cards.count(),6);
   assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(el=>el.dataset.route)),expected);
   const layout=await cards.evaluateAll(nodes=>nodes.map(el=>{
    const rect=el.getBoundingClientRect(),icon=el.querySelector('.v63-feature-icon').getBoundingClientRect(),copy=el.querySelector('.v63-feature-copy').getBoundingClientRect(),arrow=el.querySelector('.v63-feature-arrow').getBoundingClientRect();
    return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,iconRight:icon.right,copyLeft:copy.left,copyRight:copy.right,arrowLeft:arrow.left,arrowRight:arrow.right,bg:getComputedStyle(el).backgroundColor,strip:getComputedStyle(el,'::before').content};
   }));
   for(let i=0;i<layout.length;i++){
    const r=layout[i];
    assert.ok(r.left>=-1&&r.right<=width+1,'card outside viewport '+JSON.stringify(r));
    assert.ok(!i||r.top>=layout[i-1].bottom+7,'cards overlap');
    assert.ok(r.iconRight<=r.copyLeft+1&&r.copyRight<=r.arrowLeft+1&&r.arrowRight<=r.right+1,'icon/copy/arrow overlap '+JSON.stringify(r));
    assert.equal(r.bg,result.bg);assert.equal(r.strip,'none');
   }
   await page.evaluate(()=>{window.__routes=[];document.querySelector('#screen').addEventListener('click',e=>{const el=e.target.closest('button[data-route]');if(el)window.__routes.push(el.dataset.route);});});
   for(let i=0;i<expected.length;i++)await cards.nth(i).click();
   assert.deepEqual(await page.evaluate(()=>window.__routes),expected,'decorative layers block clicks');
   if(width===412)await page.locator('.v63-alerts-grid').screenshot({path:resolve(out,'v1466v-alerts-'+mode+'.png'),animations:'disabled'});
   await page.close();count++;
  }
 }
 console.log('PASS V1466v: '+count+' card color, geometry, route click and desktop isolation scenarios');
}finally{await browser.close();}
