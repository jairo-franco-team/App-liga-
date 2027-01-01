import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync('tests/fixtures/league-ads-examples.json'));
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 for(const width of [360,1366]){
  const page=await browser.newPage({viewport:{width,height:860}});
  await page.route('**/*',r=>r.request().url().endsWith('advertisements.json')?r.fulfill({json:catalog}):r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:'<div id="screen"><div class="hero">Liga</div></div>'}):r.fulfill({contentType:'image/jpeg',path:'public/ads-media/ejemplo-tacos-cuadrado.jpg'}));
  await page.goto('https://liga.test/');
  await page.addStyleTag({path:'src/league-advertisements.css'});
  await page.evaluate(pc=>{
   if(pc){document.documentElement.className='ljpc-unified-pc';document.body.className='lj-desktop'}
   const records=[];
   window.LJR_CMS={loaded:true,advertisements:records,refresh(){window.dispatchEvent(new Event('liga:content'))}};
   window.LJR_MEDIA={admin:null,modal(title,content){
    const m=document.createElement('div');m.innerHTML=content+'<p data-status></p>';document.body.append(m);return m;
   },async api(path,opts){
    if(!window.LJR_MEDIA.admin)throw Error('Sin permiso');
    if(path==='content?admin=1')return {items:structuredClone(records)};
    if(opts.method!=='PUT')throw Error('Método inesperado');
    const id=decodeURIComponent(path.slice(8)),i=records.findIndex(x=>x.id===id);
    if((records[i]?.revision||0)!==opts.body.revision)throw Error('Conflicto');
    records[i<0?records.length:i]={...opts.body,id,revision:opts.body.revision+1};
   }};
  },width>1000);
  await page.addScriptTag({path:'src/league-advertisements.js'});
  const slot=page.locator((width>1000?'#ljr-pc-public-extras':'#screen')+' #ljr-public-advertisements');
  const edit=slot.locator('[data-ad-quick-edit]');
  await slot.locator('article').first().waitFor();
  assert.equal(await edit.count(),0);
  await page.evaluate(()=>{window.LJR_MEDIA.admin={id:'test'};dispatchEvent(new Event('liga:admin'))});
  await edit.first().waitFor();assert.equal(await edit.count(),2);
  const title=await slot.locator('h3').first().innerText();
  await edit.first().click();
  assert.equal(await page.inputValue('input[name=title]'),title);
  await page.fill('input[name=title]','Liga local');
  await page.fill('textarea[name=body]','Nuevo mensaje');
  assert.equal(await page.innerText('[data-ad-preview-box] h3'),'Liga local');
  await page.fill('input[name=mediaUrl]','https://liga.test/nueva.jpg');
  await page.click('[type=submit]');
  await page.waitForFunction(()=>document.querySelector('[data-status]').textContent!=='Guardando…');
  assert.match(await page.innerText('[data-status]'),/Guardado en el servidor/);
  await slot.getByText('Nuevo mensaje',{exact:true}).waitFor();
  assert.equal(await slot.locator('article').filter({hasText:'Nuevo mensaje'}).locator('img').getAttribute('src'),'https://liga.test/nueva.jpg');
  assert.equal(await slot.locator('h3').allTextContents().then(a=>a.includes(title)),false);
  await page.evaluate(()=>{window.LJR_MEDIA.admin=null;dispatchEvent(new Event('liga:admin'))});
  await edit.first().waitFor({state:'detached'});
  console.log('OK',width);
  await page.close();
 }
}finally{await browser.close()}
