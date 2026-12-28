const {chromium}=require('playwright');
const fs=require('fs'),http=require('http'),assert=require('assert/strict');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=','base64');
const script=fs.readFileSync('src/v562-registry-public-profiles.js'),css=fs.readFileSync('src/v562-registry-public-profiles.css');
const fixture={captured_at_utc:'2026-12-14T12:00:00Z',player_registry_revision:{verified_at:'2026-12-25T12:00:00Z'},categories:{'3':{name:'Primera Fuerza',rosters:{BOAVISTA:['Jugador Compartido','Jugador Sin Foto','Retrato Fallido']},player_profiles:{BOAVISTA:[{name:'Jugador Compartido',photo:'/prime.png'},{name:'Jugador Sin Foto'},{name:'Retrato Fallido',photo:'/broken.png'}]}},'2':{name:'Veteranos 35+',rosters:{BOAVISTA:['Jugador Compartido']},player_profiles:{BOAVISTA:[{name:'Jugador Compartido',photo:'/veteranos.png'}]}}}};
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><body data-app-route="players"><div id="screen"></div><script>window.LJR_OFFICIAL_DATA='+JSON.stringify(fixture)+';window.calls=[];window.LJR_OFFICIAL_API={getData:()=>window.LJR_OFFICIAL_DATA,setCategory:id=>{window.calls.push(["cat",id]);localStorage.setItem("v62-category",id)},openTeam:name=>window.calls.push(["team",name]),getTeam:()=>({id:localStorage.getItem("v62-category")||"3"})};</script><script src="/registry.js"></script>';
const server=http.createServer((req,res)=>{let path=req.url.split('?')[0];if(path==='/registry.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(script)}else if(path==='/style.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(css)}else if(path==='/broken.png'){res.writeHead(404);res.end()}else if(/\.png$/.test(path)){res.writeHead(200,{'Content-Type':'image/png'});res.end(png)}else{res.writeHead(200,{'Content-Type':'text/html'});res.end(html)}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{
 for(const [label,width,height] of [['PC',1440,900],['móvil',412,915],['APK WebView simulado',360,800]]){
  const page=await browser.newPage({viewport:{width,height}});await page.goto(origin+'/#/players');await page.locator('[data-v562-registry]').waitFor();
  const row=name=>page.locator('.v562-player').filter({hasText:name});
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.v562-player')).some(r=>r.textContent.includes('Retrato Fallido')&&r.querySelector('.v562-avatar')?.textContent==='RF'));
  assert.equal(await row('Retrato Fallido').locator('img').count(),0);
  assert.equal(await row('Jugador Sin Foto').locator('.v562-avatar').textContent(),'JS');
  await page.evaluate(()=>{const next=structuredClone(window.LJR_OFFICIAL_DATA);next.player_registry_revision.verified_at='2026-12-26T12:00:00Z';next.categories['3'].player_profiles.BOAVISTA[1].photo='/new.png';window.LJR_OFFICIAL_DATA=next;window.dispatchEvent(new CustomEvent('ljr:official-data'))});
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('.v562-player')).some(r=>r.textContent.includes('Jugador Sin Foto')&&r.querySelector('img')?.getAttribute('src')==='/new.png'&&r.querySelector('img').naturalWidth>0));
  await page.evaluate(()=>{const stale=structuredClone(window.LJR_OFFICIAL_DATA);delete stale.player_registry_revision;stale.captured_at_utc='2026-12-27T00:00:00Z';delete stale.categories['3'].player_profiles.BOAVISTA[1].photo;window.dispatchEvent(new CustomEvent('ljr:official-data'));window.LJR_OFFICIAL_DATA=stale;window.dispatchEvent(new CustomEvent('ljr:official-data'))});
  assert.equal(await row('Jugador Sin Foto').locator('img').getAttribute('src'),'/new.png');
  await page.locator('[data-v562-cat]').selectOption('all');
  await page.locator('[data-v562-open-cat="2"][data-v562-open-team="BOAVISTA"]').click();
  assert.deepEqual(await page.evaluate(()=>window.calls),[['cat','2'],['team','BOAVISTA']]);
  await page.evaluate(()=>{localStorage.setItem('v62-team-name','BOAVISTA');document.querySelector('#screen').innerHTML='<section data-v42-reference="teamDetail"><div class="v42-player-row"><span class="v42-avatar">JC</span><span class="v42-player-copy"><strong>Jugador Compartido</strong><small></small></span></div></section>';location.hash='#/teamDetail'});
  await page.waitForFunction(()=>document.querySelector('.v42-avatar img')?.getAttribute('src')==='/veteranos.png');
  assert.equal(await page.locator('.v42-avatar img').getAttribute('src'),'/veteranos.png');
  console.log(label+': retrato nuevo, imagen rota, categoría exacta y plantilla correctos');await page.close();
 }
 }finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
