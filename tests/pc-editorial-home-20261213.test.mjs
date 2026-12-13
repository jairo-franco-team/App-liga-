import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Web PC editorial: portada visible y altura natural',()=>{
 const h=read('pc-exact-original-20261011.html');
 const css=h.match(/<style id="ljpc-local-editorial-20261213">([\s\S]*?)<\/style>/)?.[1];
 assert.ok(css);
 for(const name of ['hero section container','featured hero article card','highlighted articles sidebar','news section container','stories wrapper']) assert.ok(css.includes(name));
 assert.ok(css.includes('@media(max-width:1100px)'));
 assert.ok(css.includes('aspect-ratio:16/9!important'));
 assert.ok(css.includes('height:max-content!important'));
 const lock=read('src/pc-footer-flow-columns-20261012.js');
 const shell=read('src/desktop-shell.js');
 const nav=read('src/pc-unified-navigation-20261011.js');
 for(const js of [lock,shell,nav,read('src/pc-forced-handset-layout-20261012.js')]) assert.doesNotThrow(()=>new vm.Script(js));
 assert.ok(!lock.includes('min-height:3300px!important'));
 assert.ok(!lock.includes("setAttribute('content','width=1280')"));
 assert.ok(lock.includes("!['mobile','apk'].includes(mode())"));
 assert.ok(shell.includes("frame.style.setProperty('height',target+'px','important')"));
 assert.ok(nav.includes('LIGA<br>JUVENTINO ROSAS'));
});

test('PC stylesheet is actual CSS, not JSON-escaped text',()=>{
 const css=read('src/pc-home-uefa-colors-scroll-fast-20261012.css');
 assert.ok(css.includes('data-name="spotlight videos section"'));
 assert.ok(!css.includes('\\n'));
 assert.ok(!css.includes('\\\"'));
});

test('PC full editorial layout includes both lower bands, real carousel controls and direct frame sizing',()=>{
 const h=read('pc-exact-original-20261011.html');
 const shell=read('src/desktop-shell.js');
 const index=read('index.html');
 assert.ok(h.includes('ljpc-editorial-full-20261213-v4'));
 assert.ok(h.includes("section:'video highlights section'"));
 assert.ok(h.includes("section:'spotlight videos section'"));
 assert.ok(h.includes('background:#f1f2f5!important'));
 assert.ok(shell.includes('function measurePCVisibleHome(frame)'));
 assert.ok(shell.includes("frame.style.setProperty('min-height',height+'px','important')"));
 assert.ok(shell.includes('railstatus=20261213v8'));
 assert.ok(index.includes('&scrollrev=20261213v8'));
 for(const script of h.matchAll(/<script id="[^"]+">([\s\S]*?)<\/script>/g))assert.doesNotThrow(()=>new vm.Script(script[1]));
});

test('PC frame writes its dimensions only when they change',()=>{
 const shell=read('src/desktop-shell.js');
 const fn=shell.slice(shell.indexOf('function applyPCFrameHeight('),shell.indexOf('function schedulePCVisibleHome('));
 const apply=vm.runInNewContext(fn+';applyPCFrameHeight');
 const values=new Map();let writes=0;
 const frame={style:{getPropertyValue:k=>values.get(k)||'',getPropertyPriority:()=> 'important',setProperty:(k,v)=>{writes++;values.set(k,v)}}};
 apply(frame,2200);assert.equal(writes,3);
 apply(frame,2200);assert.equal(writes,3);
 apply(frame,2202);assert.equal(writes,3);
 apply(frame,2197);assert.equal(writes,3);
 apply(frame,2240);assert.equal(writes,6);
});

test('Native PC home uses static scoped markup without cross-document scrolling',()=>{
 const shell=read('src/desktop-shell.js');
 const build=read('scripts/build-native-pc-home.mjs');
 assert.ok(shell.includes("mount.attachShadow({mode:'open'})"));
 assert.ok(shell.includes("fetch('./pc-home-native.html?rev=20261213v8'"));
 assert.ok(build.includes('compiler.build(candidates)'));
 assert.ok(build.includes('withoutEnlargement:true'));
 assert.ok(build.includes("dist/pc-home-native.html"));
});

test('Optional damaged PC photographs cannot abort compilation',()=>{
 const build=read('scripts/build-native-pc-home.mjs');
 assert.match(build,/catch\(error\)\{[\s\S]*?unreadable\.push\(asset\)/);
 assert.ok(build.includes('Local photo fallback:'));
 assert.ok(build.includes('for(const [asset,dest] of converted)'));
});

test('PC header and story geometry match measured screenshot proportions without fake fixtures',()=>{
 const nav=read('src/pc-unified-navigation-20261011.js');
 const lock=read('src/pc-footer-flow-columns-20261012.js');
 const home=read('pc-exact-original-20261011.html');
 assert.ok(nav.includes('function recentResults()'));
 assert.ok(nav.includes('data-ljpc-fixture-step'));
 assert.ok(lock.includes('height:96px!important'));
 assert.ok(lock.includes('width:228px!important'));
 assert.ok(home.includes('ljpc-reference-proportions-v8'));
 assert.ok(home.includes('width:100px!important;height:100px!important'));
});
