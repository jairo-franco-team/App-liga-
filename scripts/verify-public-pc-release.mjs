import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=process.argv[2]||'https://jairo-franco-team.github.io/App-liga-/';
const release='20261222-v1466t-tv-seamless-scroll';
async function load(url){
 let last;
 for(let i=0;i<4;i++){
  try{
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error(response.status+' '+url);
   return response;
  }catch(error){last=error;if(i<3)await new Promise(r=>setTimeout(r,2000));}
 }
 throw last;
}
const entry=new URL('pc-v8-loadfix1.html?mode=desktop&verify='+Date.now(),base);
const html=await (await load(entry)).text();
assert.ok(html.includes('content="'+release+'"'),'Public HTML must be the new release');
const files=[...new Set([...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["'](\.\/[^"'?#]+\.(?:js|mjs|css)(?:\?[^"']*)?)["']/gi)].map(m=>m[1]))];
assert.ok(files.length>30,'Expected full Web PC dependencies');
for(let i=0;i<files.length;i+=8)await Promise.all(files.slice(i,i+8).map(async file=>{
 const url=new URL(file,entry);
 const response=await load(url);
 const type=response.headers.get('content-type')||'';
 assert.ok(!type.includes('text/html'),'Incorrect HTML returned for code: '+file);
 if(/\.css(?:\?|$)/.test(file))assert.ok(type.includes('css'),'Incorrect stylesheet MIME: '+file+' '+type);
 else assert.ok(/javascript|ecmascript/.test(type),'Incorrect script MIME: '+file+' '+type);
 await response.body?.cancel();
}));
const fragment=await (await load(new URL('pc-home-native.html?release='+release,entry))).text();
assert.ok(fragment.includes('ljpc-reference-proportions')||fragment.includes('data-name="story ring"'),'Native editorial fragment missing');
console.log('Public release verified: '+files.length+' CSS/JS dependencies and native editorial home');
