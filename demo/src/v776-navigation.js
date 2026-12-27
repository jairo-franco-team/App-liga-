/* V924: Restore the exact previous section, tab and scroll position on every back action. */
/* Keep the saved offset through late asynchronous layout changes, until settled or user input. */
(()=>{
'use strict';
if(window.__LJR_NAV_V924__)return;
window.__LJR_NAV_V924__=true;
const STORE='ljr-navigation-v924';
const screen=()=>document.getElementById('screen');
const route=()=>location.hash||'#/home';
const routeName=url=>String(url||'#/home').replace(/^#\/?/,'').split('?')[0]||'home';
const keys=['v62-category','v62-data-tab','v35-history-tab','v194-scorers-category','v40-category','v42-team-tab','v379-player-profile-tab','v412-search-mode','v412-search-player-cat','v66-player-cat','v66-player-team','v27-category','v27-search','v32-category','v33-category'];
const read=()=>{try{return JSON.parse(sessionStorage.getItem(STORE)||'null')}catch{return null}};
const esc=s=>window.CSS&&CSS.escape?CSS.escape(s):String(s).replace(/[^a-zA-Z0-9_-]/g,'\\$&');
const scrolledNodes=new Set();
function pathFor(el){
 if(el.id)return '#'+esc(el.id);
 if(el.dataset.scrollKey)return '[data-scroll-key="'+esc(el.dataset.scrollKey)+'"]';
 const parts=[];let node=el;
 while(node&&node.nodeType===1&&node!==document.body&&parts.length<11){
  if(node.id){parts.unshift('#'+esc(node.id));break}
  let nth=1,s=node;while((s=s.previousElementSibling))if(s.tagName===node.tagName)nth++;
  parts.unshift(node.tagName.toLowerCase()+':nth-of-type('+nth+')');
  node=node.parentElement;
 }
 return parts.join(' > ');
}
function surfaces(){
 const root=screen();if(!root)return [];
 // Scroll events already identify nested scroll surfaces. Measuring every
 // descendant here forced layout for the entire roster on every navigation.
 return [root,...scrolledNodes].filter(el=>{
  if(el!==root&&!root.contains?.(el)){scrolledNodes.delete(el);return false}
  if(el.scrollHeight<=el.clientHeight+3&&el.scrollWidth<=el.clientWidth+3)return false;
  if(el===root)return true;
  const s=getComputedStyle(el);
  return /(auto|scroll|overlay)/.test(s.overflowY+' '+s.overflowX)||el.scrollTop>0||el.scrollLeft>0;
 }).slice(0,50);
}
function viewState(){
 const state=window.LJR_MAIN_ROUTE?.state;
 return {
  lists:window.LJR_MOBILE_LISTS?.snapshot?.(),
  settings:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),
  main:state?{competitionTab:state.competitionTab,historyTab:state.historyTab,statsTab:state.statsTab,
   newsFilter:state.newsFilter,searchQuery:state.searchQuery,selectedMatch:state.selectedMatch,selectedNews:state.selectedNews,selectedTeam:state.selectedTeam,selectedPlayer:state.selectedPlayer}:null
 };
}
function capture(){
 const root=screen();
 return {
  url:route(),y:root?.scrollTop||0,x:root?.scrollLeft||0,
  windowY:Math.max(0,window.scrollY||document.scrollingElement?.scrollTop||0),
  windowX:window.scrollX||0,
  surfaces:surfaces().map(el=>({selector:pathFor(el),y:el.scrollTop,x:el.scrollLeft})).filter(p=>p.selector),
  ...viewState()
 };
}
const blank=url=>({url,y:0,x:0,windowY:0,windowX:0,surfaces:[]});
const old=read();
const RESTORE_MIN_MS=5000,RESTORE_MAX_MS=8000,RESTORE_QUIET_MS=400;
let entries=Array.isArray(old?.entries)&&old.url===route()?old.entries:[],
    future=Array.isArray(old?.future)&&old.url===route()?old.future:[],
    active=blank(route()),restoring=null,pending=null,restoreToken=0,direction='forward';
function save(){
 try{sessionStorage.setItem(STORE,JSON.stringify({url:active.url,entries:entries.slice(-60),future:future.slice(-30)}))}catch(_){}
 // Tag only the mounted entry. New hashes get their own browser entry; app back
 // can then traverse it instead of replacing it with a duplicate prior page.
 if(route()===active.url&&history.state?.ljrNavigationUrl!==active.url){
  try{history.replaceState({...history.state,ljrNavigationUrl:active.url},'',location.pathname+location.search+active.url)}catch(_){}
 }
}
try{history.scrollRestoration='manual'}catch(_){}
function remember(){if(!restoring&&route()===active.url)active=capture()}
function track(event){
 if(restoring||route()!==active.url)return;
 // Offsets must be synchronous: a hash swap can happen before a debounce fires.
 const root=screen();active.y=root?.scrollTop||0;active.x=root?.scrollLeft||0;
 active.windowY=Math.max(0,window.scrollY||document.scrollingElement?.scrollTop||0);active.windowX=window.scrollX||0;
 const target=event?.target;
 if(target?.nodeType===1&&target!==root&&root?.contains?.(target)){
  scrolledNodes.add(target);
  const selector=pathFor(target);const item={selector,y:target.scrollTop||0,x:target.scrollLeft||0};
  active.surfaces=(active.surfaces||[]).filter(p=>p.selector!==selector);active.surfaces.push(item);
 }
}
function holdAnchor(el){
 if(!restoring||!el?.style||restoring.anchors.has(el))return;
 const style=el.style;
 restoring.anchors.set(el,{value:style.getPropertyValue('overflow-anchor'),priority:style.getPropertyPriority('overflow-anchor')});
 // During restoration a late render must not shift the saved offset via browser scroll anchoring.
 style.setProperty('overflow-anchor','none');
}
function endRestore(){
 if(!restoring)return;
 const current=restoring;restoring=null;++restoreToken;
 if(current.timer)clearTimeout(current.timer);
 for(const [el,{value,priority}] of current.anchors){
  if(el.style.getPropertyValue('overflow-anchor')!=='none')continue;
  if(value)el.style.setProperty('overflow-anchor',value,priority);
  else el.style.removeProperty('overflow-anchor');
 }
}
function apply(entry){
 if(!entry||route()!==entry.url)return;
 const el=screen();holdAnchor(el);holdAnchor(document.scrollingElement);
 if(el){if(el.scrollTop!==(entry.y||0))el.scrollTop=entry.y||0;if(el.scrollLeft!==(entry.x||0))el.scrollLeft=entry.x||0}
 for(const item of entry.surfaces||[]){
  let target;try{target=document.querySelector(item.selector)}catch(_){continue}
  if(target&&target!==el){holdAnchor(target);if(target.scrollTop!==(item.y||0))target.scrollTop=item.y||0;if(target.scrollLeft!==(item.x||0))target.scrollLeft=item.x||0}
 }
 const y=Math.max(0,entry.windowY??entry.y??0),x=entry.windowX||0;
 if(Math.abs(window.scrollY-y)>0.5||Math.abs(window.scrollX-x)>0.5)window.scrollTo({top:y,left:x,behavior:'instant'});
}
function cancelRestore(){if(restoring){endRestore();remember()}}
function restore(entry){
 if(restoring)endRestore();
 const now=Date.now();
 restoring={entry,started:now,changed:now,layout:'',anchors:new Map(),timer:0};pending=null;
 const token=++restoreToken;
 for(const [key,value] of Object.entries(entry.settings||{})){
  if(value===null||value===undefined)localStorage.removeItem(key);
  else localStorage.setItem(key,value);
 }
 window.LJR_MOBILE_LISTS?.restore?.(entry.lists);
 if(entry.main&&window.LJR_MAIN_ROUTE?.state)Object.assign(window.LJR_MAIN_ROUTE.state,entry.main);
 const attempt=()=>{
  if(!restoring||token!==restoreToken||route()!==entry.url)return;
  const current=restoring,el=screen(),doc=document.scrollingElement,time=Date.now();
  const layout=[el?.scrollHeight,el?.clientHeight,el?.scrollWidth,el?.clientWidth,doc?.scrollHeight,doc?.clientHeight].join(':');
  if(layout!==current.layout){current.layout=layout;current.changed=time}
  apply(entry);
  const exact=(!el||Math.abs(el.scrollTop-(entry.y||0))<2)&&Math.abs(window.scrollY-Math.max(0,entry.windowY??entry.y??0))<2;
  const elapsed=time-current.started;
  // Keep retrying past a temporarily exact match: deferred renderers or loading
  // media can clamp or shift the offset after the first successful restoration.
  // A genuinely shorter route is left at its reachable offset; never add blank space.
  if(elapsed>=RESTORE_MAX_MS||(elapsed>=RESTORE_MIN_MS&&exact&&time-current.changed>=RESTORE_QUIET_MS)){
   endRestore();active=capture();save();return;
  }
  current.timer=setTimeout(attempt,elapsed<700?80:180);
 };
 requestAnimationFrame(attempt);
}
function leaving(page,push=true){
 const destination='#/'+String(page).replace(/^#?\//,'');
 if(destination===route()||destination===active.url)return;
 if(restoring)cancelRestore();
 remember();
 direction='forward';
 if(push){entries.push(active);entries=entries.slice(-60);future=[]}
 active=blank(destination);pending=destination;save();
}
function changed(url){
 if(url===active.url){if(restoring)apply(restoring.entry);return}
 // A direct hash change may be dispatched before the queued scroll event.
 // Sample the outgoing DOM only while it is still mounted; never record the
 // new route's offset as the previous route's position.
 if(!restoring&&document.body?.dataset?.appRoute===routeName(active.url)){
  const outgoingUrl=active.url;active={...capture(),url:outgoingUrl};
 }else Object.assign(active,viewState());
 if(restoring)cancelRestore();
 if(pending===url){active=blank(url);return}
 if(entries.length&&entries[entries.length-1].url===url){
  direction='back';future.push(active);active=entries.pop();restore(active);
 }else if(future.length&&future[future.length-1].url===url){
  direction='forward';entries.push(active);active=future.pop();restore(active);
 }else{
  direction='forward';entries.push(active);entries=entries.slice(-60);future=[];
  active=blank(url);pending=url;
 }
 save();
}
function rendered(){
 const url=route();
 if(url!==active.url&&!pending)changed(url);
 if(restoring&&restoring.entry.url===url){apply(restoring.entry);return}
 if(pending===url){
  pending=null;
  const el=screen();if(el){el.scrollTop=0;el.scrollLeft=0}
  window.scrollTo(0,0);
  active=capture();save();
 }
}
function back(){
 window.LJR_VISUAL_STABILITY?.begin?.(entries.at(-1)?.url||'#/home');
 remember();
 if(restoring)cancelRestore();
 const mobile=!location.search.includes('mode=desktop')&&(location.search.includes('mode=apk')||window.matchMedia?.('(max-width: 760px)').matches);
 if(mobile&&entries.length&&history.state?.ljrNavigationUrl===active.url&&typeof history.back==='function'&&history.length>1){
  direction='back';history.back();return;
 }
 const entry=entries.pop();
 if(!entry){
  if(route()!=='#/home')window.LJR_MAIN_ROUTE?.go?.('home',false);
  return;
 }
 direction='back';future.push(active);active=entry;
 const oldUrl=location.href;
 // Never add a new browser history entry when pressing the app's back arrow.
 history.replaceState(history.state,'',location.pathname+location.search+entry.url);
 restore(entry);
 if(window.LJR_MAIN_ROUTE?.go)window.LJR_MAIN_ROUTE.go(entry.url.replace(/^#\//,''),false);
 else if(window.LJR_MAIN_ROUTE?.render){
  window.LJR_MAIN_ROUTE.state.route=entry.url.replace(/^#\//,'').split('?')[0];
  window.LJR_MAIN_ROUTE.render();
 }
 try{window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:oldUrl,newURL:location.href}))}
 catch(_){window.dispatchEvent(new Event('hashchange'))}
 save();
}
document.addEventListener('click',e=>{
 if(!(e.target instanceof Element))return;
 const b=e.target.closest('button,a');if(!b)return;
 if(b.matches('[data-v589-back]')||b.closest('[role="dialog"],.liga-media-modal,.v431-drawer,.modal,.v105-modal,.v28-sheet-layer'))return;
 const label=(b.getAttribute('aria-label')||b.textContent||'').trim();
 if(b.id==='backButton'||b.matches('.v35-back,.v46-back,.v27-back,.v41-back,.v26-moments-sticky-back,.v569-back,.v31-back,[data-v446-notices-back]')||/^(Volver|Regresar|Atrás)(\s|$)/i.test(label)){
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();back();
 }else remember();
},true);
window.addEventListener('hashchange',()=>{changed(route());requestAnimationFrame(rendered)});
window.addEventListener('popstate',()=>requestAnimationFrame(()=>{changed(route());rendered()}));
window.addEventListener('pageshow',()=>requestAnimationFrame(()=>{changed(route());rendered()}));
window.addEventListener('scroll',track,{passive:true,capture:true});
document.addEventListener('scroll',track,{passive:true,capture:true});
for(const kind of ['wheel','touchstart','pointerdown','keydown']){
 document.addEventListener(kind,()=>{if(restoring)cancelRestore()},{passive:true,capture:true});
}
let observerFrame=0;
const observer=new MutationObserver(()=>{
 if(restoring){
  restoring.changed=Date.now();
  if(!observerFrame)observerFrame=requestAnimationFrame(()=>{
   observerFrame=0;if(restoring)apply(restoring.entry);
  });
 }
});
const watch=()=>{if(screen())observer.observe(screen(),{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch,{once:true});else watch();
window.addEventListener('beforeunload',()=>{remember();save()});
window.LJR_NAVIGATION={leaving,rendered,back,remember,direction:()=>direction,isRestoring:()=>Boolean(restoring)};
// Web fallback for either inward edge swipe. Horizontal rails, games' card
// gestures and form controls retain their own gestures away from the edges.
let edgeStart=null;
document.addEventListener('touchstart',event=>{
 const mobile=!location.search.includes('mode=desktop')&&(location.search.includes('mode=apk')||window.matchMedia?.('(max-width:1023px)').matches);
 const touch=event.touches?.[0];
 if(!mobile||event.touches?.length!==1||!touch||event.target?.closest?.('input,textarea,select,[role="dialog"],.modal,.liga-media-modal')){edgeStart=null;return}
 const width=window.innerWidth||0;
 edgeStart=touch.clientX<=22?{x:touch.clientX,y:touch.clientY,side:1}:touch.clientX>=width-22?{x:touch.clientX,y:touch.clientY,side:-1}:null;
},{passive:true});
document.addEventListener('touchend',event=>{
 const start=edgeStart;edgeStart=null;const touch=event.changedTouches?.[0];
 if(!start||!touch)return;
 const dx=(touch.clientX-start.x)*start.side,dy=Math.abs(touch.clientY-start.y);
 if(dx>=80&&dy<45&&dx>dy*2){window.LJR_APP_BACK?window.LJR_APP_BACK():back()}
},{passive:true});
document.addEventListener('touchcancel',()=>{edgeStart=null},{passive:true});
})();

