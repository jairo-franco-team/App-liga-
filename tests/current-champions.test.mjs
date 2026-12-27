import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../public/data/current-champions.json',import.meta.url),'utf8'));
const js=readFileSync(new URL('../src/current-champions.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/current-champions.css',import.meta.url),'utf8');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const values=new Map();
const window={localStorage:{getItem:k=>values.get(k)},sessionStorage:{getItem:k=>values.get(k)}};
const document={readyState:'loading',addEventListener(){}};
vm.runInNewContext(js,{window,document,URL});
const api=window.LJR_CURRENT_CHAMPIONS;
test('Only official confirmed champion records; all five category choices',()=>{
 const normalized=api.normalise(data);
 assert.equal(normalized.size,2);assert.equal(normalized.get('3').team,'LINCES');assert.equal(normalized.get('4').team,'TAVERA FC');
 for(const pending of ['1','2','5'])assert.equal(normalized.has(pending),false);
 assert.equal(Object.keys(api.categories).length,5);
 for(const x of normalized.values()){assert.ok(x.poster.startsWith('https://www.juventinorosasliga.com/s/campeon/'));assert.ok(x.logo.endsWith('.webp'));assert.ok(x.description)}
});
test('Invalid or untrusted records are rejected',()=>{
 assert.equal(api.normalise({version:2,items:[]}),null);
 const record=data.items[0];for(const x of [{...record,poster:'javascript:alert(0)'},{...record,source:'https://other.invalid/'},{...record,logo:'../../unsafe'},{...record,categoryId:'99'}])assert.equal(api.normalise({version:1,items:[x]}).size,0);
});
test('Competition uses active category in desktop and mobile, homepage independently',()=>{
 values.set('ljpc-selected-category','4');values.set('v12-fixture-cat','5');values.set('ljr-champion-category','2');
 assert.equal(api.categoryFor('pc-fixtures',true),'4');assert.equal(api.categoryFor('competition',false),'5');assert.equal(api.categoryFor('home',true),'2');
});
test('Champion card uses its own local artwork and logo; no redirects, fixed header or footer changes',()=>{
 assert.match(js,/crest\.src=localUrl\(item\.logo\)/);assert.match(js,/logo\.src=localUrl\(item\.logo\)/);
 assert.doesNotMatch(js,/\.href=item\.(poster|source)|\.src=item\.poster|Ver publicación original|Consultar categoría en la liga/);
 assert.match(css,/object-fit:contain!important/);assert.match(css,/aspect-ratio:4\/3/);
 assert.match(css,/body\.lj-desktop > #ljr-current-champions/);assert.match(css,/order:9997!important/);
 assert.doesNotMatch(css,/position\s*:\s*(fixed|sticky)/);
 assert.equal((index.match(/src\/current-champions\.js\?/g)||[]).length,1);
});
