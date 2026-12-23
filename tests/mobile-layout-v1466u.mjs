/* V1466u: regression of the reported Android layouts with the production
   form renderer and representative DOM of the actual remaining components.
   All checks use local HTML/CSS; no external services or real account. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve(import.meta.dirname,'..');
const read=name=>readFileSync(resolve(root,name),'utf8');
const source=read('src/main.js');
const first=source.indexOf('function v64SuspensionCategories(){');
const last=source.indexOf('function v64RenderAgenda(){',first);
assert.ok(first>0&&last>first);
const renderer=source.slice(first,last);
const css=['mobile-shell.css','v60-league-tools.css','v1059-suspension-selectors-polish.css','v1232-suspension-official-blue.css','v1321-suspension-android-fields.css','v1420-reference-blue-surfaces.css','v1441-captured-design.css','v412-reference-screens.css','mobile-list-pages-20261011.css','v1004-unified-publications.css','v27-teams-drive-reference.css','v972-teams-header-illuminated-lines.css','v1132-matchday-premium.css','v1153-matchday-fullwidth-safe-crests.css','v1167-matchday-centered-official-crests.css','v92-match-center-official.css','v196-match-stream-hub.css','v165-match-center-blue-reference.css','v661-matchcenter-global-full-width.css'];
const legacy='@layer ljr-mobile-repairs,ljr-mobile-shell,ljr-captured-design,ljr-reference-surfaces;\n'+css.map(x=>read('src/'+x)).join('\n');
const repair=read('src/v1466u-mobile-layout-repair.css');
const button=(text,cls='')=>'<button class="'+cls+'">'+text+'</button>';
const search='<section class="v412-shell v412-search-reference v414-search-reference"><div class="v414-results">'+button('Ver más ↓','ljr-mobile-list-more btn outline')+'</div><div class="v412-search-tools">'+['Equipos','Favoritos','Calendario','Noticias'].map(s=>button(s)).join('')+'</div></section><section id="v413-page-design">Equipos y jugadores</section>';
const pub='<div data-v561-publications-mount><section class="v642-publications-card"><div class="v1004-pub-hub"><button class="v1004-pub-primary"><span class="v1004-pub-primary-icon">✎</span><span><b>Crear diseño nuevo</b><small>Editor de carteles · PNG HD</small></span><i>›</i></button><div class="v1004-pub-grid">'+['Notificación moderna','Canva IA','Resultados PNG','Boletines y avisos'].map(s=>'<button class="v1004-pub-mini"><span class="v1004-pub-mini-icon">✦</span><span>'+s+'</span><i>›</i></button>').join('')+'</div></div></section></div>';
const teams='<section class="v27-teams-page"><header class="v27-teams-head ljr-scroll-header"><label class="v27-search"><input placeholder="Buscar equipos"></label></header><section class="v27-section"><h2>Siguiendo</h2><div class="v27-grid">'+['La Esperanza','Dynamo','Boca Jrs','Toros de Cuenda'].map(s=>'<button class="v27-team-tile"><span class="v27-logo">⚽</span><span>'+s+'</span></button>').join('')+'</div></section></section>';
const matchday='<section class="v100-subblock v160-matchday-extra md1132-ready" id="v160-matchday-extra"><div class="v160-matchday-hero"><button>Abrir Match Center</button></div><div class="v160-matchday-bar"><h3>Barra de jornada</h3><div data-md1132-filters><div class="md1132-chips">'+['Todas','Veteranos 50+','Primera Fuerza','Segunda Fuerza','Intermedia','Veteranos 35+'].map(s=>button(s)).join('')+'</div></div><div data-md1132-list>'+['PSV vs LEYENDAS FC','BOAVISTA vs PSV','POZOS FC vs LEYENDAS FC'].map(s=>'<button class="md1132-game"><span class="md1132-game-main"><span class="md1132-crest">⚽</span><span class="md1132-game-copy"><b>'+s+'</b><small>19/12/2026 12:30 · Campo 1 (Empastado)</small><em>Próximo</em></span><span class="md1132-crest">⚽</span></span></button>').join('')+'</div></div></section>';
const match='<section class="v92-matchcenter"><div class="v518-matchcenter-unified"><div class="v196-stream-hub"><div class="v196-player-card"><header class="v196-player-head">Liga Juventino Live</header><div class="v196-player-empty"><b>Transmisión sin configurar</b></div></div></div><nav class="v92-tabs">'+['JUGADAS','CLASIFICACIÓN','PREVIA','ALINEACIONES'].map(s=>button(s)).join('')+'</nav><div class="v92-body"><div class="v92-summary-grid">'+['Programado','12:30','Campo 1 (Empastado)'].map(s=>'<div><b>'+s+'</b><small>Información oficial</small></div>').join('')+'</div><section class="v92-section"><div class="v92-section-head"><h2>Plantillas registradas</h2><small>No se presentan como alineaciones hasta que la Liga las confirme.</small></div></section></div></div></section>';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
let count=0;
try {
 for(const mode of ['mobile','apk','desktop']){
  for(const width of (mode==='desktop'?[412,1440]:[360,390,412])){
   const page=await browser.newPage({viewport:{width,height:915},isMobile:mode!=='desktop',hasTouch:mode!=='desktop'});
   await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="app"><header class="topbar"></header><main id="screen"></main></main></body></html>'}));
   await page.goto('http://layout.test/?mode='+mode);
   await page.addStyleTag({content:'body{margin:0;color:white;font:14px Arial}#app,#screen{box-sizing:border-box;width:100%;min-width:0}'+legacy+'\n'+repair});
   if(mode==='desktop'){
    await page.evaluate(()=>{document.documentElement.classList.add('ljpc-header-free-desktop');document.body.classList.add('lj-desktop');document.body.dataset.appRoute='search';});
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ljr-mobile-repair-v1466u').trim()),'','PC must not receive mobile layer');
    await page.close();count++;continue;
   }
   async function mount(route,markup,extra=''){
    await page.evaluate(({route,markup,extra})=>{document.body.className=extra;document.body.dataset.appRoute=route;document.querySelector('#screen').dataset.capturedDesign='facets';document.querySelector('#screen').innerHTML=markup;},{route,markup,extra});
    if(route!=='matchCenter')assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ljr-mobile-repair-v1466u').trim()),'1',route+' layer active');
   }
   const geometry=async selector=>page.locator(selector).evaluateAll(nodes=>nodes.map(el=>{let r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,border:getComputedStyle(el).borderTopWidth};}));
   const fits=(items,label)=>{assert.ok(items.length>0,label);for(const r of items){assert.ok(r.width>0&&r.left>=-1&&r.right<=width+1,label+' '+JSON.stringify(r));}};
   const separated=(items,label)=>{for(let i=1;i<items.length;i++)assert.ok(items[i].top>=items[i-1].bottom+5,label+' '+JSON.stringify(items));};
   await mount('suspensionTool','');
   await page.evaluate(()=>{window.LJR_OFFICIAL_DATA={categories:{'1':{name:'Veteranos 50+',fixtures:[{rows:[['','1','América','','','','Juventus','Campo Municipal','10:00']]}]}}};});
   await page.addScriptTag({content:"function v64Esc(v){return String(v??'')}function v60Header(){return '<header>Aviso de suspensión</header>'}\\n".replace('\\n','\n')+renderer});
   await page.evaluate(()=>document.querySelector('#screen').innerHTML=v64SuspensionView());
   await page.addScriptTag({content:read('src/v1059-suspension-selectors-polish.js')});
   const controls=await geometry('.v425-panel .v64-form-grid>label');
   separated(controls,'form rows '+mode+' '+width);
   const fieldRects=await page.locator('.v425-panel .v64-form-grid>label').evaluateAll(nodes=>nodes.map(el=>{const r=el.querySelector('select,input,textarea').getBoundingClientRect(),t=el.querySelector('b').getBoundingClientRect();return {gap:r.top-t.bottom,width:r.width,left:r.left,right:r.right,height:r.height};}));
   fits(fieldRects,'form controls');assert.ok(fieldRects.every(x=>x.gap>=5&&x.height>=48));assert.ok(Math.max(...fieldRects.map(x=>x.width))-Math.min(...fieldRects.map(x=>x.width))<=1,'equal widths');
   await page.locator('[data-v64-susp-reason]').selectOption({label:'Seguridad'});await page.locator('[data-v64-susp-priority]').selectOption({label:'Informativa'});
   assert.equal(await page.locator('[data-v64-susp-reason]').inputValue(),'Seguridad');assert.equal(await page.locator('[data-v64-susp-priority]').inputValue(),'Informativa');count++;
   await mount('search',search);const ct=await geometry('.v412-search-tools>button'),more=(await geometry('.ljr-mobile-list-more'))[0];fits([...ct,more],'search buttons');assert.ok(more.left>=8&&more.right<=width-8);assert.ok(ct[1].left>=ct[0].right+5&&ct[2].top>=ct[0].bottom+5&&ct[3].left>=ct[2].right+5);count++;
   await mount('teams',teams,'v27-teams-active');const head=(await geometry('.v27-teams-head'))[0];assert.ok(Math.abs(head.left)<=1&&Math.abs(head.right-width)<=1,'team header full bleed '+JSON.stringify(head));fits(await geometry('.v27-team-tile'),'team directory');count++;
   await mount('publicationCenter',pub);const cards=await geometry('.v1004-pub-hub button');fits(cards,'publication cards');assert.ok(cards[1].top>=cards[0].bottom+5&&cards[2].left>=cards[1].right+5&&cards[3].top>=cards[1].bottom+5);assert.equal((await geometry('.v1004-pub-hub'))[0].border,'0px');count++;
   await mount('matchday',matchday);const wrapper=(await geometry('#v160-matchday-extra'))[0],bar=(await geometry('.v160-matchday-bar'))[0];assert.ok(bar.left>=wrapper.left-1&&bar.right<=wrapper.right+1,'matchday wrapper containment');const games=await geometry('.md1132-game');fits(games,'matchday cards');separated(games,'matchday cards');fits(await geometry('.md1132-chips button'),'all category chips');count++;
   await mount('matchCenter',match,'v92-match-center-official');const summary=await geometry('.v92-summary-grid>div');fits(summary,'match summary');separated(summary,'match summary');separated(await geometry('.v92-section-head>h2,.v92-section-head>small'),'roster heading');fits(await geometry('.v92-tabs button'),'match tabs');count++;
   await page.close();
  }
 }
 console.log('PASS V1466u: '+count+' layout scenarios (mobile, APK and desktop isolation)');
}finally{await browser.close();}
