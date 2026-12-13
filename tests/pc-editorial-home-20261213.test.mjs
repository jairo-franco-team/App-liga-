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
