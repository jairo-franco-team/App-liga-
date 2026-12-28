import {Capacitor,registerPlugin} from '@capacitor/core';
window.LJR_ADMIN_BIOMETRIC=Capacitor.isNativePlatform()?registerPlugin('LigaBiometric'):null;

const adminRoutes=new Set(["publicationCenter","ligaControl","adminFut","jrControl","recruitment","refereeOffline","credentialBuilder","permissionBuilder","agendaBuilder","motionHub","suspensionTool","bracketBuilder","disciplineTool","scheduleChanges","cedulaBuilder","matchday","v38Alerts","v38Stats","v38Weekly"]);
const owner=()=>window.LJR_MEDIA?.admin?.owner===true;


function hasSavedAccess(){
 const media=window.LJR_MEDIA;
 if(media?.admin)return true;
 try{
   if(media?.hasSession?.())return true;
   if(media?.deviceRemembered?.())return true;
   return !!(localStorage.getItem('liga-media-session')||sessionStorage.getItem('liga-media-session'));
 }catch(_){return false}
}
function routeNow(route){
 if(window.LJR_MAIN_ROUTE?.go){window.LJR_MAIN_ROUTE.go(route);return}
 location.hash='#/'+route;
}
async function openAdminRoute(route){
 if(!route||!owner()||!adminRoutes.has(route))return false;
 routeNow(route);return true;
}

function update(){
 const allowed=owner();
 document.querySelectorAll('[data-route]').forEach(button=>{
  if(adminRoutes.has(button.dataset.route)){
    button.classList.toggle('v612-admin-only',true);
    button.classList.toggle('v612-admin-locked',!allowed);
    button.hidden=!allowed;
    button.disabled=!allowed;
    button.closest('.v734-tool-card')?.toggleAttribute('hidden',!allowed);
  }
 });
}
document.addEventListener('click',event=>{
 const entry=event.target.closest('[data-liga-tools]');
 if(entry){
   event.preventDefault();event.stopImmediatePropagation();
   const media=window.LJR_MEDIA;
   if(owner())media.openOwnerPanel?.();
   return;
 }
 const button=event.target.closest('[data-route]');
 const route=button?.dataset?.route;
 if(button&&adminRoutes.has(route)&&!owner()){
   event.preventDefault();event.stopImmediatePropagation();
 }
},true);

window.addEventListener('liga:admin',event=>{
 update();

 let pending='';
 try{pending=sessionStorage.getItem('ljr-admin-pending-route-v624')||''}catch(_){}
 if(owner()&&adminRoutes.has(pending)){
   try{sessionStorage.removeItem('ljr-admin-pending-route-v624')}catch(_){}
   setTimeout(()=>routeNow(pending),0);
   return;
 }
 window.LJR_MAIN_ROUTE?.render?.();
});
window.addEventListener('hashchange',()=>setTimeout(update,80));
const screen=document.querySelector('#screen');
if(screen)new MutationObserver(records=>{
 if(records.some(record=>Array.from(record.addedNodes).some(node=>node.nodeType===1&&(node.matches('[data-route]')||node.querySelector('[data-route]')))))update();
}).observe(screen,{childList:true,subtree:true});
update();
setTimeout(()=>{
 update();
 if(hasSavedAccess()&&!window.LJR_MEDIA?.admin)window.LJR_MEDIA?.restoreAdminSession?.().catch(()=>{});
},250);

window.LJR_ADMIN_ROUTE={routes:adminRoutes,open:openAdminRoute,hasSavedAccess};
