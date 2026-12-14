import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4186','--strictPort','--base=/App-liga-/'],{stdio:'inherit'});let browser;
try{for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4186/App-liga-/')).ok)break}catch{}await new Promise(r=>setTimeout(r,250))}await mkdir('pc-audit',{recursive:true});browser=await chromium.launch();for(const width of [691,980,1440]){const page=await browser.newPage({viewport:{width,height:900}});const url='http://127.0.0.1:4186/App-liga-/?mode=desktop#/';
// Mock only portrait delivery to verify UI behavior separately from the real URL audit.
await page.route('https://res.cloudinary.com/**/jugadores/**',route=>route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="navy"/></svg>'}));
await page.goto(url+'pc-scorers');await page.locator('#v26-surface .v26-scorers').waitFor({timeout:30000});const picker=page.locator('#v26-surface [data-v26-cat]');assert.equal(await picker.locator('option').count(),5);await picker.selectOption('4');assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-selected-category')),'4');
const portrait=page.locator('#v26-surface .v26-scorer-row img[data-v26-portrait]').first();
await portrait.waitFor({timeout:30000});
await portrait.scrollIntoViewIfNeeded();
await portrait.evaluate(async img=>{await img.decode();assertImage(img);function assertImage(el){if(!el.naturalWidth)throw Error('Portrait decode failed');}});
// Capture the parent before dispatch: a locator anchored to the removed image
// resolves to a different row (or no row) after the fallback replaces it.
const fallback=await portrait.evaluate(img=>{
 const row=img.parentElement;
 const initial=img.dataset.v26Portrait;
 img.dispatchEvent(new Event('error'));
 const placeholder=row.querySelector('.v26-initial');
 return {removed:!row.contains(img),text:placeholder?.textContent,initial,remaining:row.querySelectorAll('img[data-v26-portrait]').length};
});
assert.equal(fallback.removed,true,'Failed portrait must be removed');
assert.equal(fallback.remaining,0,'Failed portrait must not remain in the row');
assert.equal(fallback.text,fallback.initial,'Fallback must identify the same player');
await page.screenshot({path:'pc-audit/scorers-v26-'+width+'.png',fullPage:true});
await page.locator('[data-v26-open-menu]').click();await page.locator('#v26-global-menu[open]').waitFor();assert.equal(await page.locator('[data-v26-category-go]').count(),5);await page.locator('[data-v26-close]').click();assert.equal(await page.locator('#v26-global-menu[open]').count(),0);
assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-selected-category')),'4','category survives menu interaction and asynchronous rendering');
await page.goto(url+'pc-data?book=1');await page.locator('#v26-surface .v26-book').waitFor({timeout:30000});assert.equal(await page.locator('#v26-surface [data-v26-cat]').inputValue(),'4');assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-selected-category')),'4','category survives page reload');
await page.goto(url+'teams');const sel=page.locator('#ljpc-pc-history-hub [data-ljpc-h-panel="equipos"] [data-uh-category]');await sel.waitFor({timeout:30000});await sel.selectOption('2');assert.equal(await page.evaluate(()=>sessionStorage.getItem('ljpc-selected-category')),'2');await page.close();}}finally{await browser?.close();server.kill();}
