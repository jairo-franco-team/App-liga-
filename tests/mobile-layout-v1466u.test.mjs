import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html'), css=read('src/v1466u-mobile-layout-repair.css');
test('V1466u: mobile layout loads with priority and preserves desktop isolation',()=>{
 assert.ok(html.includes('@layer ljr-mobile-repairs, ljr-mobile-shell, ljr-captured-design, ljr-reference-surfaces'));
 assert.match(html,/href="\.\/src\/v1466u-mobile-layout-repair\.css\?v=/);
 assert.match(css,/@media screen and \(max-width:1023px\)/);
 const rules=css.split('\n').filter(l=>l.trim().startsWith('html'));
 assert.ok(rules.length>=40);
 assert.ok(rules.every(l=>l.includes('.ljpc-header-free-desktop')&&l.includes('.lj-desktop')));
 for(const selector of ['.v64-form-grid>label','.v412-search-tools','.v27-teams-head','.v1004-pub-grid','.v160-matchday-bar','.v92-summary-grid'])assert.ok(css.includes(selector),selector);
 assert.doesNotMatch(css,/\.v17-tv-|\.bottom-nav|\.v16-tv-original-header/);
});

test('V1466v: neutral card layer suppresses both decorative layers and preserves paper',()=>{
 assert.match(html,/20261223-v1466w-summary-artwork/);
 assert.match(css,/\.ljr-design-edge\[aria-hidden="true"\]:not\(\[data-design-paper\],\[data-design-paper\] \*\)/);
 assert.match(css,/\.v63-feature-card:not\(\[data-design-paper\],\[data-design-paper\] \*\)::before/);
 assert.match(css,/--ljr-mobile-card-color-v1466v:1/);
 assert.ok(css.includes(':not(.v562-panel:has(.v562-sync-grid))'),'original Summary is excluded from neutral card paint');
});
