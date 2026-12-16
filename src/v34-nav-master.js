/* V34 — iconos exactos del ZIP del usuario + navegación inferior robusta. */
(function(){
'use strict';
const I={
home:{
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5607,9.9393C20.842,10.2206 21,10.6022 21,11V20.5C21,21.3284 20.3284,22 19.5,22H15C14.1715,22 13.5,21.3284 13.5,20.5V15H10.4999L10.5,20.5C10.5,21.3284 9.8284,22 9,22H4.5C3.6716,22 3,21.3284 3,20.5V11C3,10.6022 3.158,10.2206 3.4393,9.9393L10.9393,2.4393C11.5251,1.8535 12.4749,1.8535 13.0607,2.4393L20.5607,9.9393ZM8.9999,13.5H15V20.5H19.5V11L12,3.5L4.5,11V20.5H9L8.9999,13.5Z" fill="currentColor"/></svg>',
on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5607,9.9393C20.842,10.2206 21,10.6022 21,11V20.5C21,21.3284 20.3284,22 19.5,22H15.5C14.6716,22 14,21.3284 14,20.5V15H10.005V20.5C10.005,21.3284 9.3334,22 8.505,22H4.5C3.6716,22 3,21.3284 3,20.5V11C3,10.6022 3.158,10.2206 3.4393,9.9393L10.9393,2.4393C11.5251,1.8535 12.4749,1.8535 13.0607,2.4393L20.5607,9.9393Z" fill="currentColor"/></svg>'
},
competition:{
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M19,2H5C4.3688,2 4,2.3249 4,3V21.5C4,22.1751 4.3688,22.5 5,22.5H19C19.6312,22.5 20,22.1751 20,21.5V3C20,2.3249 19.6312,2 19,2ZM14.2,3.5V5.7043H9.8038V3.5H14.2ZM9.8038,21V18.8H14.2V21H9.8038ZM15.5,21V18.5C15.5,17.8959 15.1312,17.5 14.5,17.5H9.5C8.8688,17.5 8.5,17.8959 8.5,18.5V21H5.4969V12.9H9.29C9.623,14.1939 10.6021,15.05 12,15.05C13.3979,15.05 14.377,14.1939 14.71,12.9H18.5V21H15.5ZM14.71,11.6H18.5V3.5H15.5V6.0009C15.5,6.605 15.1312,7.0009 14.5,7.0009H9.5C8.8688,7.0009 8.5,6.605 8.5,6.0009V3.5H5.4969V11.6H9.29C9.623,10.3061 10.6021,9.45 12,9.45C13.3979,9.45 14.377,10.3061 14.71,11.6ZM13.5,12.25C13.5,13.0784 12.8284,13.75 12,13.75C11.1716,13.75 10.5,13.0784 10.5,12.25C10.5,11.4216 11.1716,10.75 12,10.75C12.8284,10.75 13.5,11.4216 13.5,12.25Z"/></svg>',
on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.5,4.5V2H9.5V4.5H14.5ZM8,2H5C4.3688,2 4,2.3249 4,3V11.5H9.3537C9.6803,10.346 10.7414,9.5005 12,9.5005C13.2586,9.5005 14.3197,10.346 14.6464,11.5H20V13H14.6466C14.3203,14.1545 13.2589,15.0005 12,15.0005C10.7411,15.0005 9.6797,14.1545 9.3534,13H4V21.5C4,22.1751 4.3688,22.5 5,22.5H8V19.5005C8,18.8964 8.3688,18.5005 9,18.5005H15.0015C15.6327,18.5005 16,18.8964 16,19.5005V22.5H19C19.6312,22.5 20,22.1751 20,21.5V3C20,2.3249 19.6312,2 19,2H16V5C16,5.6041 15.6312,6 15,6H9C8.3688,6 8,5.6041 8,5V2ZM14.4971,22.5V20.0005H9.5V22.5H14.4971ZM13.25,12.2505C13.25,12.9408 12.6904,13.5005 12,13.5005C11.3096,13.5005 10.75,12.9408 10.75,12.2505C10.75,11.5601 11.3096,11.0005 12,11.0005C12.6904,11.0005 13.25,11.5601 13.25,12.2505Z"/></svg>'
},
video:{
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.684,19C7.684,19.552 8.132,20 8.684,20H15.316C15.868,20 16.316,19.552 16.316,19V18.118H20.287C20.766,18.118 21.171,17.953 21.503,17.624C21.834,17.294 22,16.892 22,16.416V5.701C22,5.226 21.834,4.824 21.503,4.494C21.171,4.165 20.766,4 20.287,4H3.713C3.234,4 2.829,4.165 2.497,4.494C2.166,4.824 2,5.226 2,5.701V16.416C2,16.892 2.166,17.294 2.497,17.624C2.829,17.953 3.234,18.118 3.713,18.118H7.684V19ZM20.287,16.706H3.713C3.64,16.706 3.573,16.676 3.512,16.615C3.451,16.555 3.421,16.489 3.421,16.416V5.701C3.421,5.629 3.451,5.563 3.512,5.502C3.573,5.442 3.64,5.412 3.713,5.412H20.287C20.36,5.412 20.427,5.442 20.488,5.502C20.549,5.563 20.579,5.629 20.579,5.701V16.416C20.579,16.489 20.549,16.555 20.488,16.615C20.427,16.676 20.36,16.706 20.287,16.706ZM10.269,14.369L14.797,11.48C15.105,11.284 15.105,10.834 14.797,10.637L10.269,7.748C9.936,7.536 9.5,7.775 9.5,8.17V13.948C9.5,14.342 9.936,14.582 10.269,14.369Z" fill="currentColor"/></svg>',
on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.684,19V18.118H3.713C3.234,18.118 2.829,17.953 2.497,17.624C2.166,17.294 2,16.892 2,16.416V5.701C2,5.226 2.166,4.824 2.497,4.494C2.829,4.165 3.234,4 3.713,4H20.287C20.766,4 21.171,4.165 21.503,4.494C21.834,4.824 22,5.226 22,5.701V16.416C22,16.892 21.834,17.294 21.503,17.624C21.171,17.953 20.766,18.118 20.287,18.118H16.316V19C16.316,19.552 15.868,20 15.316,20H8.684C8.132,20 7.684,19.552 7.684,19ZM10.269,14.369L14.797,11.48C15.105,11.284 15.105,10.834 14.797,10.637L10.269,7.748C9.936,7.536 9.5,7.775 9.5,8.17V13.948C9.5,14.342 9.936,14.582 10.269,14.369Z" fill="currentColor"/></svg>'
},
fantasy:{
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21,11.0202C21,11.6381 20.4451,12.1081 19.8356,12.0066L18,11.7006V20.9961C18,21.5484 17.5523,21.9961 17,21.9961H7C6.4477,21.9961 6,21.5484 6,20.9961V11.7006L4.1644,12.0066C3.5549,12.1081 3,11.6381 3,11.0202V3.217L3.6838,2.9891C5.0796,2.5238 6.685,2.1734 9.5,1.9377C9.5,3.2711 10.6667,3.9377 12,3.9377C13.3333,3.9377 14.5,3.2711 14.5,1.9377C17.315,2.1734 18.9204,2.5238 20.3162,2.9891L21,3.217V11.0202ZM4.5,10.4299L7.5,9.9299V20.4961H16.5V9.9299L19.5,10.4299V4.2993L19.1246,4.2027C18.9508,4.158 18.7807,4.1072 18.5527,4.0338L18.1427,3.9004C17.4055,3.6632 16.8415,3.53 16.0564,3.4409L15.7253,3.4034L15.5632,3.6945C14.9601,4.7773 13.7136,5.4377 12,5.4377C10.2864,5.4377 9.0399,4.7773 8.4368,3.6945L8.2747,3.4034L7.9436,3.4409C7.1585,3.53 6.5945,3.6632 5.8573,3.9004L5.4473,4.0338C5.2193,4.1072 5.0492,4.158 4.8754,4.2027L4.5,4.2993V10.4299Z" fill="currentColor"/><path d="M13,7.5H15.5C15.5,8.1667 15.5,8.8334 15.5,9.5C15.5,10.0523 15.0523,10.5 14.5,10.5H14C13.4477,10.5 13,10.0523 13,9.5C13,8.8334 13,8.1667 13,7.5Z" fill="currentColor"/></svg>',
on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.8356,12.0066C20.4451,12.1081 21,11.6381 21,11.0202V3.217L20.3162,2.9891C18.9204,2.5238 17.315,2.1734 14.5,1.9377C14.5,3.2711 13.3333,3.9377 12,3.9377C10.6667,3.9377 9.5,3.2711 9.5,1.9377C6.685,2.1734 5.0796,2.5238 3.6838,2.9891L3,3.217V11.0202C3,11.6381 3.5549,12.1081 4.1644,12.0066L6,11.7006V21C6,21.5523 6.4477,22 7,22H17C17.5523,22 18,21.5523 18,21V11.7006L19.8356,12.0066ZM15.5,7.5H13V9.5C13,10.0523 13.4477,10.5 14,10.5H14.5C15.0523,10.5 15.5,10.0523 15.5,9.5V7.5Z" fill="currentColor"/></svg>'
},
more:{
off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.75,12C7.75,13.5188 6.5188,14.75 5,14.75C3.4812,14.75 2.25,13.5188 2.25,12C2.25,10.4812 3.4812,9.25 5,9.25C6.5188,9.25 7.75,10.4812 7.75,12ZM14.75,12C14.75,13.5188 13.5188,14.75 12,14.75C10.4812,14.75 9.25,13.5188 9.25,12C9.25,10.4812 10.4812,9.25 12,9.25C13.5188,9.25 14.75,10.4812 14.75,12ZM21.75,12C21.75,13.5188 20.5188,14.75 19,14.75C17.4812,14.75 16.25,13.5188 16.25,12C16.25,10.4812 17.4812,9.25 19,9.25C20.5188,9.25 21.75,10.4812 21.75,12ZM6.25,12C6.25,12.6904 5.6904,13.25 5,13.25C4.3096,13.25 3.75,12.6904 3.75,12C3.75,11.3096 4.3096,10.75 5,10.75C5.6904,10.75 6.25,11.3096 6.25,12ZM13.25,12C13.25,12.6904 12.6904,13.25 12,13.25C11.3096,13.25 10.75,12.6904 10.75,12C10.75,11.3096 11.3096,10.75 12,10.75C12.6904,10.75 13.25,11.3096 13.25,12ZM19,13.25C19.6904,13.25 20.25,12.6904 20.25,12C20.25,11.3096 19.6904,10.75 19,10.75C18.3096,10.75 17.75,11.3096 17.75,12C17.75,12.6904 18.3096,13.25 19,13.25Z" fill="currentColor"/></svg>',
on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.9985,14.4937C6.3784,14.4937 7.4971,13.375 7.4971,11.9951C7.4971,10.6152 6.3784,9.4966 4.9985,9.4966C3.6186,9.4966 2.5,10.6152 2.5,11.9951C2.5,13.375 3.6186,14.4937 4.9985,14.4937ZM12,14.4937C13.3799,14.4937 14.4985,13.375 14.4985,11.9951C14.4985,10.6152 13.3799,9.4966 12,9.4966C10.6201,9.4966 9.5015,10.6152 9.5015,11.9951C9.5015,13.375 10.6201,14.4937 12,14.4937ZM21.5,11.9951C21.5,13.375 20.3814,14.4937 19.0015,14.4937C17.6216,14.4937 16.5029,13.375 16.5029,11.9951C16.5029,10.6152 17.6216,9.4966 19.0015,9.4966C20.3814,9.4966 21.5,10.6152 21.5,11.9951Z" fill="currentColor"/></svg>'
}
};
// Share the same original vectors with the global navigation owner.
for(const route of Object.keys(I)){
 const vector=window.LJR_ICONS?.svg(route);if(!vector)continue;
 const holder=document.createElement('div');holder.innerHTML=vector;
 I[route].off=I[route].on=holder.innerHTML;
}
const labels={home:'INICIO',competition:'Competición',video:'Vídeo',fantasy:'Fantasy',more:'Más'};
const mobileLabels={...labels,home:'Inicio'};
const isMobileNav=()=>{const mode=new URLSearchParams(location.search).get('mode');const html=document.documentElement;return mode!=='desktop'&&!html.matches('.preview-desktop,.ljpc-forced-desktop,.ljpc-unified-pc,.ljpc-header-free-desktop')&&(mode==='mobile'||mode==='apk'||matchMedia('(max-width:1023px)').matches)};
const moreChildren=new Set(['more','predictor','quizArena','quiz','moreLess','moreLessHub','teams','teamDetail','players','playerDetail','scorers','stats','rankings','history','news','newsDetail','transfers','favorites','search','vote','notifications','privacy','profile','venues','club-store','safe-data','safe-performance','hospitality','following','moments']);
function route(){return location.hash.replace('#/','')||'home'}
function activeRoute(r){
  if(moreChildren.has(r))return 'more';
  if(r==='fantasyTeam'||r==='fantasyLeagues'||r==='fantasyAccess')return 'fantasy';
  if(r==='match')return 'competition';
  return r;
}
function paint(){
  const nav=document.querySelector('.bottom-nav');
  if(!nav)return;
  const current=route();
  const active=activeRoute(current);
  const mobile=isMobileNav();
  const upper=!mobile&&moreChildren.has(current)&&current!=='moments';
  nav.querySelectorAll('.nav-item[data-route]').forEach(btn=>{
    const r=btn.dataset.route;
    const on=r===active;
    btn.classList.toggle('active',on);
    btn.setAttribute('aria-current',on?'page':'false');
    const small=btn.querySelector('small');
    const label=mobile?mobileLabels[r]:(upper?labels[r]?.toLocaleUpperCase('es-MX'):labels[r]);
    if(small&&label&&small.textContent!==label)small.textContent=label;
    const icon=btn.querySelector('.nav-icon');
    if(icon&&I[r]&&icon.innerHTML!==I[r][on?'on':'off'])icon.innerHTML=I[r][on?'on':'off'];
    btn.style.pointerEvents='auto';
  });
  nav.style.pointerEvents='auto';
  const fixedProps=['display','position','top','bottom','left','right','transform','width','z-index'];
  if(current==='moments'){
    nav.style.setProperty('display','grid','important');
    nav.style.setProperty('position','fixed','important');
    nav.style.setProperty('top','auto','important');
    nav.style.setProperty('bottom','0','important');
    nav.style.setProperty('left','50%','important');
    nav.style.setProperty('right','auto','important');
    nav.style.setProperty('transform','translateX(-50%)','important');
    nav.style.setProperty('width','min(100%, 520px)','important');
    nav.style.setProperty('z-index','2147483000','important');
  }else{
    fixedProps.forEach(p=>nav.style.removeProperty(p));
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('.bottom-nav .nav-item[data-route]');
  if(!btn)return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const route=btn.dataset.route;
  if(route==='competition'&&window.LJR_MAIN_ROUTE?.go){
    window.LJR_MAIN_ROUTE.go('competition');
  }else{
    const next='#/'+route;
    if(location.hash!==next)location.hash=next;
    else if(window.LJR_MAIN_ROUTE?.go&&!String(route||'').startsWith('v4-'))window.LJR_MAIN_ROUTE.go(route,false);
  }
  paint();
},true);
window.addEventListener('hashchange',()=>setTimeout(paint,0));
document.addEventListener('DOMContentLoaded',paint,{once:true});
const nav=document.querySelector('.bottom-nav');
if(nav)new MutationObserver(paint).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
setTimeout(paint,0);
setTimeout(paint,250);
setTimeout(paint,900);
})();