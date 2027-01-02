import {readFileSync as readExample} from 'node:fs';
const examples=JSON.parse(readExample(new URL('./fixtures/league-ads-examples.json',import.meta.url)));
import {launch} from '../public/publicar-liga.mjs';
// Browser acceptance test: all CMS writes and media are intercepted locally.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4187/App-liga-/';
const origin='https://liga-juventino-media.ruchiz27mb0698.chatgpt.site';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aV0AAAAASUVORK5CYII=','base64');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4187','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});
let browser;
try{
 let ready=false;
 for(let i=0;i<100;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}
 assert.ok(ready,'Preview did not start');
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--no-sandbox']}: {})});
 {
  const page=await browser.newPage({viewport:{width:360,height:800}});
  const published={version:1,items:['primero','segundo'].map(id=>({id,title:'Anuncio '+id,body:'Texto inicial',placement:'home',enabled:true}))};
  let unavailable=false;
  await page.route('**/api/content*',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{items:[]}}));
  await page.route('**/advertisements.json*',r=>unavailable?r.abort():r.fulfill({json:published}));
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.lastCopy=text}}}));
  await page.goto(base+'anuncios.html');
  const row=page.locator('.ad-row').first(),copy=page.locator('#copy'),notice=page.locator('#publish-status');
  const draft=async()=>JSON.parse(await page.locator('#output').inputValue()).items;
  await row.getByRole('button',{name:'Editar'}).click();
  await page.locator('[name=title]').fill('Título local');
  await copy.click();
  await notice.getByText('Guarda el anuncio',{exact:false}).waitFor();
  await page.locator('#save').click();
  published.items[1].title='Cambio remoto';
  await copy.click();
  await notice.getByText('Se incorporaron',{exact:false}).waitFor();
  assert.equal((await draft())[0].title,'Título local');
  assert.equal((await draft())[1].title,'Cambio remoto');
  assert.equal(await page.evaluate(()=>window.lastCopy),undefined);
  await copy.click();await notice.getByText('Catálogo copiado',{exact:false}).waitFor();
  assert.deepEqual(JSON.parse(await page.evaluate(()=>window.lastCopy)).items,await draft());
  const prepare=page.locator('#prepare'),verify=page.locator('#verify'),upload=page.locator('#upload');
  assert.equal(await upload.isVisible(),false);
  const [download]=await Promise.all([page.waitForEvent('download'),prepare.click()]);
  assert.equal(download.suggestedFilename(),'advertisements.json');
  const prepared=JSON.parse((await import('node:fs')).readFileSync(await download.path(),'utf8'));
  assert.deepEqual(prepared.items,await draft());
  await upload.waitFor();assert.equal(await upload.getAttribute('href'),'https://github.com/jairo-franco-team/App-liga-/upload/main/public/data');
  await verify.click();await notice.getByText('aún no coincide',{exact:false}).waitFor();
  assert.equal((await draft())[0].title,'Título local');
  published.items.shift();
  await prepare.click();await notice.getByText('No se preparó el archivo',{exact:false}).waitFor();
  assert.equal(await upload.isVisible(),false);
  await notice.evaluate(n=>n.textContent='');
  await copy.click();await notice.getByText('Otra persona',{exact:false}).waitFor();
  assert.equal((await draft())[0].title,'Título local');
  await notice.evaluate(n=>n.textContent='');
  unavailable=true;
  await copy.click();await notice.getByText('Tu borrador se conserva',{exact:false}).waitFor();
  assert.equal((await draft())[0].title,'Título local');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  unavailable=false;published.items=prepared.items;
  await verify.click();await notice.getByText('Catálogo verificado',{exact:false}).waitFor();
  await page.close();
  console.log('PASS editor GitHub: download, verification, drafts, remote changes, conflicts and offline checks');
 }
 for(const width of [360,412,1366]){
  const files=Object.fromEntries(['public/anuncios.html','public/anuncios-editor.css','public/anuncios-editor.js','src/league-advertisements.js'].map(path=>['/'+path.replace(/^public\//,''),readExample(path,'utf8')]));
  let saved=null;
  const {server:local,url}=await launch(files,async body=>{
   if(!body)return {sha:'a'.repeat(40),content:Buffer.from(JSON.stringify(examples)).toString('base64')};
   saved=body;return {content:{sha:'b'.repeat(40)}};
  });
  const page=await browser.newPage({viewport:{width,height:830},isMobile:width<500,hasTouch:width<500});
  try{
   await page.route('https://**/*',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{items:[]}}));
   await page.goto(url);
   await page.locator('.ad-row').first().getByRole('button',{name:'Editar'}).click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('[name=title]').fill('Cambio desde PC');
   await page.locator('#save').click();
   page.once('dialog',d=>d.dismiss());
   await page.locator('#direct').click();
   await page.getByText('Publicación cancelada.').waitFor();
   assert.equal(saved,null);
   page.once('dialog',d=>d.accept());
   await page.locator('#direct').click();
   await page.getByText('Guardado en GitHub.',{exact:false}).waitFor();
   assert.equal(saved.sha,'a'.repeat(40));assert.equal(saved.branch,'main');
   assert.equal(JSON.parse(Buffer.from(saved.content,'base64').toString()).items[0].title,'Cambio desde PC');
   console.log('PASS publicación con GitHub simulado y cancelación',width);
  }finally{await page.close();local.close()}
 }
 // The GitHub-only editor must not offer edits for CMS-owned IDs, even
 // when the CMS override is paused or appears after a local draft was made.
 {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  let mode='first';
  await page.route('**/data/advertisements.json*',r=>r.fulfill({json:examples}));
  await page.route('**/api/content*',r=>{
   if(mode==='offline')return r.abort();
   const ids=mode==='first'?['referencia-tupedidopr-80']:['referencia-tupedidopr-80','ejemplo-tacos'];
   return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{items:ids.map(id=>({
    id:'content:ad-catalog-'+id,kind:'news',published:true,payload:{title:'Control CMS '+id,enabled:false}
   }))}});
  });
  await page.goto(base+'anuncios.html');
  await page.locator('#cms-status').getByText('1 anuncio(s)',{exact:false}).waitFor();
  const protectedRow=page.locator('#list .ad-row').filter({hasText:'Control CMS referencia-tupedidopr-80'});
  assert.equal(await protectedRow.getByRole('button',{name:'Editar'}).count(),0);
  assert.equal(await protectedRow.getByRole('link',{name:'Administrar en la Liga'}).count(),1);
  const tacos=page.locator('#list .ad-row').filter({hasText:'Tacos al pastor'});
  await tacos.getByRole('button',{name:'Editar'}).click();
  await page.locator('[name=title]').fill('Tacos modificados localmente');
  await page.locator('#save').click();
  mode='both';
  await page.locator('#copy').click();
  await page.locator('#publish-status').getByText('se administra en la Liga',{exact:false}).waitFor();
  page.once('dialog',d=>d.accept());await page.locator('#restore-protected').click();
  assert.equal(await page.locator('#restore-protected').isVisible(),false);
  assert.match(await page.locator('#status').innerText(),/Filas protegidas restauradas/);
  mode='offline';
  page.once('dialog',d=>d.accept());await page.locator('#reload').click();
  await page.locator('#cms-status').getByText('No se pudo comprobar el CMS',{exact:false}).waitFor();
  assert.equal(await page.locator('#list .ad-row').filter({hasText:'Control CMS'}).count(),2,'Known overrides remain protected offline');
  await page.close();
  console.log('PASS editor GitHub: overrides, paused rows, changed draft and offline warning');
 }
 for(const [width,mode] of [[390,'mobile'],[980,'desktop'],[1440,'desktop'],[390,'apk']]){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname.endsWith('/data/advertisements.json'))return route.fulfill({json:examples});
   if(u.origin===new URL(base).origin){await route.continue();return}
   if(u.origin===origin&&u.pathname.startsWith('/api/file/test-')){
    await route.fulfill({status:200,contentType:'image/png',headers:{'access-control-allow-origin':'*'},body:route.request().method()==='HEAD'?'':png});return;
   }
   if(u.origin===origin&&u.pathname==='/api/content'){
    await route.fulfill({json:{items:[]},headers:{'access-control-allow-origin':'*'}});return;
   }
   await route.abort();
  });
  await page.goto(base+'?mode='+mode+'#/home',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.LJR_CMS&&window.LJR_MEDIA&&window.LJR_ADVERTISEMENTS,null,{timeout:40000});
  await page.evaluate(async()=>{
   const original=window.LJR_MEDIA;
   const state=window.__adHarness={records:[],writes:0,uploads:0,login:0,failReadback:false};
   const fake=async(path,options={})=>{
    const method=options.method||'GET';
    if(path==='content')return {items:structuredClone(state.records.filter(x=>x.published))};
    if(path==='content?admin=1'){
     if(!window.LJR_MEDIA.admin)throw Error('Sin permiso');
     if(state.failReadback&&state.writes){state.failReadback=false;throw Error('Lectura de prueba fallida')}
     return {items:structuredClone(state.records)};
    }
    if(!window.LJR_MEDIA.admin)throw Error('Sin permiso');
    if(path==='media'&&method==='POST'){state.uploads++;return {id:'test-'+state.uploads}}
    if(path.startsWith('media/')&&method==='PUT')return {ok:true};
    if(path.startsWith('content/')&&method==='PUT'){
     const id=decodeURIComponent(path.slice(8)),i=state.records.findIndex(x=>x.id===id),old=state.records[i],b=options.body;
     if((old?.revision||0)!==b.revision)throw Error('Conflicto de revisión');
     const rec={id,kind:b.kind,payload:structuredClone(b.payload),published:b.published,revision:(old?.revision||0)+1};
     if(i<0)state.records.push(rec);else state.records[i]=rec;
     state.writes++;return rec;
    }
    throw Error('Ruta de prueba no prevista: '+path);
   };
   window.LJR_MEDIA={...original,admin:{owner:true},api:fake,login:()=>{state.login++}};
   await window.LJR_CMS.refresh();
  });
  await page.evaluate(()=>window.LJR_ADVERTISEMENTS.open());
  const manager=page.getByRole('dialog',{name:'Anuncios y publicidad'});
  await manager.locator('.ljr-ad-admin-row').first().waitFor({timeout:15000});
  assert.equal(await manager.locator('.ljr-ad-admin-row').count(),9);
  const row=manager.locator('.ljr-ad-admin-row').filter({hasText:'TuPedidoJR'});
  await row.getByRole('button',{name:'Editar'}).click();
  const editor=page.getByRole('dialog',{name:'Editar anuncio'});
  await editor.locator('[name=title]').fill('Anuncio de prueba actualizado');
  await editor.locator('[name=body]').fill('Texto de prueba actualizado');
  await editor.locator('[data-ad-file]').setInputFiles({name:'anuncio.png',mimeType:'image/png',buffer:png});
  assert.equal(await editor.locator('[data-ad-file-server]').isVisible(),true);
  await editor.locator('[data-ad-file-server]').click();
  await page.waitForFunction(()=>document.querySelector('.ljr-ad-form')?.parentElement?.querySelector('[data-ad-file-status]')?.textContent.includes('subido y comprobado'),null,{timeout:15000}).catch(async()=>{
   await editor.locator('[data-ad-file-status]').getByText('Archivo subido y comprobado.',{exact:false}).waitFor({timeout:2000});
  });
  await editor.getByRole('button',{name:'Guardar anuncio'}).click();
  await editor.getByRole('button',{name:'Guardado'}).waitFor({timeout:15000});
  await editor.getByRole('button',{name:'Cerrar'}).click();
  await page.locator('#ljr-public-advertisements').getByText('Anuncio de prueba actualizado',{exact:true}).waitFor({timeout:15000});
  const updated=page.locator('#ljr-public-advertisements .ljr-ad-card').filter({hasText:'Anuncio de prueba actualizado'});
  assert.equal(await updated.count(),1);assert.equal(await updated.locator('img').count(),1);
  assert.match(await updated.locator('img').getAttribute('src'),/\/api\/file\/test-1$/);
  page.once('dialog',d=>d.accept());
  await manager.locator('.ljr-ad-admin-row').filter({hasText:'Anuncio de prueba actualizado'}).getByRole('button',{name:'Retirar'}).click();
  await page.waitForFunction(()=>window.__adHarness.writes===2,null,{timeout:15000});
  await page.waitForFunction(()=>!document.querySelector('#ljr-public-advertisements')?.textContent.includes('Anuncio de prueba actualizado'),null,{timeout:15000});
  assert.equal(await page.evaluate(()=>window.__adHarness.records[0].published),true,'Tombstone stays published');
  assert.equal(await page.evaluate(()=>window.__adHarness.records[0].payload.enabled),false);
  // A disconnected device retains public overrides instead of resurrecting
  // the catalog image. No administrative credentials are cached.
  const cached=await page.evaluate(()=>{
   const saved=JSON.parse(localStorage.getItem('ljr-public-ad-catalog-overrides-v1')||'[]');
   const cms=window.LJR_CMS;window.__adHarness.cms=cms;
   window.LJR_CMS={...cms,loaded:false,advertisements:[]};
   return saved;
  });
  assert.equal(cached.length,1);assert.equal(cached[0].payload.enabled,false);
  await page.evaluate(()=>window.dispatchEvent(new Event('liga:admin')));
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#ljr-public-advertisements').getByText('Anuncio de prueba actualizado',{exact:true}).count(),0);
  assert.equal(await page.locator('#ljr-public-advertisements').getByText('TuPedidoJR · Ejemplo',{exact:true}).count(),0);
  // Restore the actual CMS object and its public response before editing.
  await page.evaluate(()=>{window.LJR_CMS=window.__adHarness.cms;delete window.__adHarness.cms;});
  await manager.locator('.ljr-ad-admin-row').filter({hasText:'Anuncio de prueba actualizado'}).getByRole('button',{name:'Editar'}).click();
  await editor.locator('[name=enabled]').check();
  await editor.getByRole('button',{name:'Guardar anuncio'}).click();
  await editor.getByRole('button',{name:'Guardado'}).waitFor();
  await editor.getByRole('button',{name:'Cerrar'}).click();
  await page.locator('#ljr-public-advertisements').getByText('Anuncio de prueba actualizado',{exact:true}).waitFor();
  await manager.getByRole('button',{name:'Cerrar'}).click();
  await page.evaluate(()=>{window.LJR_MEDIA.admin=null;window.dispatchEvent(new Event('liga:admin'));window.LJR_ADVERTISEMENTS.open()});
  assert.equal(await page.evaluate(()=>window.__adHarness.login),1);
  assert.equal(await page.getByRole('dialog',{name:'Anuncios y publicidad'}).count(),0);
  assert.equal(await page.evaluate(()=>window.__adHarness.uploads),1);
  console.log('PASS '+mode+' '+width+'px: catalog edit, upload, read-back, retire, restore and read-only');
  await page.close();
 }
}finally{await browser?.close();server.kill('SIGTERM')}
