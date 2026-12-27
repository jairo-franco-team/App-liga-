import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../src/v776-navigation.js',import.meta.url),'utf8');
function fixture(){
 const callbacks=new Map(), events=new Map(), storage=new Map();
 const screen={id:'screen',scrollTop:0,scrollLeft:0,scrollHeight:9000,clientHeight:700,scrollWidth:412,clientWidth:412,contains:()=>false};
 const document={body:{dataset:{appRoute:'competition'}},scrollingElement:{scrollTop:0},readyState:'complete',
  getElementById:id=>id==='screen'?screen:null,addEventListener(){}};
 const location={hash:'#/competition',pathname:'/',search:'?mode=apk'};
 const history={state:null,replaceState(value){this.state=value}};
 const localStorage={getItem:()=>null};
 const sessionStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
 const window={scrollY:0,scrollX:0,addEventListener:(type,fn)=>{events.set(type,fn)}};
 const context={window,document,location,history,sessionStorage,localStorage,MutationObserver:class{observe(){}},
   requestAnimationFrame:fn=>{callbacks.set(callbacks.size+1,fn);return callbacks.size},Element:class{}};
 vm.runInNewContext(source,context);
 return {screen,document,window,location,events,entries:()=>JSON.parse(storage.get('ljr-navigation-v924')).entries};
}
test('direct hash navigation captures outgoing scroll even before the scroll event',()=>{
 const x=fixture();
 x.screen.scrollTop=650;x.window.scrollY=215;
 x.location.hash='#/leagueData';x.events.get('hashchange')();
 const [entry]=x.entries();
 assert.equal(entry.url,'#/competition');
 assert.equal(entry.y,650);
 assert.equal(entry.windowY,215);
});
test('do not misidentify destination offsets as the outgoing route position',()=>{
 const x=fixture();
 x.screen.scrollTop=650;x.window.scrollY=215;
 x.window.LJR_NAVIGATION.remember();
 // Simulate another renderer having already mounted the destination.
 x.document.body.dataset.appRoute='leagueData';x.screen.scrollTop=6246;x.window.scrollY=1900;
 x.location.hash='#/leagueData';x.events.get('hashchange')();
 const [entry]=x.entries();
 assert.equal(entry.url,'#/competition');
 assert.equal(entry.y,650);
 assert.equal(entry.windowY,215);
});
