import { chromium } from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4184/App-liga-/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4184','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
// Original silent synthetic test media. No test content is published publicly.
const pngBytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAIAAADBrGu+AAAACXBIWXMAAAABAAAAAQBPJcTWAAAAT0lEQVR4nO3PAQkAAAyEwO8feiyGCMIF0G0nxxc0IMcXNCDHFzQgxxc0IMcXNCDHFzQgxxc0IMcXNCDHFzQgxxc0IMcXNCDHFzQgxxc0oPZmH+yInKA+1QAAAABJRU5ErkJggg==','base64');
const gifBytes=Buffer.from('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','base64');
const videoBytes=Buffer.from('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','base64');
const ad={id:'test-publicidad',title:'Patrocinador de prueba privada',body:'Este anuncio solo existe en el navegador de pruebas.',image:'',url:'https://example.com/',placement:'all',enabled:true,priority:2,from:'',to:''};
const mediaCatalog=[{...ad,locality:'Localidad de prueba privada',whatsapp:'524611234567',mediaType:'image',mediaUrl:'https://media.invalid/own.png'}, {...ad,id:'gif',title:'GIF de prueba',mediaType:'gif',mediaUrl:'https://media.invalid/own.gif',priority:1}, {...ad,id:'video',title:'Video de prueba',mediaType:'video',mediaUrl:'https://media.invalid/own.webm',priority:0}];
const fulfillMedia=async route=>{
 const ext=new URL(route.request().url()).pathname.split('.').pop();
 const [contentType,body]=ext==='gif'?['image/gif',gifBytes]:ext==='webm'?['video/webm',videoBytes]:['image/png',pngBytes];
 const headers={'access-control-allow-origin':'*','accept-ranges':'bytes'};
 if(route.request().method()==='HEAD'){await route.fulfill({status:200,contentType,headers,body:''});return}
 const range=route.request().headers().range;
 if(range){const parts=/bytes=(\d+)-(\d*)/.exec(range);if(parts){const from=Number(parts[1]),to=Math.min(parts[2]?Number(parts[2]):body.length-1,body.length-1);if(from<=to){await route.fulfill({status:206,contentType,headers:{...headers,'content-range':'bytes '+from+'-'+to+'/'+body.length},body:body.subarray(from,to+1)});return}}}
 await route.fulfill({status:200,contentType,headers,body});
};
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
  await page.route('https://jairo-franco-team.github.io/App-liga-/ads-media/**',fulfillMedia);
  await page.goto(base+'anuncios.html',{waitUntil:'domcontentloaded'});
  await page.locator('#list .ad-row').waitFor({timeout:15000});
  assert.equal(await page.locator('#list .ad-row').count(),1);
  await page.locator('[name=title]').fill('Nuevo negocio de prueba');
  await page.locator('[name=body]').fill('Promoción local');
  await page.locator('[name=locality]').fill('Localidad de prueba privada');
  await page.locator('[name=whatsapp]').fill('+52 (461) 123-4567');
  await page.locator('[name=placement]').selectOption('competition');
  await page.locator('#save').click();
  let payload=JSON.parse(await page.locator('#output').inputValue());
  assert.equal(payload.items.length,2);
  assert.equal(payload.items[1].placement,'competition');
  assert.equal(payload.items[1].locality,'Localidad de prueba privada');
  assert.equal(payload.items[1].whatsapp,'524611234567');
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
  // Own file workflow: selection, local preview, refusal before remote verification,
  // simulated published file check, and saving only to local catalog.
  await page.locator('[name=title]').fill('Archivo propio de prueba');
  const isGif=width===360;
  await page.locator('[data-ad-file]').setInputFiles({name:isGif?'promo.gif':'promo.webm',mimeType:isGif?'image/gif':'video/webm',buffer:isGif?gifBytes:videoBytes});
  assert.equal(await page.locator('[name=mediaType]').inputValue(),isGif?'gif':'video');
  const localMedia=page.locator('#preview '+(isGif?'img':'video'));
  await localMedia.waitFor({state:'visible'});assert.match(await localMedia.getAttribute('src'),/^blob:/);
  await page.locator('#save').click();
  assert.equal(JSON.parse(await page.locator('#output').inputValue()).items.length,1,'Unpublished media must not be included');
  await page.locator('[data-ad-file-verify]').click();
  await page.waitForFunction(()=>document.querySelector('[data-ad-file-status]').textContent.includes('Archivo publicado y listo'),{},{timeout:10000});
  await page.locator('#save').click();
  let full=JSON.parse(await page.locator('#output').inputValue());
  assert.equal(full.items.length,2);assert.equal(full.items[1].mediaType,isGif?'gif':'video');
  assert.match(full.items[1].mediaUrl,/App-liga-\/ads-media\/ad-/);
  page.once('dialog',d=>d.accept());
  await page.locator('#list .ad-row').last().getByRole('button',{name:'Retirar'}).click();
  assert.equal(JSON.parse(await page.locator('#output').inputValue()).items.length,1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Editor horizontal overflow at '+width);
  await page.screenshot({path:'pc-audit/ads-editor-'+width+'.png',fullPage:true});
  console.log('PASS editor local, '+width+'px (create, edit, pause, remove, export, no real writes)');
  await page.close();
 }
 // Render actual compiled app. Only the test browser sees the test advertisement.
 for(const [width,mode] of [[360,'mobile'],[412,'mobile'],[412,'desktop'],[691,'desktop'],[980,'desktop'],[1440,'desktop']]){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  await page.route('https://media.invalid/**',fulfillMedia);
  await page.route('https://www.juventinorosasliga.com/**',r=>r.abort());
  let activeCatalog=[];
  await page.route('**/data/advertisements.json*',r=>r.fulfill({json:{version:1,items:activeCatalog}}));
  await page.goto(base+'?mode='+mode+'#/home',{waitUntil:'domcontentloaded'});
  const reserved=page.locator('#ljr-public-advertisements .ljr-ad-empty');
  const secondary=page.locator('#ljr-public-advertisements-secondary .ljr-ad-empty');
  await reserved.waitFor({state:'visible',timeout:40000});
  await secondary.waitFor({state:'visible',timeout:40000});
  assert.equal(await page.locator('[data-ljr-advertisements]').count(),2);
  await reserved.scrollIntoViewIfNeeded();
  assert.equal(await reserved.getByRole('heading',{name:'Tu negocio aquí'}).count(),1);
  assert.equal(await page.locator('#ljr-public-advertisements').count(),1);
  assert.equal(await reserved.locator('a,button,video,img').count(),0,'No fake campaign or inactive control');
  const slot=await reserved.evaluate(n=>{const r=n.getBoundingClientRect(),parent=n.parentElement;return {left:r.left,right:r.right,width:innerWidth,height:r.height,position:getComputedStyle(parent).position,header:!!n.closest('header,nav'),load:document.documentElement.classList.contains('ljr-preboot'),placement:parent.dataset.adPlacement,anchor:parent.nextElementSibling?.id||'',bottom:r.bottom,frameTop:document.getElementById('ljpc-exact-html-home')?.getBoundingClientRect().top??null,heroBottom:document.querySelector('#screen > .hero')?.getBoundingClientRect().bottom??null,top:r.top}});
  assert.ok(slot.left>=-2&&slot.right<=slot.width+2&&slot.height>60,'Reserved space overflow '+width+': '+JSON.stringify(slot));
  assert.ok(!slot.header&&!slot.load&&!['fixed','sticky'].includes(slot.position));
  if(mode==='desktop'){
   await page.locator('#ljr-pc-public-extras > #ljr-public-advertisements').waitFor({state:'visible'});
   const footerGeometry=await page.evaluate(()=>{const zone=document.getElementById('ljr-pc-public-extras'),footer=document.getElementById('ljpc-unified-pc-footer'),app=document.getElementById('app'),champ=document.getElementById('ljr-current-champions');const z=zone.getBoundingClientRect();return {zoneTop:z.top,zoneBottom:z.bottom,footerTop:footer?.getBoundingClientRect().top,appBottom:app.getBoundingClientRect().bottom,champBottom:champ?.getBoundingClientRect().bottom,zoneParent:zone.parentElement===document.body}});
   assert.ok(footerGeometry.zoneParent&&footerGeometry.zoneTop>=footerGeometry.appBottom-2&&footerGeometry.footerTop>=footerGeometry.zoneBottom-2,'Dedicated PC ads must not overlap the app or footer '+JSON.stringify(footerGeometry));
  }
  if(slot.placement.startsWith('home-after-')&&slot.heroBottom!==null)assert.ok(slot.top>=slot.heroBottom-2,'Mobile ad appears after hero');
  const champions=page.locator('#ljr-current-champions');
  await champions.getByRole('heading',{name:'LINCES',exact:true}).waitFor({state:'visible',timeout:20000});
  const championPoster=champions.locator('.ljr-champion-poster');
  await championPoster.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('img.ljr-champion-poster')?.naturalWidth>0,{},{timeout:15000});
  const fullPoster=await championPoster.evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth,local:new URL(e.src).origin===location.origin,fit:getComputedStyle(e).objectFit,naturalW:e.naturalWidth,naturalH:e.naturalHeight,linked:!!e.closest('a')}));
  assert.ok(fullPoster.w>0&&fullPoster.scroll<=fullPoster.w+2&&fullPoster.local&&fullPoster.fit==='contain'&&fullPoster.naturalW===600&&fullPoster.naturalH===469&&!fullPoster.linked,'Original champion poster is local and fits '+JSON.stringify(fullPoster));
  assert.equal(await champions.locator('a[href]').count(),0,'Champion has no outgoing publication links');
  assert.equal(await champions.locator('.ljr-champion-logo').count(),1);
  await champions.getByLabel('Categoría del campeón').selectOption('4');
  await champions.getByRole('heading',{name:'TAVERA FC',exact:true}).waitFor({state:'visible'});
  for(const id of ['5','2','1']){
   await champions.getByLabel('Categoría del campeón').selectOption(id);
   await champions.getByRole('heading',{name:'Campeón pendiente de publicación'}).waitFor({state:'visible'});
   assert.equal(await champions.locator('.ljr-champion-poster').count(),0);
  }
  await champions.getByLabel('Categoría del campeón').selectOption('3');
  const summary=page.locator('#ljr-league-summary');
  await summary.locator('.ljr-summary-stat').first().waitFor({state:'visible',timeout:20000});
  await summary.locator('select[aria-label="Categoría del resumen oficial"]').selectOption('3');
  assert.deepEqual(await summary.locator('.ljr-summary-stat strong').allTextContents(),['11','58','0','292']);
  // Keep the summary palette aligned with the blue app, in mobile and desktop.
  const summaryPalette=await summary.evaluate(node=>{
   const css=(selector,prop)=>getComputedStyle(node.querySelector(selector))[prop];
   return {panel:getComputedStyle(node).backgroundColor,
    stat:css('.ljr-summary-stat','backgroundColor'),label:css('.ljr-summary-stat span','color'),
    number:css('.ljr-summary-stat strong','color'),selector:css('select','backgroundColor'),
    active:css('.ljr-summary-tabs button[aria-pressed="true"]','backgroundColor'),
    inactive:css('.ljr-summary-tabs button[aria-pressed="false"]','backgroundColor'),
    buttonText:css('.ljr-summary-tabs button','color')};
  });
  assert.deepEqual(summaryPalette,{panel:'rgb(13, 18, 103)',stat:mode==='mobile'?'rgb(23, 37, 131)':'rgb(26, 38, 136)',
    label:'rgb(255, 255, 255)',number:'rgb(255, 255, 255)',selector:mode==='mobile'?'rgb(25, 60, 169)':'rgb(25, 44, 145)',
    active:'rgb(23, 70, 200)',inactive:mode==='mobile'?'rgb(25, 60, 169)':'rgb(25, 44, 145)',buttonText:'rgb(255, 255, 255)'});
  await summary.screenshot({path:'pc-audit/summary-blue-white-'+mode+'-'+width+'.png'});
  console.log('PASS blue and white summary palette '+mode+' '+width+'px');
  await summary.getByRole('button',{name:'Finales / Liguilla',exact:true}).click();
  assert.match(await summary.locator('.ljr-summary-row').filter({hasText:'ERNESTO BALTAZAR SOSA ARREDONDO'}).innerText(),/2 goles/);
  await summary.getByRole('button',{name:'Temporada regular',exact:true}).click();
  assert.match(await summary.locator('.ljr-summary-row').filter({hasText:'ERNESTO BALTAZAR SOSA ARREDONDO'}).innerText(),/4 goles/);
  await summary.locator('select[aria-label="Categoría del resumen oficial"]').selectOption('4');
  assert.deepEqual(await summary.locator('.ljr-summary-stat strong').allTextContents(),['12','69','0','330']);
  await champions.getByRole('heading',{name:'TAVERA FC',exact:true}).waitFor({state:'visible'});
  await summary.getByRole('button',{name:'Resultados',exact:true}).click();
  assert.equal(await summary.getByRole('button',{name:'Resultados',exact:true}).evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(23, 70, 200)');
  assert.ok(await summary.locator('.ljr-summary-row').filter({hasText:'TAVERA FC'}).count()>0,'Results remain visible locally');
  assert.equal(await summary.locator('a[href*="juventinorosasliga.com"]').count(),0,'Results have no green-site redirect');
  await summary.getByRole('button',{name:'Reportes',exact:true}).click();
  await summary.getByRole('button',{name:'Descargar CSV'}).waitFor({state:'visible',timeout:20000});
  await summary.locator('select[aria-label="Jornada del reporte"]').selectOption({label:'Final'});
  assert.ok(await summary.locator('.ljr-summary-report-list .ljr-summary-row').count()>0);
  await summary.getByRole('button',{name:'Por semana',exact:true}).click();
  await summary.getByLabel('Fecha inicio',{exact:true}).fill('2026-12-06');
  await summary.getByLabel('Fecha fin',{exact:true}).fill('2026-12-06');
  assert.match(await summary.locator('.ljr-summary-report-list .ljr-summary-row').filter({hasText:'TAVERA FC'}).innerText(),/2 – 4/);
  await summary.getByLabel('Todas las categorías',{exact:true}).check();
  assert.match(await summary.locator('.ljr-summary-report-list .ljr-summary-row').filter({hasText:'SAN JOSE FC · LINCES'}).innerText(),/3 – 6/);
  await summary.getByRole('button',{name:'Por jornada',exact:true}).click();
  await summary.getByRole('button',{name:'Goleo',exact:true}).click();
  await summary.locator('select[aria-label="Categoría del resumen oficial"]').selectOption('3');
  await champions.getByRole('heading',{name:'LINCES',exact:true}).waitFor({state:'visible'});
  if(mode==='mobile'){
   const mini=page.locator('#screen .v65-home-table');
   await mini.waitFor({state:'visible',timeout:15000});
   const fit=await mini.evaluate(e=>({height:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width,scroll:e.scrollWidth,crests:[...e.querySelectorAll('.v65-table-logo img')].map(x=>[x.getBoundingClientRect().width,x.getBoundingClientRect().height])}));
   assert.ok(fit.height<530&&fit.scroll<=fit.w+4&&fit.crests.length>0&&fit.crests.every(([w,h])=>w<=33&&h<=33),'Compact home standings '+JSON.stringify(fit));
  }
  console.log('PASS official league dashboard, phase goleo, results, reports and compact standings '+mode+' '+width+'px');

  await reserved.screenshot({path:'pc-audit/advertisement-empty-'+mode+'-'+width+'.png'});
  console.log('PASS reserved local advertisement '+width+'px',JSON.stringify(slot));
  // Test the attributed format with synthetic media: no requests to the reference host.
  const example={...mediaCatalog[0],id:'reference-test',title:'Ejemplo de referencia privado',placement:'home',example:true,priority:99};
  activeCatalog=[example];await page.evaluate(()=>window.LJR_ADVERTISEMENTS.refresh());
  await page.locator('#ljr-public-advertisements .ljr-ad-example').waitFor({state:'visible',timeout:15000});
  assert.equal(await page.locator('#ljr-public-advertisements .ljr-ad-example a[href]').count(),0,'Example never redirects to a reference publication');
  activeCatalog=[...mediaCatalog,example,{...mediaCatalog[0],id:'secondary-test',placement:'home-end',title:'Anuncio inferior privado'}];
  await page.evaluate(()=>window.LJR_ADVERTISEMENTS.refresh());
  await page.waitForFunction(()=>document.querySelectorAll('#ljr-public-advertisements .ljr-ad-card').length===3,{},{timeout:15000});
  assert.equal(await reserved.count(),0,'A real ad replaces the reserved placeholder');
  const card=page.locator('#ljr-public-advertisements .ljr-ad-card').first();
  await card.waitFor({state:'visible',timeout:40000});
  await card.scrollIntoViewIfNeeded();
  const geometry=await card.evaluate(node=>{const r=node.getBoundingClientRect(),parent=node.parentElement,style=getComputedStyle(parent);return {left:r.left,right:r.right,width:innerWidth,position:getComputedStyle(node).position,slotDisplay:style.display,slotVisibility:style.visibility,slotHeight:parent.getBoundingClientRect().height}});
  assert.ok(geometry.left>=-2&&geometry.right<=geometry.width+2,'Advertisement overflow '+width+': '+JSON.stringify(geometry));
  assert.ok(!['fixed','sticky'].includes(geometry.position));
  assert.equal(geometry.slotDisplay,'grid');assert.equal(geometry.slotVisibility,'visible');assert.ok(geometry.slotHeight>0);
  assert.equal(await page.locator('[data-ljr-advertisements]').count(),2);
  assert.equal(await page.locator('#ljr-public-advertisements .ljr-ad-example').count(),0);
  await page.locator('#ljr-public-advertisements-secondary .ljr-ad-card').waitFor({state:'visible'});
  assert.equal(await card.getByRole('link',{name:'Más información'}).getAttribute('href'),'https://example.com/');
  assert.equal(await card.getByRole('link',{name:'Contactar por WhatsApp'}).getAttribute('href'),'https://wa.me/524611234567');
  assert.equal(await card.locator('.ljr-ad-locality').textContent(),'Localidad de prueba privada');
  const image=page.locator('#ljr-public-advertisements img[src$="own.png"]'),gif=page.locator('#ljr-public-advertisements img[src$="own.gif"]'),video=page.locator('#ljr-public-advertisements video');
  for(const node of [image,gif,video]){await node.waitFor({state:'visible'});await node.scrollIntoViewIfNeeded();const r=await node.boundingBox();assert.ok(r&&r.width>0&&r.x>=-2&&r.x+r.width<=width+2,'Own media overflow at '+width)}
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#ljr-public-advertisements img')).every(x=>x.complete&&x.naturalWidth>0),{},{timeout:10000});
  const adFit=await image.evaluate(x=>({natural:x.naturalWidth/x.naturalHeight,actual:x.width/x.height,fit:getComputedStyle(x).objectFit}));
  assert.ok(Math.abs(adFit.natural-adFit.actual)<.05&&adFit.fit==='contain','Advertisement image is uncropped '+JSON.stringify(adFit));
  if(mode==='desktop'){
   const rects=await page.evaluate(()=>{const z=document.querySelector('#ljr-pc-public-extras').getBoundingClientRect(),f=document.querySelector('#ljpc-unified-pc-footer').getBoundingClientRect();return {bottom:z.bottom,footer:f.top}});
   assert.ok(rects.bottom<=rects.footer+2,'Published media must not overlap footer '+JSON.stringify(rects));
  }
  const playback=await video.evaluate(x=>({controls:x.controls,playsInline:x.playsInline,muted:x.muted,autoplay:x.autoplay}));
  assert.deepEqual(playback,{controls:true,playsInline:true,muted:true,autoplay:false});
  if(width===360||width===1440){
   await video.evaluate(async x=>{await x.play();return true});
   await page.waitForFunction(()=>document.querySelector('#ljr-public-advertisements video').currentTime>0,{},{timeout:10000});
   await video.evaluate(x=>x.pause());
  }
  await page.locator('#ljr-public-advertisements').screenshot({path:'pc-audit/advertisement-'+mode+'-'+width+'.png'});

  await page.goto(base+'?mode='+mode+'#/'+(mode==='desktop'?'pc-fixtures':'competition'),{waitUntil:'domcontentloaded'});
  await page.locator('#ljr-public-advertisements .ljr-ad-card').first().waitFor({state:'visible',timeout:40000});
  if(mode==='mobile'){
   const categoryGrid=page.locator('#screen .v12-category-grid');
   await categoryGrid.waitFor({state:'visible',timeout:20000});
   const fit=await categoryGrid.evaluate(e=>({height:e.getBoundingClientRect().height,logos:[...e.querySelectorAll('.v12-category-logo')].map(x=>[x.getBoundingClientRect().width,x.getBoundingClientRect().height]),width:e.getBoundingClientRect().width,scroll:e.scrollWidth}));
   assert.ok(fit.height<240&&fit.scroll<=fit.width+4&&fit.logos.length>0&&fit.logos.every(([w,h])=>w<=43&&h<=43),'Compact competition categories '+JSON.stringify(fit));
  }
  if(width===360||width===1440){
   await page.goto(base+'?mode='+mode+'#/news',{waitUntil:'domcontentloaded'});
   await page.locator('#ljr-public-advertisements .ljr-ad-card').first().waitFor({state:'visible',timeout:40000});
  }
  activeCatalog=[];
  await page.evaluate(()=>window.LJR_ADVERTISEMENTS.refresh());
  await page.locator('#ljr-public-advertisements .ljr-ad-empty').waitFor({state:'visible',timeout:15000});
  assert.equal(await page.locator('#ljr-public-advertisements-secondary').count(),0);
  if(width===360||width===1440){
   for(const target of [mode==='desktop'?'pc-standings':'standings',mode==='desktop'?'pc-scorers':'scorers','video']){
    await page.goto(base+'?mode='+mode+'#/'+target,{waitUntil:'domcontentloaded'});
    const more=page.locator('#ljr-public-advertisements .ljr-ad-empty');await more.waitFor({state:'visible',timeout:40000});await more.scrollIntoViewIfNeeded();const box=await more.boundingBox();assert.ok(box&&box.x>=-2&&box.x+box.width<=width+2,'Additional reserved position overflow '+target+' '+width);
    assert.equal(await page.locator('[data-ljr-advertisements]').count(),1);
   }
  }
  console.log('PASS compiled app '+mode+' '+width+'px (home, matches, image, GIF, video, layout, external link)');
  await page.close();
 }
 // Regression: forced PC in an Android browser that reports desktop screen
 // metrics. The browser width, not its advertised screen or touch capability,
 // must govern both the initial layout and the native Shadow DOM Home.
 for(const [width,mobile,touch,screenWidth] of [[390,true,false,1366],[412,true,true,1366],[691,false,false,1366]]){
  const page=await browser.newPage({viewport:{width,height:844},screen:{width:screenWidth,height:900},isMobile:mobile,hasTouch:touch,serviceWorkers:'block'});
  try{
   await page.goto(base+'?mode=desktop#/home',{waitUntil:'domcontentloaded'});
   await page.locator('#ljpc-exact-html-home[data-pc-native-home="ready"]').waitFor({state:'visible',timeout:40000});
   await page.locator('#ljpc-unified-pc-header .ljpc-u-links').waitFor({state:'visible',timeout:30000});
   if(width<=520)await page.waitForFunction(()=>getComputedStyle(document.querySelector('.ljpc-u-links')).display==='grid',{},{timeout:15000});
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
 // The actual published catalogue (not intercepted) exposes multiple examples on PC.
 const pcExamples=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await pcExamples.route('https://www.juventinorosasliga.com/**',r=>r.abort());
 await pcExamples.goto(base+'?mode=desktop#/home',{waitUntil:'domcontentloaded'});
 const pcMain=pcExamples.locator('#ljr-pc-public-extras > #ljr-public-advertisements .ljr-ad-example');
 await pcMain.first().waitFor({state:'visible',timeout:40000});
 assert.equal(await pcMain.count(),2);
 const pcSecondary=pcExamples.locator('#ljr-pc-public-extras > #ljr-public-advertisements-secondary .ljr-ad-example');
 await pcSecondary.waitFor({state:'visible',timeout:40000});
 for(const node of [...await pcMain.all(),pcSecondary]){
  await node.scrollIntoViewIfNeeded();const img=node.locator('img');await img.scrollIntoViewIfNeeded();
  await img.evaluate(im=>im.decode());
  const info=await img.evaluate(im=>({local:new URL(im.src).origin===location.origin,w:im.naturalWidth,h:im.naturalHeight,fit:getComputedStyle(im).objectFit,link:!!im.closest('a')}));
  assert.ok(info.local&&info.w>0&&info.h>0&&info.fit==='contain'&&!info.link);
  assert.equal(await node.locator('a[href]').count(),0);
 }
 await pcExamples.goto(base+'?mode=desktop#/pc-fixtures',{waitUntil:'domcontentloaded'});
 await pcExamples.locator('#ljr-public-advertisements img[src$="/ejemplo-taller-banner.jpg"]').waitFor({state:'visible',timeout:40000});
 assert.equal(await pcExamples.locator('#ljr-public-advertisements .ljr-ad-example').count(),2);
 console.log('PASS actual PC catalogue: three Home placements and two Partidos examples, local images without links');
 await pcExamples.close();
 const forced=await browser.newPage({viewport:{width:1366,height:850}});
 await forced.goto(base+'?mode=mobile#/more',{waitUntil:'domcontentloaded'});
 await forced.locator('#screen > .v19-more-page').waitFor({state:'visible',timeout:40000});
 assert.ok((await forced.locator('#screen > .v19-more-page').boundingBox()).height>150,'Mobile More menu must remain visible on a wide browser');
 await forced.close();
 console.log('PASS mobile More menu at wide desktop viewport');
}finally{await browser?.close();server.kill('SIGTERM')}

