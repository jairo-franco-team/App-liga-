import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const get=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const js=get('src/pc-uefa-18-references-20261012.js');
const css=get('src/pc-draws-exact-uefa-geometry-20261012.css');
const html=get('index.html');
const route='html.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop';

test('PC Sorteos preserves four functional tabs and draw categories',()=>{
 assert.doesNotThrow(()=>new vm.Script(js));
 for(const feature of ["function drawsPage()","data-u18-draw-tab","['results','Resultados']","['updates','Actualizaciones']","['pots','Bombos']","['procedure','Procedimiento']",
 "if(d.u18DrawTab)","state.drawTab=d.u18DrawTab",'data-u18-go="bracketBuilder"','data-u18-go="video"',"u18-drawrecommended","u18-drawpromo","u18-drawcover","u18-entrants","tableRows()","catSelect()"]){
  assert.ok(js.includes(feature),'missing live draw route: '+feature);
 }
 assert.ok(js.includes("route()==='pc-draws'&&!state.showClassic"),'PC original tools are only hidden until requested');
 assert.ok(js.includes('data-u18-open-draw-original'),'Original management panel remains accessible');
});
test('Local images are real existing league assets, never UEFA sponsors',()=>{
 const portion=js.slice(js.indexOf('function drawsPage()'),js.indexOf('// Liga TV PC:',js.indexOf('function drawsPage()')));
 const urls=['./assets/liga-logo.webp','./assets/home-players-user.png','./deportiva-sur-partido.jpg','./assets/history/enhanced-v326/archive-v132/linces-campeon-primera-2026.jpg'];
 for(const url of urls){
  assert.ok(portion.includes('src="'+url+'"'),'Missing correct website asset URL '+url);
  const file=url.slice(2);
  assert.ok(existsSync(new URL('../'+file,import.meta.url))||existsSync(new URL('../public/'+file,import.meta.url)),'Missing local Liga asset '+file);
 }
 assert.doesNotMatch(portion,/hyundai|uefa\.com|source\.unsplash|PS5|crypto\.com/i);
});
test('Pixel geometry styles only PC draw route; mobile final CSS is preserved',()=>{
 assert.ok(css.includes(route));
 const rules=css.split('\n').filter(x=>x.startsWith('html.'));
 assert.ok(rules.length>40);
 assert.ok(rules.every(x=>x.includes(route)),'All selectors must use pc-draws scope');
 assert.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length);
 for(const cls of ['u18-drawtabs','u18-drawrecommended','u18-bluehead','u18-drawstage'])
   assert.ok(css.includes(cls));
 assert.doesNotMatch(css,/html\.preview-mobile|html\.preview-apk/);
 const draw=html.indexOf('pc-draws-exact-uefa-geometry-20261012.css');
 const repair=html.indexOf('pc-desktop-screen-repair-20261012.css');
 const mobileLast=html.indexOf('profile-first-screenshot-restore.css');
 assert.ok(draw>repair&&mobileLast>draw);
});

test('Season crest URLs remain valid in local preview and use the correct thumbnail',()=>{
 const start=js.indexOf('function imgOf(team)');
 const end=js.indexOf('// Try the exact original',start);
 const code=js.slice(start,end);
 const window={LJR_SEASON_LOGOS:{get:()=> 'http://127.0.0.1:4177/App-liga-/assets/season-2026/linces.webp'},LJR_PC_CRESTS_V16:{'linces.webp':'./assets/pc-crests-v16/linces.webp'}};
 const ctx={window,URL,document:{baseURI:'http://127.0.0.1:4177/App-liga-/'},location:{origin:'http://127.0.0.1:4177'},source:()=>({team_logos:{}}),norm:v=>String(v).toLowerCase(),escape:String,route:()=> 'pc-draws'};
 const result=vm.runInNewContext(code+'; crest("LINCES");',ctx);
 assert.match(result,/src="\.\/assets\/pc-crests-v16\/linces\.webp"/);
 assert.match(result,/data-u18-crest-original="\.\/assets\/season-2026\/linces\.webp"/);
});

test('Global registry preserves PC thumbnail ownership without changing mobile logos',()=>{
 const registry=get('src/v67-team-logo-registry.js');
 const start=registry.indexOf('function patchImg(img)');
 const stop=registry.indexOf('const oldCategory=',start);
 const guard=registry.slice(start,stop);
 let checked=false;
 class HTMLImageElement { matches(selector){checked=selector.includes('data-u18-crest-original')&&selector.includes('data-ljpc-crest-original');return checked;} }
 vm.runInNewContext(guard+'}\npatchImg(new HTMLImageElement());',{HTMLImageElement});
 assert.ok(checked,'PC ownership guard must run before the global source rewrite');
});
