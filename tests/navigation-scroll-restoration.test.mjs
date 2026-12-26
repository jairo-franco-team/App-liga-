import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/v776-navigation.js',import.meta.url),'utf8');
function harness(){
 let now=0,seq=0,offset=0,mutation;
 const timers=new Map(),events=new Map(),storage=new Map();
 const schedule=(fn,ms=0)=>{const id=++seq;timers.set(id,{fn,at:now+ms});return id};
 const advance=ms=>{const end=now+ms;for(;;){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end};
 const on=(type,fn)=>events.set(type,[...(events.get(type)||[]),fn]);
 const fire=(type,event={type})=>(events.get(type)||[]).forEach(fn=>fn(event));
 function style(){const props=new Map();return{getPropertyValue:k=>props.get(k)?.value||'',getPropertyPriority:k=>props.get(k)?.priority||'',setProperty:(k,value,priority='')=>props.set(k,{value,priority}),removeProperty:k=>props.delete(k)}}
 const root={id:'screen',style:style(),scrollHeight:2000,clientHeight:700,scrollWidth:400,clientWidth:400,scrollLeft:0,get scrollTop(){return offset},set scrollTop(n){offset=Math.max(0,Math.min(n,this.scrollHeight-this.clientHeight))}};
 const docRoot={style:style(),scrollHeight:700,clientHeight:700,scrollTop:0};
 const location={hash:'#/competition',pathname:'/',search:'?mode=apk',href:'https://app.test/#/competition'};
 const window={scrollY:0,scrollX:0,addEventListener:on,dispatchEvent:e=>fire(e.type,e),scrollTo(a,b){this.scrollY=typeof a==='object'?a.top:b;this.scrollX=typeof a==='object'?a.left:a}};
 const document={body:{},getElementById:()=>root,querySelector:s=>s==='#screen'?root:null,addEventListener:on,readyState:'complete',scrollingElement:docRoot};
 const store={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const context={window,document,location,sessionStorage:store,localStorage:store,history:{replaceState(_,__,url){location.hash=url.slice(url.indexOf('#'))}},getComputedStyle:()=>({overflowY:'auto',overflowX:'auto'}),Date:{now:()=>now},requestAnimationFrame:fn=>schedule(fn,16),setTimeout:schedule,clearTimeout:id=>timers.delete(id),MutationObserver:class{constructor(fn){mutation=fn}observe(){}},Event:class{constructor(type){this.type=type}},HashChangeEvent:class{constructor(type){this.type=type}},Element:class{}};
 vm.runInNewContext(source,context);
 function go(hash){location.hash=hash;fire('hashchange');advance(20)}
 function back(){root.scrollTop=650;fire('scroll',{target:root});go('#/leagueData');window.LJR_NAVIGATION.back();advance(25);assert.equal(location.hash,'#/competition');assert.equal(root.scrollTop,650)}
 return {root,docRoot,go,back,fire,advance,mutate:()=>mutation(),timers};
}
test('late content shrink beyond three seconds restores the saved 650px instead of 547px',()=>{
 const h=harness();h.back();h.advance(3200);
 h.root.scrollHeight=1247;h.root.scrollTop=h.root.scrollTop;h.mutate();h.advance(200);assert.equal(h.root.scrollTop,547,'temporarily clamped by real content height');
 h.root.scrollHeight=2000;h.mutate();h.advance(200);assert.equal(h.root.scrollTop,650,'recover the exact saved offset when content is back');
 h.advance(2200);assert.equal(h.root.scrollTop,650);assert.equal(h.root.style.getPropertyValue('overflow-anchor'),'');assert.equal(h.timers.size,0);
});
test('user input cancels retries and restores prior anchor style',()=>{
 const h=harness();h.root.style.setProperty('overflow-anchor','auto','important');h.back();assert.equal(h.root.style.getPropertyValue('overflow-anchor'),'none');
 h.fire('pointerdown');h.root.scrollTop=222;h.fire('scroll',{target:h.root});h.mutate();h.advance(6000);
 assert.equal(h.root.scrollTop,222);assert.equal(h.root.style.getPropertyValue('overflow-anchor'),'auto');assert.equal(h.root.style.getPropertyPriority('overflow-anchor'),'important');assert.equal(h.timers.size,0);
});
test('new route cancels older restoration and is not pulled back',()=>{
 const h=harness();h.back();h.go('#/more');h.advance(9000);assert.equal(h.root.scrollTop,0);assert.equal(h.root.style.getPropertyValue('overflow-anchor'),'');assert.equal(h.timers.size,0);
});
test('permanently shorter content stops at its possible offset without artificial space',()=>{
 const h=harness();h.back();h.root.scrollHeight=1247;h.root.scrollTop=h.root.scrollTop;h.mutate();h.advance(9000);
 assert.equal(h.root.scrollTop,547);assert.equal(h.root.scrollHeight,1247);assert.equal(h.root.style.getPropertyValue('overflow-anchor'),'');assert.equal(h.timers.size,0);
});
