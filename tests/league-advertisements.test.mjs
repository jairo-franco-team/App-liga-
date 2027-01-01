import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const source=read('src/league-advertisements.js'),index=read('index.html');
const window={},document={readyState:'loading',addEventListener(){},baseURI:'https://jairo-franco-team.github.io/App-liga-/'};
const location={protocol:'https:'};
vm.runInNewContext(source,{window,document,location,URL,Date,Intl});
const {normalize,eligible,sharedRecords,leagueDay,catalogUrl}=window.LJR_ADVERTISEMENTS;
const base={id:'a',title:'Negocio local',body:'Apoya al fútbol',enabled:true,placement:'all',from:'2026-12-25',to:'2026-12-31',priority:1};
const ids=items=>Array.from(items,x=>x.id);
test('original advertisement is enabled with bundled banner and no reference links',()=>{
 assert.equal((index.match(/src\/league-advertisements\.js\?/g)||[]).length,1);
 assert.equal((index.match(/src\/league-advertisements\.css\?/g)||[]).length,1);
 const data=JSON.parse(read('tests/fixtures/league-ads-examples.json'));assert.equal(data.version,1);assert.equal(data.items.length,9);const ref=data.items.find(x=>x.id==='referencia-tupedidopr-80');assert.equal(ref.example,true);assert.equal(ref.enabled,true);assert.equal(ref.placement,'home');assert.equal(ref.url,'');assert.equal(ref.whatsapp,'');assert.equal(ref.mediaUrl,'https://jairo-franco-team.github.io/App-liga-/ads-media/tupedidojr-20261227.jpg');assert.equal(ref.image,ref.mediaUrl);assert.match(ref.body,/No implica un patrocinio/);const banner=readFileSync(new URL('public/ads-media/tupedidojr-20261227.jpg',root));assert.equal(banner.subarray(0,2).toString('hex'),'ffd8');assert.equal(createHash('sha256').update(banner).digest('hex'),'8426937afe75648b5c3430cece2e08fd15b10b6628561227f733cebf98d7cec0');assert.equal(normalize(ref).mediaUrl,ref.mediaUrl);assert.equal(eligible(data.items,'home').length,2);assert.match(source,/BUNDLED_AD_MEDIA\.get\(address\)/);
 assert.match(source,/screen\.append\(section\)/);
 assert.doesNotMatch(read('src/league-advertisements.css'),/position\s*:\s*(?:fixed|sticky)/);
});
test('dates, routes, pause, priority and limits are respected',()=>{
 assert.deepEqual(ids(eligible([base],'home','2026-12-25')),['a']);
 assert.deepEqual(ids(eligible([base],'competition','2026-12-31')),['a']);
 assert.equal(eligible([base],'news','2027-01-01').length,0);
 assert.equal(eligible([base],'news','2026-12-24').length,0);
 assert.equal(eligible([base],'profile','2026-12-25').length,0);
 assert.equal(eligible([{...base,enabled:false}],'home','2026-12-25').length,0);
 assert.equal(eligible([{...base,placement:'news'}],'home','2026-12-25').length,0);
 assert.deepEqual(ids(eligible([base,{...base,id:'b',priority:9},{...base,id:'c',priority:4},{...base,id:'d',priority:2},{...base,id:'c'}],'home','2026-12-25')),['b','c','d']);
});
test('rejects malformed dates, dangerous links, and empty advertisements',()=>{
 for(const patch of [{url:'javascript:alert(1)'},{image:'data:image/svg+xml,x'},{url:'http://example.com'},{image:'https://a:b@example.com/x'},{from:'2026-02-30'},{from:'2027-01-01'},{title:''},{body:''},{placement:'profile'}]){
  assert.equal(normalize({...base,...patch}),null,JSON.stringify(patch));
 }
 assert.equal(normalize({...base,url:'https://example.com'}).url,'https://example.com/');
 assert.equal(leagueDay(new Date('2026-12-25T03:00:00Z')),'2026-12-24');
});
test('only explicitly published ad records are consumed and are isolated from general news',()=>{
 const record={id:'content:ad-1',kind:'news',published:true,payload:base};
 assert.deepEqual(ids(sharedRecords([record,{...record,id:'content:1'},{...record,id:'content:ad-2',published:false}])),['content:ad-1']);
 const cms=read('src/v776-admin-content.js'),editor=read('src/v1075-admin-editor-center.js');
 assert.match(cms,/advertisements=data\.items\.filter\(isAdvertisement\);records=data\.items\.filter\(x=>!isAdvertisement\(x\)\)/);
 assert.match(editor,/!String\(x\.id\|\|''\)\.startsWith\('content:ad-'\)/);
});
test('native app reads the same GitHub Pages public catalog',()=>{
 assert.equal(catalogUrl(),'https://jairo-franco-team.github.io/App-liga-/data/advertisements.json');
 window.Capacitor={isNativePlatform:()=>true};
 document.baseURI='https://localhost/';
 assert.equal(catalogUrl(),'https://jairo-franco-team.github.io/App-liga-/data/advertisements.json');
 assert.match(source,/api\('content\/'\+encodeURIComponent\(id\),\{method:'PUT'/);assert.match(source,/await putAd\(id,payload/);
 assert.match(source,/if\(!media\(\)\?\.admin\)/);
});

test('PC Partidos shares the same placement as mobile',()=>{
 const match={...base,placement:'competition'};
 assert.deepEqual(ids(eligible([match],'pc-fixtures','2026-12-25')),['a']);
 assert.deepEqual(ids(eligible([match],'competition','2026-12-25')),['a']);
 assert.equal(eligible([match],'home','2026-12-25').length,0);
});
test('free editor has no remote-write code or tokens, uses canonical github edit link',()=>{
 const html=read('public/anuncios.html'),js=read('public/anuncios-editor.js');
 assert.match(html,/github\.com\/jairo-franco-team\/App-liga-\/edit\/main\/public\/data\/advertisements\.json/);
 assert.match(html,/anuncios-editor\.js/);
 assert.match(js,/checkCatalog/);
 assert.match(js,/navigator\.clipboard\.writeText/);
 assert.doesNotMatch(js,/method\s*:\s*['"](?:PUT|POST|DELETE|PATCH)['"]/);
 assert.match(source,/data-ad-free-editor/);
});

test('PC advertisements are a dedicated body section outside route clipping',()=>{
 const css=read('src/league-advertisements.css');
 assert.match(source,/section\.id=id/);assert.match(source,/'ljr-public-advertisements-secondary'/);
 assert.match(css,/body\.lj-desktop > #ljr-pc-public-extras/);assert.match(source,/footer\.before\(zone\)/);assert.match(source,/zone\.append\(section\)/);
 assert.match(css,/display:grid!important;visibility:visible!important;opacity:1!important;contain:none!important/);
 assert.match(css,/position:relative!important;inset:auto!important;transform:none!important/);assert.match(css,/order:9998!important/);
 assert.match(css,/max-height:none!important;min-height:0!important/);
});

test('own media supports picture, animated GIF and direct video with legacy compatibility',()=>{
 const gif=normalize({...base,body:'',mediaType:'gif',mediaUrl:'https://example.com/ad.gif'});
 assert.equal(gif.mediaType,'gif');assert.equal(gif.image,'https://example.com/ad.gif');
 const video=normalize({...base,body:'',mediaType:'video',mediaUrl:'https://example.com/ad.mp4'});
 assert.equal(video.mediaType,'video');assert.equal(video.mediaUrl,'https://example.com/ad.mp4');assert.equal(video.image,'');
 const old=normalize({...base,image:'https://example.com/old.gif'});assert.equal(old.mediaType,'gif');
 assert.equal(normalize({...base,mediaType:'iframe',mediaUrl:'https://example.com/'}),null);
 assert.equal(normalize({...base,mediaType:'video',mediaUrl:'javascript:alert(1)'}),null);
 assert.match(source,/v.controls=true;v.playsInline=true;v.preload/);assert.doesNotMatch(source,/v.autoplay\s*=\s*true/);
});
test('prepared own file accepts only permitted types and a bounded size',()=>{
 const prepare=window.LJR_ADVERTISEMENTS.describeFile;
 for(const [name,type,expected] of [['local.JPG','image/jpeg','image'],['promo.gif','image/gif','gif'],['clip.mp4','video/mp4','video'],['clip.webm','video/webm','video']]){
  const x=prepare({name,type,size:1024},'test');
  assert.equal(x.type,expected);assert.match(x.url,/https:\/\/jairo-franco-team\.github\.io\/App-liga-\/ads-media\/ad-test\./);
 }
 assert.throws(()=>prepare({name:'fake.html',type:'text/html',size:500},'test'));
 assert.throws(()=>prepare({name:'script.jpg',type:'text/html',size:500},'test'));
 assert.throws(()=>prepare({name:'big.mp4',type:'video/mp4',size:21*1024*1024},'test'));
 assert.match(source,/method:'HEAD'/);
 assert.match(source,/Primero sube el archivo preparado a GitHub/);
 assert.match(source,/mediaFieldsMarkup\(\)\+/);
});

test('local commercial contact is optional, validated, and not tracking-based',()=>{
 const a=normalize({...base,locality:'Juventino Rosas, Gto.',whatsapp:'+52 (461) 123-4567'});
 assert.equal(a.locality,'Juventino Rosas, Gto.');assert.equal(a.whatsapp,'524611234567');
 assert.equal(normalize({...base,whatsapp:'4611234567'}).whatsapp,'524611234567');
 assert.equal(normalize(base).whatsapp,'');
 for(const whatsapp of ['javascript:alert(1)','https://wa.me/123','1234','+1 212 555 1234'])assert.equal(normalize({...base,whatsapp}),null);
 assert.match(source,/a\.href='https:\/\/wa\.me\/'\+ad\.whatsapp/);
 assert.doesNotMatch(source,/\.map\(card\)/);
 assert.match(source,/ads\.map\(ad=>card\(ad\)\)/);
});

test('all three ad media nodes receive their own HTTPS source, not array indices',()=>{
 document.createElement=tag=>({tag,append(){},setAttribute(){},addEventListener(){},classList:{add(){}}});
 const media=['png','gif','webm'].map((ext,i)=>normalize({...base,id:String(i),mediaType:i===2?'video':i===1?'gif':'image',mediaUrl:'https://example.com/ad.'+ext}));
 // Regression: map passes the numerical index as argument two. The function
 // now accepts preview URLs only as strings, and render calls card explicitly.
 const nodes=media.map(window.LJR_ADVERTISEMENTS.createMediaNode);
 assert.deepEqual(Array.from(nodes,n=>n.src),media.map(a=>a.mediaUrl));
 assert.equal(nodes[2].tag,'video');assert.equal(nodes[2].controls,true);
});


test('home has two reserved positions and five other public routes have one each',()=>{
 const {showSlot}=window.LJR_ADVERTISEMENTS;
 assert.equal(showSlot('home',[]),true);assert.equal(showSlot('news',[]),true);assert.equal(showSlot('competition',[]),true);assert.equal(showSlot('pc-standings',[]),true);assert.equal(showSlot('pc-scorers',[]),true);assert.equal(showSlot('video',[]),true);assert.equal(showSlot('profile',[]),false);assert.equal(showSlot('competition',[base]),true);
 assert.match(source,/ads\.length\?ads\.map\(ad=>card\(ad\)\):\[emptySlot\(name\)\]/);
 assert.match(source,/document\.documentElement\.classList\.contains\('ljr-preboot'\)/);
 assert.match(source,/anchor\.after\(section\)/);assert.match(source,/zone\.append\(section\)/);
 assert.match(read('src/league-advertisements.css'),/\.ljr-ad-empty/);
 assert.match(read('src/pc-home-no-overlap-20261011.css'),/:not\(#v105-bottom\):not\(#ljr-public-advertisements\)/);
 assert.match(read('src/v977-global-video-controls.js'),/video\.matches\('\.ljr-ad-video,/);
});


test('route aliases, secondary position, and example suppression',()=>{
 const real={...base,placement:'home'},example={...base,id:'example',placement:'home',example:true,priority:99},secondary={...base,id:'secondary',placement:'home-end'};
 assert.deepEqual(ids(eligible([example],'home','2026-12-25')),['example']);
 assert.deepEqual(ids(eligible([example,real,secondary],'home','2026-12-25')),['a']);
 assert.deepEqual(ids(eligible([example,real,secondary],'home','2026-12-25','secondary')),['secondary']);
 assert.equal(eligible([base],'home','2026-12-25','secondary').length,0);
 for(const [placement,aliases] of [['standings',['standings','pc-standings','positions']],['scorers',['scorers','pc-scorers','rankings']],['video',['video']]])for(const alias of aliases)assert.deepEqual(ids(eligible([{...base,placement}],alias,'2026-12-25')),['a']);
 assert.equal(eligible([base],'profile','2026-12-25').length,0);assert.equal(eligible([base],'pc-simulator','2026-12-25').length,0);
 assert.match(source,/Ejemplo de publicidad/);assert.doesNotMatch(source,/Ver referencia original/);assert.match(source,/ad\.url&&!ad\.example&&!isGreenUrl\(ad\.url\)/);
 const js=read('public/anuncios-editor.js');assert.match(js,/key==='enabled'\|\|key==='example'/);assert.match(js,/example:f\.get\('example'\)==='on'/);
 assert.match(read('src/v777-media.js'),/video\.matches\('\.ljr-ad-video,/);
});

test('nine independent example ads occupy the supported slots, with own static, animated and video assets',()=>{
 const data=JSON.parse(read('tests/fixtures/league-ads-examples.json'));
 const prefix='https://jairo-franco-team.github.io/App-liga-/ads-media/';
 const routes=['home','home-end','competition','standings','scorers','news','video'];
 assert.deepEqual([...new Set(data.items.map(x=>x.placement))].sort(),routes.sort());
 assert.equal(new Set(data.items.map(x=>x.id)).size,9);
 assert.deepEqual([...new Set(data.items.map(x=>x.mediaType))].sort(),['gif','image','video']);
 for(const ad of data.items){
  assert.equal(ad.enabled,true);assert.equal(ad.example,true);assert.equal(ad.url,'');assert.equal(ad.whatsapp,'');
  assert.ok(ad.mediaUrl.startsWith(prefix));assert.ok(normalize(ad));assert.match(ad.body,/No implica un patrocinio/);
  const file=ad.mediaUrl.slice(prefix.length);assert.match(file,/^[a-z0-9-]+\.(jpg|gif|mp4)$/);
  const bytes=readFileSync(new URL('public/ads-media/'+file,root));
  assert.ok(bytes.length>1000&&bytes.length<1024*1024,'bounded media '+file);
  if(ad.mediaType==='image')assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
  if(ad.mediaType==='gif')assert.match(bytes.subarray(0,6).toString(),/^GIF8[79]a$/);
  if(ad.mediaType==='video')assert.equal(bytes.subarray(4,8).toString(),'ftyp');
  assert.match(source,new RegExp(file.replace('.','\\.')));
  const slot=ad.placement==='home-end'?'secondary':'main',route=slot==='secondary'?'home':ad.placement;
  assert.ok(ids(eligible(data.items,route,'2026-12-27',slot)).includes(ad.id));
  assert.deepEqual(ids(eligible([...data.items,{...base,id:'paid',placement:ad.placement}],route,'2026-12-27',slot)),['paid'],'real ads replace examples');
 }
 const poster=readFileSync(new URL('public/ads-media/ejemplo-comercio-video.jpg',root));
 assert.equal(poster.subarray(0,2).toString('hex'),'ffd8');
 assert.match(source,/v\.poster=new URL\(poster,document\.baseURI\)\.href/);
 assert.equal(data.items.filter(x=>x.mediaType==='image').length,7);
 assert.deepEqual(ids(eligible(data.items,'home','2026-12-27')),['referencia-tupedidopr-80','sample-panaderia']);
 assert.deepEqual(ids(eligible(data.items,'competition','2026-12-27')),['ejemplo-deportes','ejemplo-taller']);
});


test('local advertisements reserve intrinsic aspect ratios before lazy images load',()=>{
 const data=JSON.parse(read('tests/fixtures/league-ads-examples.json'));
 const expected={"tupedidojr-20261227.jpg":[900,267],"ejemplo-tacos-cuadrado.jpg":[640,640],"ejemplo-deportes-banner.jpg":[720,480],"ejemplo-barberia-cuadrado.jpg":[640,640],"ejemplo-bebidas-animado.gif":[480,320],"ejemplo-comercio-banner.jpg":[720,328],"ejemplo-comercio-video.mp4":[640,360],"ejemplo-panaderia-banner.jpg":[900,300],"ejemplo-taller-banner.jpg":[900,300]};
 document.createElement=tag=>({tag,append(){},setAttribute(){},addEventListener(){},classList:{add(){}},style:{setProperty(name,value,priority){this[name]=value;this.priority=priority}}});
 for(const ad of data.items){
  const node=window.LJR_ADVERTISEMENTS.createMediaNode(normalize(ad));
  const file=ad.mediaUrl.split('/').pop(),[w,h]=expected[file];
  assert.equal(node.width,w);assert.equal(node.height,h);assert.equal(node.style['aspect-ratio'],'auto '+w+' / '+h);assert.equal(node.style.priority,'important');
  assert.ok(node.src.endsWith('/ads-media/'+file));
  if(ad.mediaType!=='video')assert.equal(node.loading,'lazy');
 }
});

test('live catalog can change independently of the demo set',()=>{
 const data=JSON.parse(read('public/data/advertisements.json'));
 assert.equal(data.version,1);
 assert.ok(Array.isArray(data.items)&&data.items.length<=100);
 const ids=new Set();
 for(const row of data.items){
  assert.equal(typeof row.enabled,'boolean');
  const item=normalize({...row,enabled:true});
  assert.ok(item&&window.LJR_ADVERTISEMENTS.catalogRecordId(item.id),'Invalid advertisement');
  assert.ok(!ids.has(item.id),'Duplicate ID');
  ids.add(item.id);
 }
});
