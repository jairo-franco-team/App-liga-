/* PC footer-only gap + Contextual APK-to-PC Section Subnavigation (sin amontonar todo en Más
   y sin mostrar herramientas de modificación en vistas públicas).
   No visual or behavioral change in ?mode=mobile / ?mode=apk. */
(function(){
'use strict';
if(window.__LJPC_FOOTER_FLOW_20261012__)return;
window.__LJPC_FOOTER_FLOW_20261012__=true;
const mode=()=>new URLSearchParams(location.search).get('mode')||'';
const route=()=>{const [r,q='']=String(location.hash||'').replace(/^#\/?/,'').split('?');return r==='pc-standings'&&new URLSearchParams(q).get('simulator')==='1'?'pc-simulator':r||'home';};
const pc=()=>!['mobile','apk'].includes(mode())&&
  document.documentElement.classList.contains('ljpc-unified-pc')&&
  document.body?.classList.contains('lj-desktop');
let queued=false,watching=false,ro=null;

/* Sub-navegación contextual por sección (igual que el orden de APK / navegador móvil,
   sin herramientas de modificación/administración): cada sección tiene únicamente
   las sub-secciones que le corresponden. */
const SECTION_SUBNAVS={
 partidos:{
  label:'PARTIDOS Y JORNADA',
  routes:['pc-fixtures','competition','match','matchCenter','v4-matchcenter','matchday','pc-calendar','venues','weatherFields','v38Weather','motionHub','v38Weekly'],
  items:[
   ['⚽','Partidos y resultados','pc-fixtures'],
   ['🔴','Match Center en vivo','v4-matchcenter'],
   ['📋','Match Day','matchday'],
   ['📆','Calendario mensual','pc-calendar'],
   ['📍','Dónde se juega (Sedes)','venues'],
   ['⛅','Clima y canchas','weatherFields'],
   ['🎬','Jornada animada','motionHub'],
   ['🗞️','Reporte semanal','v38Weekly']
  ]
 },
 clasificacion:{
  label:'CLASIFICACIÓN Y TABLAS',
  routes:['pc-standings','standings','positions','tableExport','discipline'],
  items:[
   ['📊','Tabla de posiciones','pc-standings'],
   ['🥅','Tabla de goleo','pc-scorers'],
   ['⚖️','Comparar clubes','pc-team-compare'],
   ['📥','Exportar tabla PNG/CSV','tableExport'],
   ['🟨','Disciplina y tarjetas','discipline'],
   ['🏆','Cuadro de liguilla','bracketBuilder']
  ]
 },
 sorteos:{
  label:'SORTEOS Y LIGUILLA',
  routes:['pc-draws','draws','pc-bracket','bracket','bracketBuilder','tactics'],
  items:[
   ['🏆','Sorteos oficiales','pc-draws'],
   ['🧩','Cuadro de liguilla','bracketBuilder'],
   ['📐','Pizarra táctica 2D','tactics'],
   ['📊','Clasificación','pc-standings']
  ]
 },
 ligatv:{
  label:'LIGA TV Y MULTIMEDIA',
  routes:['video','moments'],
  items:[
   ['📺','Liga TV','video'],
   ['🎬','Momentos y galería','moments'],
   ['🎥','Jornada animada','motionHub'],
   ['🏛️','Vídeos históricos','history']
  ]
 },
 gaming:{
  label:'GAMING Y PRONÓSTICOS',
  routes:['fantasy','fantasyTeam','fantasyLeagues','quiniela','predictor','predictorSix','gaming','quizArena','quiz','moreLess','moreLessHub','moreLessGallery','vote'],
  items:[
   ['🔮','Pronostica Seis','predictorSix'],
   ['🎮','Fantasy Football','fantasy'],
   ['🎯','Quiniela','quiniela'],
   ['🧩','Bracket Liguilla','bracketBuilder'],
   ['🧠','Quiz Arena','quizArena'],
   ['⚖️','Más o menos','moreLess'],
   ['⭐','Jugador de la semana','vote']
  ]
 },
 datos:{
  label:'DATOS, PLANTILLAS Y ESTADÍSTICAS',
  routes:['safe-data','pc-data','pc-scorers','scorers','stats','v38Stats','rankings','players','pc-team-compare','playerCompare','safe-performance'],
  items:[
   ['📈','Estadísticas de clubes','pc-data'],
   ['🏃','Jugadores y plantillas','players'],
   ['🥅','Máximos goleadores','pc-scorers'],
   ['⚖️','Comparar clubes','pc-team-compare'],
   ['👥','Comparar jugadores','playerCompare'],
   ['⚡','Performance Zone','safe-performance'],
   ['🏛️','Récords históricos','history']
  ]
 },
 mas:{
  label:'MÁS · COMUNIDAD E INFORMACIÓN',
  routes:['pc-tools','more','rulebook','pc-notifications','search','club-store','ligaQR','appInstall'],
  items:[
   ['✨','Resumen Más','pc-tools'],
   ['🏛️','Historia y palmarés','history'],
   ['🛡️','Equipos','teams'],
   ['📰','Noticias','news'],
   ['📖','Reglamento oficial','rulebook'],
   ['📍','Sedes y campos','venues'],
   ['⛅','Clima en canchas','weatherFields'],
   ['🔍','Buscador general','search'],
   ['🔔','Notificaciones','pc-notifications'],
   ['🛍️','Tienda de clubes','club-store'],
   ['📲','Descargar App / QR','ligaQR']
  ]
 }
};

const CORE_RULES=`
/* ==========================================================================
   Liga Juventino Rosas Master Desktop Scale, White Login & Anti-Overlap
   ========================================================================== */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header{
  display:block!important;visibility:visible!important;opacity:1!important;
  width:100%!important;max-width:none!important;background:#0a1061!important;z-index:1800!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header::before{
  content:"Liga Juventino Rosas  ▾"!important;display:flex!important;align-items:center!important;
  justify-content:flex-start!important;height:38px!important;min-height:38px!important;
  padding:0 max(20px,calc((100% - 1392px)/2))!important;background:#000000!important;
  color:#ffffff!important;font:700 13.5px/1 Inter,system-ui,sans-serif!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-nav{
  background:linear-gradient(90deg,#0438f0 0%,#03229c 55%,#010e54 100%)!important;
  border-bottom:1px solid rgba(255,255,255,.14)!important;min-height:82px!important;height:82px!important;
  display:flex!important;align-items:center!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-nav > .ljpc-u-wrap{
  display:flex!important;flex-direction:row!important;align-items:center!important;
  justify-content:flex-start!important;width:min(1392px,calc(100% - 40px))!important;
  max-width:1392px!important;height:82px!important;min-height:82px!important;
  padding:0!important;margin:0 auto!important;gap:32px!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-brand{
  display:inline-flex!important;align-items:center!important;gap:12px!important;
  flex:0 0 auto!important;padding:0!important;margin:0!important;border:0!important;background:transparent!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-brand img{
  width:48px!important;height:48px!important;min-width:48px!important;object-fit:contain!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-brand span{
  font:900 12px/1.08 Inter,system-ui,sans-serif!important;letter-spacing:.05em!important;color:#ffffff!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links{
  display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;
  align-items:center!important;justify-content:flex-start!important;flex:1 1 auto!important;
  gap:22px!important;min-width:0!important;overflow-x:auto!important;overflow-y:visible!important;
  scrollbar-width:none!important;padding:0 12px 0 0!important;margin:0!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links::-webkit-scrollbar{display:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > details{
  flex:0 0 auto!important;width:auto!important;max-width:none!important;margin:0!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > details > summary{
  display:inline-flex!important;align-items:center!important;justify-content:center!important;
  gap:7px!important;width:auto!important;height:40px!important;min-height:40px!important;
  padding:0 20px!important;border-radius:9999px!important;border:0!important;
  background:transparent!important;color:#ffffff!important;
  font:600 16px/1.1 Inter,system-ui,sans-serif!important;white-space:nowrap!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button:hover,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > details > summary:hover{
  background:rgba(255,255,255,.15)!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button.active,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > details > summary.active{
  background:#00e5ff!important;color:#040836!important;font-weight:800!important;
  height:40px!important;min-height:40px!important;padding:0 22px!important;border-radius:9999px!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-login{
  position:absolute!important;top:0!important;right:max(20px,calc((100% - 1392px)/2))!important;
  height:38px!important;min-height:38px!important;padding:0 8px!important;
  border:0!important;background:transparent!important;color:#ffffff!important;
  font:600 13.5px/1 Inter,system-ui,sans-serif!important;display:inline-flex!important;
  align-items:center!important;gap:6px!important;z-index:1810!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header details[data-ljpc-u-group="Más"] > .ljpc-u-dropdown,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header details[data-ljpc-u-group="Datos"] > .ljpc-u-dropdown,
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header details[data-ljpc-u-group="Gaming"] > .ljpc-u-dropdown{
  width:270px!important;max-height:78vh!important;overflow-y:auto!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header details > .ljpc-u-dropdown > button{
  display:flex!important;align-items:center!important;justify-content:space-between!important;
  min-height:42px!important;padding:9px 16px!important;font:650 14px/1.25 Inter,sans-serif!important;
  color:#ffffff!important;visibility:visible!important;opacity:1!important;
}
html.ljpc-unified-pc body.lj-desktop:not([data-app-route="home"]) #ljpc-unified-pc-header .ljpc-u-scorebar,
html.ljpc18-active body.lj-desktop #ljpc-unified-pc-header .ljpc-u-scorebar{
  display:none!important;
}
html.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen .u18fx-utility,
html.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen .u18fx-nav{
  display:none!important;
}

/* Sub-barra contextual por sección (#ljpc-contextual-sec-bar): cada apartado muestra solo sus sub-secciones */
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar{
  width:100%!important;background:#060e42!important;
  border-bottom:1px solid rgba(255,255,255,.14)!important;padding:10px 0!important;z-index:1720!important;
  font-family:Inter,system-ui,sans-serif!important;position:relative!important;clear:both!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar .ljpc-ctx-inner{
  width:min(1392px,calc(100% - 40px))!important;max-width:1392px!important;margin:0 auto!important;
  display:flex!important;align-items:center!important;justify-content:flex-start!important;
  flex-wrap:wrap!important;gap:8px 10px!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar .ljpc-ctx-kicker{
  color:#00e5ff!important;font:800 11.5px/1.1 Inter,sans-serif!important;letter-spacing:.08em!important;
  text-transform:uppercase!important;margin-right:6px!important;white-space:nowrap!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar button{
  appearance:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;
  gap:6px!important;min-height:36px!important;height:36px!important;padding:0 15px!important;
  border-radius:999px!important;border:1px solid rgba(255,255,255,.18)!important;
  background:rgba(255,255,255,.06)!important;color:#ffffff!important;-webkit-text-fill-color:#ffffff!important;
  font:650 13.5px/1.1 Inter,sans-serif!important;cursor:pointer!important;white-space:nowrap!important;
  transition:background .15s,border-color .15s,color .15s!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar button:hover{
  background:rgba(255,255,255,.16)!important;border-color:#00e5ff!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-contextual-sec-bar button.is-active{
  background:#00e5ff!important;color:#040836!important;-webkit-text-fill-color:#040836!important;
  border-color:#00e5ff!important;font-weight:800!important;
}

/* En #/pc-tools y #/more (Más), ocultar los bloques duplicados que se apilaban debajo (.ds-tools-grid, .ljpc-toolhub, #v105-bottom) */
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen :is(.ds-pagehead,.ds-tools-grid,.ljpc-toolhub[data-pc-tools-hub],.ljpc-mas-original,#v105-bottom){
  display:none!important;
}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen :is(.ds-page,.ds-content,.ds-wrap){
  background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0 auto!important;
  width:min(1392px,calc(100% - 40px))!important;max-width:1392px!important;
}

/* ==========================================================================
   INICIAR SESIÓN Y MI CUENTA EN MODO PC — DISEÑO BLANCO OFICIAL (CAPTURA 2)
   ========================================================================== */
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen{
  --ljr1420-page:#f4f6fb!important;
  --ljr1420-panel:#ffffff!important;
  --ljr1420-card:#ffffff!important;
  --ljr1420-field:#ffffff!important;
  --ljr1420-line:#dce3f0!important;
  --ljr1420-ink:#070e3d!important;
  --ljr1420-muted:#475467!important;
  --ljr1420-cyan:#0438f0!important;
  --ljr1420-canvas:none!important;
  background:#f4f6fb!important;background-color:#f4f6fb!important;background-image:none!important;
  color:#070e3d!important;-webkit-text-fill-color:#070e3d!important;color-scheme:light!important;
  padding:28px 0 48px!important;min-height:calc(100vh - 180px)!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-page,
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-page.ljr-uefa-guest{
  width:min(calc(100% - 40px),760px)!important;max-width:760px!important;
  margin:20px auto 36px!important;padding:32px 38px!important;
  background:#ffffff!important;background-color:#ffffff!important;background-image:none!important;
  color:#070e3d!important;-webkit-text-fill-color:#070e3d!important;
  border:1px solid #dce3f0!important;border-radius:18px!important;
  box-shadow:0 16px 40px rgba(7,14,61,.08)!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-page :is(h1,h2,h3,h4,b,strong,label,span){
  color:#070e3d!important;-webkit-text-fill-color:#070e3d!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-page :is(p,small){
  color:#475467!important;-webkit-text-fill-color:#475467!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-card{
  background:#f8faff!important;background-color:#f8faff!important;background-image:none!important;
  border:1px solid #dce3f0!important;border-radius:14px!important;padding:26px 30px!important;
  color:#070e3d!important;-webkit-text-fill-color:#070e3d!important;box-shadow:0 4px 14px rgba(7,14,61,.04)!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen :is(input:not([type=checkbox]):not([type=radio]),select,textarea){
  background:#ffffff!important;background-color:#ffffff!important;background-image:none!important;
  color:#070e3d!important;-webkit-text-fill-color:#070e3d!important;color-scheme:light!important;
  border:1.5px solid #cbd5e1!important;border-radius:10px!important;min-height:48px!important;padding:12px 16px!important;font-size:15.5px!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-primary,
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-primary *{
  background:#0438f0!important;background-color:#0438f0!important;background-image:none!important;
  color:#ffffff!important;-webkit-text-fill-color:#ffffff!important;border:1px solid #0438f0!important;
  border-radius:10px!important;min-height:48px!important;font-size:15.5px!important;font-weight:800!important;
}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-secondary,
html.ljpc-unified-pc body.lj-desktop:is([data-app-route^="account"],[data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen .v569-secondary *{
  background:#ffffff!important;background-color:#ffffff!important;background-image:none!important;
  color:#0438f0!important;-webkit-text-fill-color:#0438f0!important;border:1.5px solid #0438f0!important;
  border-radius:10px!important;min-height:46px!important;font-size:14.5px!important;font-weight:750!important;
}

/* ==========================================================================
   CORRECCIÓN GLOBAL ANTI-SOLAPAMIENTO Y PORTADA UEFA COMPLETA EN INICIO (1392PX)
   ========================================================================== */
html.ljpc-unified-pc body.lj-desktop:not([data-app-route="home"]) #screen#screen{
  display:flex!important;flex-direction:column!important;align-items:stretch!important;
  justify-content:flex-start!important;gap:20px!important;height:auto!important;
  min-height:0!important;max-height:none!important;overflow:visible!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen > :not(#ljpc-exact-html-home){
  position:relative!important;inset:auto!important;transform:none!important;
  float:none!important;clear:both!important;flex:0 0 auto!important;
  grid-column:auto!important;grid-row:auto!important;
  height:auto!important;min-height:0!important;max-height:none!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen > #ljpc-exact-html-home{
  grid-column:1/-1!important;
  width:100%!important;
  min-height:0!important;max-height:none!important;flex:0 0 auto!important;align-self:stretch!important;
  display:block!important;
  visibility:visible!important;
  opacity:1!important;
  border:0!important;
  outline:0!important;
  box-shadow:none!important;
  background:#040c1c!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen > :is(.v114-upcoming-slot,#safeHomeExtra,#v100-home-extra,#v105-bottom),
html.ljpc-unified-pc body.lj-desktop #screen#screen :is(.u18-bound,.ds-wrap,.ljpc-mas-uefa,.ljpc-toolhub,#ljpc-fantasy-uefa,#ljpc-six-ui .p6-bound,.v60-tool-page,.v726-tools-page,.v562-page,.v562-page[data-v563-control],.v28-match,.v26-moments-page,.v412-search-page,.v66-directory,.v38-page,.v635-page){
  width:min(1392px,calc(100% - 40px))!important;max-width:1392px!important;margin-inline:auto!important;
  position:relative!important;clear:both!important;height:auto!important;max-height:none!important;
}

/* Tarjetas en Más (.ljpc-mas-tile, .ljpc-mas-about) y tarjetas de herramientas sin encimarse */
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljpc-mas-tiles,
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljpc-mas-about-grid{
  display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:16px!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen :is(.ljpc-mas-tile,.ljpc-mas-about){
  position:relative!important;inset:auto!important;transform:none!important;
  display:flex!important;flex-direction:column!important;justify-content:flex-start!important;
  align-items:flex-start!important;gap:8px!important;min-height:112px!important;height:auto!important;
  padding:20px 44px 20px 22px!important;border-radius:14px!important;overflow:visible!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen :is(.ljpc-mas-tile strong,.ljpc-mas-about b){
  font-size:16.5px!important;font-weight:800!important;line-height:1.28!important;position:static!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen :is(.ljpc-mas-tile small,.ljpc-mas-about small){
  font-size:13.8px!important;line-height:1.42!important;position:static!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v726-tool-card{
  position:relative!important;inset:auto!important;transform:none!important;
  display:flex!important;flex-direction:column!important;justify-content:space-between!important;
  width:100%!important;height:auto!important;min-height:112px!important;max-height:none!important;
  padding:0!important;margin:0!important;border-radius:14px!important;overflow:hidden!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v726-tool-card .v734-tool-open{
  position:relative!important;inset:auto!important;transform:none!important;
  display:grid!important;grid-template-columns:44px minmax(0,1fr) 18px!important;
  align-items:center!important;gap:14px!important;width:100%!important;
  min-height:76px!important;height:auto!important;padding:16px 18px!important;margin:0!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v726-tool-card .v726-tool-copy{
  position:relative!important;inset:auto!important;transform:none!important;
  display:flex!important;flex-direction:column!important;align-items:flex-start!important;
  gap:4px!important;min-width:0!important;max-width:100%!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v726-tool-card .v726-tool-tag{
  position:static!important;inset:auto!important;transform:none!important;
  display:inline-flex!important;align-self:flex-start!important;width:auto!important;
  padding:3px 9px!important;border-radius:999px!important;font-size:11px!important;font-weight:800!important;
  margin:0 0 2px!important;line-height:1.2!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v726-tool-card .v734-tool-details{
  position:relative!important;inset:auto!important;transform:none!important;
  display:flex!important;align-items:center!important;justify-content:space-between!important;
  width:100%!important;min-height:38px!important;height:auto!important;
  padding:8px 18px!important;margin:0!important;font-size:13px!important;font-weight:700!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen :is(.v562-card,.ljpc-hub-btn,.v60-tool-card,.v726-quick-card){
  position:relative!important;inset:auto!important;transform:none!important;
  height:auto!important;min-height:84px!important;max-height:none!important;
  padding:16px 20px!important;border-radius:14px!important;overflow:visible!important;
}

html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen > #v100-home-extra{
  display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
  grid-auto-rows:max-content!important;gap:16px!important;padding:22px 26px!important;
  margin:18px auto!important;height:auto!important;max-height:none!important;overflow:visible!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen #v100-home-extra > .v100-head{grid-column:1/-1!important;grid-row:1!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen #v100-home-extra > .v100-fav-card{grid-column:1!important;grid-row:2!important;height:auto!important;padding:18px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen #v100-home-extra > .v100-quick-grid{grid-column:2!important;grid-row:2!important;height:auto!important;gap:12px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen #v100-home-extra > .v100-pulse{grid-column:1/-1!important;grid-row:3!important;position:relative!important;height:auto!important;padding:16px 20px!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen #v100-home-extra > .v100-status{grid-column:1/-1!important;grid-row:4!important;position:relative!important;height:auto!important;padding:14px 18px!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen > #v105-bottom,
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen > #v105-bottom[data-v105-route="home"]{
  position:relative!important;inset:auto!important;transform:none!important;clear:both!important;
  display:block!important;height:auto!important;min-height:0!important;max-height:none!important;
  overflow:visible!important;padding:22px 26px!important;margin:20px auto 28px!important;border-radius:16px!important;
}
html.ljpc-unified-pc body.lj-desktop #screen#screen #v105-bottom .v105-motion,
html.ljpc-unified-pc body.lj-desktop #screen#screen #v105-bottom .v105-motion-copy{
  position:relative!important;height:auto!important;min-height:132px!important;max-height:none!important;
}
`;

const PC_REFERENCE_V8=`
/* REA reference + user screenshot: PC editorial geometry only (v8).
   Original league logo and actual fixture routes are retained. */
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header{background:#0b0c60!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header::before{height:40px!important;min-height:40px!important;font:500 14px/1 Arial,sans-serif!important;padding-inline:max(24px,calc((100% - 1392px)/2))!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-login{height:40px!important;min-height:40px!important;font:500 14px/1 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{height:80px!important;min-height:80px!important;border-bottom:0!important;background:linear-gradient(100deg,#0639f5 0%,#061a9c 52%,#0a0b59 100%)!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{width:min(1392px,calc(100% - 48px))!important;height:80px!important;min-height:80px!important;gap:clamp(14px,2vw,38px)!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand{flex:0 0 auto!important;gap:6px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{width:40px!important;height:40px!important;min-width:40px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font:700 10px/1.12 Arial,sans-serif!important;letter-spacing:.025em!important;white-space:nowrap!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links{justify-content:space-between!important;gap:clamp(5px,1.25vw,24px)!important;padding:0!important;overflow-x:auto!important;scrollbar-width:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{font:400 clamp(12px,1.63vw,16px)/1.2 Arial,sans-serif!important;padding:0 3px!important;min-height:38px!important;height:38px!important;gap:4px!important;border-radius:4px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-scorebar{background:linear-gradient(100deg,#0639f5 0%,#061a9c 52%,#0a0b59 100%)!important;border-bottom:1px solid #5365b5!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-score-wrap{display:flex!important;width:min(1392px,calc(100% - 48px))!important;gap:14px!important;min-height:120px!important;height:120px!important;padding:12px 0!important;align-items:center!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-matchlist{display:flex!important;gap:13px!important;flex:1 1 0!important;min-width:0!important;overflow-x:auto!important;scrollbar-width:none!important;touch-action:pan-x pan-y!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match{box-sizing:border-box!important;flex:0 0 160px!important;width:160px!important;min-width:160px!important;height:96px!important;min-height:96px!important;background:#0d115c!important;border:1px solid #273c91!important;border-radius:8px!important;box-shadow:none!important;gap:4px!important;padding:10px 11px!important;justify-content:flex-start!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match small{font:400 11px/1.2 Arial,sans-serif!important;color:#a5add8!important;margin:0 0 12px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match>span{gap:5px!important;font:400 15px/1.15 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match>span>b{font:400 15px/1.15 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match em{font:600 14px/1 Arial,sans-serif!important;color:white!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-team-logo,html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-team-fallback{width:16px!important;height:16px!important;flex:0 0 16px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow{display:grid!important;place-items:center!important;flex:0 0 24px!important;width:24px!important;height:24px!important;min-height:24px!important;padding:0!important;background:transparent!important;color:#48d8ff!important;border:1.5px solid #48d8ff!important;border-radius:50%!important;font:400 25px/1 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow:disabled{opacity:.35!important;cursor:default!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-all{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;flex:0 0 auto!important;width:228px!important;min-width:0!important;height:48px!important;min-height:48px!important;font:500 16px/1 Arial,sans-serif!important;background:transparent!important;color:#40d9ff!important;border:1.5px solid #40d9ff!important;border-radius:8px!important;box-shadow:none!important;padding:0 12px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen:has(>#ljpc-exact-html-home){padding:0!important;margin:0!important;gap:0!important;min-height:0!important;background:#0b0c60!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen>#ljpc-exact-html-home{margin:0!important;padding:0!important;align-self:stretch!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #screen#screen>#ljpc-exact-html-home[data-pc-native-home]{height:auto!important;min-height:0!important;max-height:none!important}
@media(max-width:820px){
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{width:calc(100% - 20px)!important;gap:8px!important;height:58px!important;min-height:58px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{height:58px!important;min-height:58px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{width:30px!important;height:30px!important;min-width:30px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font-size:8px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{font-size:12px!important;padding:0 4px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-score-wrap{width:calc(100% - 20px)!important;gap:6px!important;height:96px!important;min-height:96px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match{flex-basis:132px!important;width:132px!important;min-width:132px!important;height:76px!important;min-height:76px!important;padding:7px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match small{font-size:9px!important;margin-bottom:5px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match>span,html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match>span>b{font-size:12px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-all{width:136px!important;height:34px!important;min-height:34px!important;font-size:10px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] #ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow{flex-basis:18px!important;width:18px!important;height:18px!important;min-height:18px!important;font-size:17px!important}
}
`;
const PC_FOUR_SCREENS_V9=`
/* 20261213 PC four-screen screenshot geometry. Native mobile/APK unchanged. */
html.ljpc-unified-pc.ljpc18-active body.lj-desktop #screen#screen .u18-bound{width:min(1392px,calc(100% - 48px))!important;max-width:1392px!important;margin-inline:auto!important}
html.ljpc-unified-pc.ljpc18-active body.lj-desktop #ljpc-contextual-sec-bar .ljpc-ctx-inner{flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none!important;touch-action:pan-x pan-y!important}
html.ljpc-unified-pc.ljpc18-active body.lj-desktop #ljpc-contextual-sec-bar .ljpc-ctx-inner>*{flex-shrink:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-card{min-height:144px!important;padding:16px 22px!important;border:1px solid #e0e1e5!important;border-radius:15px!important;box-shadow:none!important;background:white!important;display:flex!important;flex-direction:column!important;justify-content:center!important;gap:5px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-card-main{display:grid!important;grid-template-columns:minmax(0,1fr) 32px minmax(90px,24%)!important;gap:12px!important;align-items:center!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-team-line{gap:9px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-team-line span{font:400 20px/1.25 Arial,sans-serif!important;color:#202e35!important;white-space:normal!important;overflow-wrap:anywhere!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-team-line .u18-crest{width:24px!important;height:24px!important;flex:0 0 24px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-scores strong{font:600 23px/1.1 Arial,sans-serif!important;color:#202e35!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-card-caption{font:400 12px/1.3 Arial,sans-serif!important;color:#667075!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-dayhead h2{font:500 20px/1.3 Arial,sans-serif!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-matchday{margin-bottom:42px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-panel{border:1px solid #e1e3e7!important;border-radius:16px!important;box-shadow:none!important;padding:24px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-blocktitle h2{font:500 20px/1.3 Arial,sans-serif!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table th{font:400 12px/1.25 Arial,sans-serif!important;white-space:normal!important;overflow-wrap:normal!important;vertical-align:middle!important;padding:8px 5px!important;color:#667075!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table td{height:66px!important;min-height:66px!important;font:400 14px/1.25 Arial,sans-serif!important;color:#26343a!important;border-bottom:1px solid #e4e5e7!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-team-open b{font:400 15px/1.25 Arial,sans-serif!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-team-open .u18-crest{width:30px!important;height:30px!important;min-width:30px!important;flex:0 0 30px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-points{font-weight:600!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-form-result{width:19px!important;height:19px!important;flex:0 0 19px!important;font:500 11px/1 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-result-win{background:#299d38!important;border-color:#299d38!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-result-draw{background:#d5d6e0!important;border-color:#d5d6e0!important;color:#41454e!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-table .u18-result-loss{background:#d83235!important;border-color:#d83235!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-criteria-table{min-width:760px!important;table-layout:fixed!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-criteria-table th:nth-child(2){width:25%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-criteria-table th:last-child{width:12%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-criteria-table .u18-tie-highlight span{display:inline-grid!important;place-items:center!important;background:#dcdde6!important;border-radius:8px!important;min-width:31px!important;min-height:31px!important;padding:3px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa{background:#000040!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero{height:clamp(310px,40vw,520px)!important;min-height:0!important;max-height:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero:after{background:linear-gradient(0deg,#000040 0%,rgba(0,0,64,.28) 34%,transparent 80%)!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-grid{display:flex!important;grid-template-columns:none!important;gap:24px!important;overflow-x:auto!important;scrollbar-width:none!important;touch-action:pan-x pan-y!important;scroll-snap-type:x proximity!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videocard{flex:0 0 46%!important;width:46%!important;min-width:0!important;max-width:none!important;scroll-snap-align:start!important;text-align:left!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster{width:100%!important;height:auto!important;aspect-ratio:16/9!important;border-radius:12px!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster img{width:100%!important;height:100%!important;object-fit:cover!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videocard b{display:block!important;font:500 18px/1.3 Arial,sans-serif!important;margin-top:8px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videocard small{display:block!important;font:400 14px/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-rail{margin-bottom:96px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-title h2{font:500 30px/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawstage{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:24px!important;align-items:start!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-videotile{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawcover{aspect-ratio:16/9!important;height:auto!important;min-height:0!important;border-radius:4px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawright{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawtabs{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-entrants{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-entrants>div{background:#fff!important;border:1px solid #e5e6e9!important;border-radius:14px!important;min-height:68px!important;font:400 15px/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active body.lj-desktop #screen#screen :is(.u18fx-card,.u18-panel,.u18-videocard,.u18-drawstage){backdrop-filter:none!important;animation:none!important;transition:none!important}
@media(max-width:620px){
 html.ljpc-unified-pc.ljpc18-active body.lj-desktop #screen#screen .u18-bound{width:calc(100% - 24px)!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-card{padding:12px!important;min-height:112px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-card-main{grid-template-columns:minmax(0,1fr) 22px 75px!important;gap:5px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-team-line span{font-size:14px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-result .u18fx-detail-button{min-width:0!important;padding:4px!important;font-size:10px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-scores strong{font-size:17px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-grid{gap:14px!important}
 html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-title h2{font-size:22px!important}
}
@media(max-width:470px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-fixtures"] body.lj-desktop #screen#screen .u18fx-grid{grid-template-columns:1fr!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawstage{grid-template-columns:1fr!important}}
`;
const PC_SIMULATOR_V10=`
/* PC v10: simulator and draw screenshot reference; no APK selectors */
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simpage{width:100%!important;margin:18px auto 40px!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simpage>h2{font:500 30px/1.3 Arial,sans-serif!important;padding:0 24px 24px!important;border-bottom:1px solid #e2e4e8!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simlayout{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:start!important;gap:36px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simleft{min-width:0!important;background:#fff!important;border:1px solid #e7e8ec!important;border-radius:16px!important;padding:16px!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simhead{display:flex!important;justify-content:space-between!important;align-items:center!important;border-bottom:1px solid #eee!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simhead h3{font:400 15px/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simrow{display:grid!important;grid-template-columns:minmax(0,1fr) 32px 24px 32px minmax(0,1fr)!important;gap:9px!important;min-height:110px!important;align-items:center!important;border:0!important;border-bottom:1px solid #eceef1!important;padding:8px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simteam{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;gap:5px!important;min-width:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simteam b{font:400 14px/1.2 Arial,sans-serif!important;white-space:normal!important;overflow-wrap:anywhere!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simteam .u18-crest{width:32px!important;height:32px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-scorestep{display:flex!important;flex-direction:column!important;align-items:stretch!important;background:#e5e6ef!important;border-radius:12px!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-scorestep :is(button,input){box-sizing:border-box!important;width:100%!important;min-width:0!important;height:28px!important;min-height:28px!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:#30365a!important;text-align:center!important;font:400 15px/1 Arial,sans-serif!important;appearance:textfield!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-scorestep input::-webkit-inner-spin-button{appearance:none}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simright{min-width:0!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:12px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simtable{min-width:360px!important;table-layout:fixed!important;background:transparent!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simtable :is(th,td){background:transparent!important;padding:4px!important;font-size:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simtable th:nth-child(2){width:34%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simtable th:last-child{width:auto!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simtable .u18-team-open b{white-space:normal!important;font-size:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-draw-pot-item .u18-crest{width:24px!important;height:24px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawtabs button{flex:0 0 auto!important;white-space:nowrap!important;font-weight:400!important}
@media(max-width:700px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simlayout{gap:12px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simrow{grid-template-columns:minmax(0,1fr) 23px 10px 23px minmax(0,1fr)!important;gap:3px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simteam b{font-size:11px!important}}
@media(max-width:480px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-standings"] body.lj-desktop #screen#screen .u18-simlayout{grid-template-columns:1fr!important}}
`;
const PC_TV_REA_V12=`
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #ljpc-contextual-sec-bar{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #ljpc-pc-top{display:none!important;margin:0!important;padding:0!important;height:0!important;min-height:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #ljpc-unified-pc-header .ljpc-u-scorebar{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-grid .u18-videocard:focus-visible{outline:2px solid #fff!important;outline-offset:-3px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-hero-dots button:focus-visible{outline:2px solid #00e5ff!important;outline-offset:3px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen{padding:0!important;margin:0!important;gap:0!important;background:#05043f!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen > .u18-root{padding:0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa{background:#05043f!important;color:white!important;padding:0 0 70px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero{width:100%!important;max-width:none!important;height:clamp(260px,39.1vw,620px)!important;min-height:0!important;padding:0 24px 22px!important;margin:0!important;align-items:flex-end!important;box-sizing:border-box!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero>img{opacity:1!important;object-position:center 42%!important;filter:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero:after{background:linear-gradient(0deg,#05043f 0%,rgba(5,4,63,.55) 27%,rgba(5,4,63,.08) 72%)!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero>div{padding:0!important;gap:14px!important;width:100%!important;max-width:100%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero h1{font:900 italic clamp(32px,4.7vw,76px)/1.04 Arial,sans-serif!important;text-transform:uppercase!important;letter-spacing:-.045em!important;margin:0!important;max-width:90%!important;text-shadow:0 3px 12px #0008!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero p{font:400 clamp(13px,1.9vw,22px)/1.35 Arial,sans-serif!important;color:#e4e4f0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-actions{display:flex!important;justify-content:center!important;gap:14px!important;flex-wrap:wrap!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-actions button{height:44px!important;min-height:0!important;min-width:0!important;margin:0!important;padding:0 24px!important;border-radius:8px!important;font:600 16px/1 Arial,sans-serif!important;background:#00e5ff!important;color:#080b36!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-actions button.u18-tv-secondary{background:#a5a5b8!important;color:white!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-hero-dots{display:flex!important;gap:8px!important;margin:3px 0 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-hero-dots button{width:48px!important;height:7px!important;min-height:0!important;min-width:0!important;padding:0!important;margin:0!important;border-radius:10px!important;background:#ffffff55!important;border:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-hero-dots button.active{background:white!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-bound{width:100%!important;max-width:none!important;padding:clamp(38px,7vw,90px) 0 0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-rail{margin:0 0 clamp(64px,7.8vw,112px)!important;padding:0!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-rail:first-child{margin-bottom:clamp(95px,15vw,175px)!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-title{padding:0 2.45vw!important;margin:0 0 24px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-title h2{font:600 clamp(23px,3.3vw,38px)/1.15 Arial,sans-serif!important;letter-spacing:-.025em!important;color:white!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-grid{display:flex!important;gap:2.45vw!important;padding:0 2.45vw!important;margin:0!important;width:100%!important;max-width:100%!important;scroll-padding-inline:2.45vw!important;scroll-snap-type:x proximity!important;scroll-behavior:smooth!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;touch-action:pan-x pan-y!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videocard{display:block!important;flex:0 0 44vw!important;width:44vw!important;max-width:none!important;min-width:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:14px!important;background:transparent!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster{position:relative!important;display:block!important;width:100%!important;aspect-ratio:16/9!important;height:auto!important;border:0!important;border-radius:14px!important;overflow:hidden!important;background:#10105e!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster>img{width:100%!important;height:100%!important;object-fit:cover!important;opacity:1!important;display:block!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster:after{content:""!important;position:absolute!important;inset:0!important;background:linear-gradient(100deg,transparent 8%,rgba(6,6,65,.2) 38%,rgba(6,6,65,.93) 100%)!important;pointer-events:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-poster-title{position:absolute!important;z-index:1!important;bottom:9%!important;right:5%!important;width:46%!important;text-align:right!important;display:block!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-poster-title b{font:900 italic clamp(16px,2.5vw,36px)/1.02 Arial,sans-serif!important;text-transform:uppercase!important;letter-spacing:-.04em!important;color:white!important;margin:0 0 8px!important;padding:0!important;text-wrap:balance!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-poster-title small{font:700 clamp(8px,1vw,14px)/1.1 Arial,sans-serif!important;color:#44e0ff!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster .u18-poster-play{top:12px!important;right:12px!important;width:39px!important;height:39px!important;border:1.5px solid #c6c5e4!important;background:#07072d66!important;color:white!important;font-size:15px!important;z-index:2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-arrow{top:50%!important;width:31px!important;height:31px!important;border:1.5px solid #c6c5e4!important;background:#0a0a3d99!important;color:white!important;font-size:24px!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-arrow:first-child{left:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-arrow:last-child{right:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-related{display:flex!important;justify-content:center!important;flex-wrap:wrap!important;gap:12px!important;padding:24px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-related button{border:1px solid #7778a2!important;color:white!important;background:transparent!important;border-radius:8px!important;padding:10px 16px!important}
@media(max-width:720px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero{padding-bottom:14px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-videohero>div{gap:8px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-actions button{height:32px!important;font-size:11px!important;padding:0 12px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-hero-dots button{width:30px!important;height:5px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-title{margin-bottom:14px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-poster .u18-poster-play{width:26px!important;height:26px!important;top:8px!important;right:8px!important;font-size:10px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-arrow{width:24px!important;height:24px!important;font-size:18px!important}}
`;
const PC_TV_LOWER_V14=`
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen:has(>.u18-root:not(.u18-show-classic)) > :not(.u18-root){display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen:has(>.u18-root:not(.u18-show-classic)) #v105-bottom[data-v105-route="video"]{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collections{display:block!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection{position:relative!important;display:grid!important;grid-template-columns:44vw minmax(0,1fr)!important;gap:2.45vw!important;padding:0 0 0 2.45vw!important;margin:0 0 7.4vw!important;align-items:start!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-intro{padding:0 0 10px!important;color:#fff!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-intro h2{font:600 clamp(22px,3.3vw,38px)/1.18 Arial,sans-serif!important;letter-spacing:-.025em!important;margin:0 0 10px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-intro p{font:400 clamp(13px,1.65vw,19px)/1.45 Arial,sans-serif!important;color:#b9b9d6!important;margin:0!important;max-width:98%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-rail{display:flex!important;gap:2.45vw!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none!important;scroll-snap-type:x proximity!important;touch-action:pan-x pan-y!important;min-width:0!important;padding:0 2.45vw 0 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-card{position:relative!important;display:block!important;flex:0 0 44vw!important;width:44vw!important;aspect-ratio:1!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-radius:15px!important;overflow:hidden!important;scroll-snap-align:start!important;background:#0a1267!important;color:white!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-card img{display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:center!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-card:after{content:""!important;position:absolute!important;inset:0!important;background:linear-gradient(0deg,#030329 0%,transparent 32%,transparent 70%,#03032988 100%)!important;pointer-events:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-card strong{position:absolute!important;left:4%!important;right:4%!important;bottom:4%!important;text-align:left!important;color:white!important;font:500 clamp(14px,2vw,24px)/1.25 Arial,sans-serif!important;z-index:2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection-tag{position:absolute!important;top:4%!important;right:4%!important;color:#fff!important;font:400 clamp(10px,1.3vw,15px)/1.2 Arial,sans-serif!important;z-index:2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection .u18-tv-arrow{top:50%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection .u18-tv-collection-prev{left:12px!important;right:auto!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-collection .u18-tv-collection-next{right:12px!important;left:auto!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-video-archive{min-height:36px!important;padding:0 20px!important;background:transparent!important;border:1px solid #74769f!important;border-radius:8px!important;color:#d9daf0!important;font-weight:500!important;margin:0 auto 24px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop #screen#screen .u18-tv-uefa .u18-tv-related{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"]{background:#05043f!important;color:#e9e9f6!important;margin:0!important;padding:0!important;max-width:none!important;width:100%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-support{text-align:center!important;padding:24px 16px 34px!important;background:#05043f!important;font:400 14px/1.35 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-support div{display:flex!important;justify-content:center!important;align-items:center!important;gap:18px!important;margin-top:10px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-support img{width:42px!important;height:42px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-footer{background:linear-gradient(165deg,#060849,#05043f 72%)!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-footer-grid{display:grid!important;grid-template-columns:10% 30% 22% minmax(0,1fr)!important;gap:2.4vw!important;padding:5.7vw 2.45vw 6vw!important;align-items:start!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-footer-grid section{min-width:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-footer-logo img{width:100%!important;max-width:88px!important;height:auto!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] h3{font:500 clamp(12px,1.45vw,17px)/1.25 Arial,sans-serif!important;color:#bbbddd!important;margin:0 0 16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-discover{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] :is(button,a){display:block!important;text-align:left!important;color:#f2f2fa!important;font:400 clamp(11px,1.45vw,17px)/1.35 Arial,sans-serif!important;border:0!important;background:transparent!important;text-decoration:none!important;padding:0!important;margin:0 0 18px!important;cursor:pointer!important;white-space:normal!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-support button{margin:0!important;text-align:center!important;border:1px solid #565994!important;border-radius:6px!important;padding:8px 12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-language{display:inline-block!important;color:white!important;background:#434778!important;border-radius:999px!important;padding:10px 22px!important;margin:0 0 32px!important;font-size:14px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-social a{display:grid!important;place-items:center!important;width:46px!important;height:46px!important;border-radius:50%!important;background:#262b67!important;margin-bottom:34px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-footer-actions>button{border:1px solid #71759c!important;border-radius:6px!important;padding:10px 14px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-legal{position:relative!important;text-align:center!important;padding:4.5vw 4vw 6vw!important;background:radial-gradient(ellipse at 50% 135%,#192fb0 0%,#0b0d59 32%,#05043f 72%)!important;color:#bcbdd6!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-legal nav{display:flex!important;justify-content:center!important;gap:5vw!important;flex-wrap:wrap!important;margin-bottom:5vw!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] .ljpc-tv-legal p{font:400 clamp(11px,1.45vw,16px)/1.45 Arial,sans-serif!important;margin:8px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] [data-ljpc-tv-top]{position:absolute!important;right:2vw!important;bottom:12px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;width:50px!important;height:50px!important;border-radius:50%!important;background:#0438f0!important;color:white!important;font-size:25px!important;line-height:1!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="video"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="tv"] [data-ljpc-tv-top] small{font-size:11px!important}
`;
const PC_DRAWS_LOWER_V15=`

html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"]{background:#05043f!important;color:#e9e9f6!important;margin:0!important;padding:0!important;max-width:none!important;width:100%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-support{text-align:center!important;padding:24px 16px 34px!important;background:#05043f!important;font:400 14px/1.35 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-support div{display:flex!important;justify-content:center!important;align-items:center!important;gap:18px!important;margin-top:10px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-support img{width:42px!important;height:42px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer{background:linear-gradient(165deg,#060849,#05043f 72%)!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid{display:grid!important;grid-template-columns:10% 30% 22% minmax(0,1fr)!important;gap:2.4vw!important;padding:5.7vw 2.45vw 6vw!important;align-items:start!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid section{min-width:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-logo img{width:100%!important;max-width:88px!important;height:auto!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] h3{font:500 clamp(12px,1.45vw,17px)/1.25 Arial,sans-serif!important;color:#bbbddd!important;margin:0 0 16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-discover{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] :is(button,a){display:block!important;text-align:left!important;color:#f2f2fa!important;font:400 clamp(11px,1.45vw,17px)/1.35 Arial,sans-serif!important;border:0!important;background:transparent!important;text-decoration:none!important;padding:0!important;margin:0 0 18px!important;cursor:pointer!important;white-space:normal!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-support button{margin:0!important;text-align:center!important;border:1px solid #565994!important;border-radius:6px!important;padding:8px 12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-language{display:inline-block!important;color:white!important;background:#434778!important;border-radius:999px!important;padding:10px 22px!important;margin:0 0 32px!important;font-size:14px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-social a{display:grid!important;place-items:center!important;width:46px!important;height:46px!important;border-radius:50%!important;background:#262b67!important;margin-bottom:34px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-actions>button{border:1px solid #71759c!important;border-radius:6px!important;padding:10px 14px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-legal{position:relative!important;text-align:center!important;padding:4.5vw 4vw 6vw!important;background:radial-gradient(ellipse at 50% 135%,#192fb0 0%,#0b0d59 32%,#05043f 72%)!important;color:#bcbdd6!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-legal nav{display:flex!important;justify-content:center!important;gap:5vw!important;flex-wrap:wrap!important;margin-bottom:5vw!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-legal p{font:400 clamp(11px,1.45vw,16px)/1.45 Arial,sans-serif!important;margin:8px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] [data-ljpc-tv-top]{position:absolute!important;right:2vw!important;bottom:12px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;width:50px!important;height:50px!important;border-radius:50%!important;background:#0438f0!important;color:white!important;font-size:25px!important;line-height:1!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] [data-ljpc-tv-top] small{font-size:11px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-page{background:#f0f1f4!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawrecommended{display:block!important;box-sizing:border-box!important;margin:8.4vw 0 0!important;padding:3.7vw 0 3.2vw!important;border-top:1px solid #d9dce2!important;background:#f0f1f4!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawrecommended h2{font:600 clamp(17px,2.85vw,32px)/1.2 Arial,sans-serif!important;color:#182b35!important;letter-spacing:-.02em!important;margin:0 0 2.2vw!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:2.45vw!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards>:is(button,a){box-sizing:border-box!important;display:grid!important;grid-template-columns:48% minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important;align-items:stretch!important;height:clamp(78px,12.65vw,165px)!important;min-height:0!important;max-height:none!important;padding:0!important;margin:0!important;gap:0!important;background:#fff!important;border:1px solid #dcdfe4!important;border-radius:clamp(8px,1.6vw,16px)!important;box-shadow:none!important;overflow:hidden!important;text-align:left!important;color:#172b35!important;text-decoration:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards>:is(button,a)>img{display:block!important;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;aspect-ratio:auto!important;object-fit:cover!important;border-radius:0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards>:is(button,a)>span{display:flex!important;align-items:center!important;padding:1.5vw!important;font:400 clamp(11px,2vw,21px)/1.3 Arial,sans-serif!important;color:#172b35!important;text-align:left!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards b{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-body{padding-bottom:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"]{background:#f0f1f4!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-draw-support{display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:center!important;box-sizing:border-box!important;min-height:13vw!important;padding:2vw 2.45vw 2.8vw!important;border-top:1px solid #d9dce2!important;background:#f0f1f4!important;color:#42505c!important;font:400 clamp(11px,1.45vw,16px)/1.4 Arial,sans-serif!important;text-align:center!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-draw-support div{display:flex!important;align-items:center!important;justify-content:center!important;gap:10px!important;margin-top:7px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-draw-support img{width:clamp(24px,4vw,45px)!important;height:clamp(24px,4vw,45px)!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid{box-sizing:border-box!important;grid-template-columns:10.3% 27.5% 22.5% minmax(0,1fr)!important;gap:2vw!important;padding:6.5vw 2.45vw 5.5vw!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-legal{min-height:24vw!important;box-sizing:border-box!important;background:radial-gradient(ellipse at 50% 140%,#254cbb 0%,#0d165f 40%,#05043f 75%)!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-language{font:400 clamp(11px,1.45vw,16px)/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-actions>button{display:inline-block!important}
@media(max-width:520px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards{gap:8px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawreccards>:is(button,a)>span{padding:6px!important;font-size:10px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid{grid-template-columns:1fr 1fr!important;gap:16px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-legal nav{gap:12px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid h3{margin-bottom:10px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop > #ljpc-unified-pc-footer[data-ljpc-footer-variant="draws"] .ljpc-tv-footer-grid :is(button,a){margin-bottom:12px!important}}

`;
const PC_SIMULATOR_V16=`

/* PC v10: simulator and draw screenshot reference; no APK selectors */
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage{width:100%!important;margin:18px auto 40px!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage>h2{font:500 30px/1.3 Arial,sans-serif!important;padding:0 24px 24px!important;border-bottom:1px solid #e2e4e8!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simlayout{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:start!important;gap:36px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simleft{min-width:0!important;background:#fff!important;border:1px solid #e7e8ec!important;border-radius:16px!important;padding:16px!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simhead{display:flex!important;justify-content:space-between!important;align-items:center!important;border-bottom:1px solid #eee!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simhead h3{font:400 15px/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simrow{display:grid!important;grid-template-columns:minmax(0,1fr) 32px 24px 32px minmax(0,1fr)!important;gap:9px!important;min-height:110px!important;align-items:center!important;border:0!important;border-bottom:1px solid #eceef1!important;padding:8px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam{display:flex!important;flex-direction:column!important;align-items:center!important;text-align:center!important;gap:5px!important;min-width:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam b{font:400 14px/1.2 Arial,sans-serif!important;white-space:normal!important;overflow-wrap:anywhere!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam .u18-crest{width:32px!important;height:32px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep{display:flex!important;flex-direction:column!important;align-items:stretch!important;background:#e5e6ef!important;border-radius:12px!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep :is(button,input){box-sizing:border-box!important;width:100%!important;min-width:0!important;height:28px!important;min-height:28px!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:#30365a!important;text-align:center!important;font:400 15px/1 Arial,sans-serif!important;appearance:textfield!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep input::-webkit-inner-spin-button{appearance:none}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright{min-width:0!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:12px 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable{min-width:360px!important;table-layout:fixed!important;background:transparent!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable :is(th,td){background:transparent!important;padding:4px!important;font-size:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable th:nth-child(2){width:34%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable th:last-child{width:auto!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable .u18-team-open b{white-space:normal!important;font-size:12px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-draw-pot-item .u18-crest{width:24px!important;height:24px!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-draws"] body.lj-desktop #screen#screen .u18-drawtabs button{flex:0 0 auto!important;white-space:nowrap!important;font-weight:400!important}
@media(max-width:700px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simlayout{gap:12px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simrow{grid-template-columns:minmax(0,1fr) 23px 10px 23px minmax(0,1fr)!important;gap:3px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam b{font-size:11px!important}}
@media(max-width:480px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simlayout{grid-template-columns:1fr!important}}

html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #ljpc-pc-top{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #ljpc-contextual-sec-bar{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #ljpc-unified-pc-header .ljpc-u-scorebar{display:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen{background:#f0f1f5!important;padding:0!important;margin:0!important;gap:0!important;min-height:65vh!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen >.u18-root{background:#f0f1f5!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage{width:100%!important;padding:3.7vw 2.45vw 5vw!important;margin:0!important;max-width:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-sim-heading{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;padding:0 2.45vw 2.6vw!important;margin-bottom:2.45vw!important;border-bottom:1px solid #dedfe5!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-sim-heading h2{font:500 clamp(23px,3.3vw,38px)/1.2 Arial,sans-serif!important;margin:0!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-sim-heading .u18-cat-label{font-size:12px!important;display:flex!important;align-items:center!important;gap:6px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simlayout{grid-template-columns:46.5% minmax(0,1fr)!important;gap:4.7vw!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simleft{padding:12px 18px!important;border:0!important;border-radius:16px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simrow{min-height:clamp(88px,11.3vw,145px)!important;grid-template-columns:minmax(0,1fr) clamp(25px,3.1vw,42px) 20px clamp(25px,3.1vw,42px) minmax(0,1fr)!important;gap:10px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam{position:relative!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam small{position:absolute!important;left:0!important;top:20px!important;color:#8b909b!important;font-size:10px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep{background:#e4e5ed!important;border-radius:15px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep :is(button,input){height:clamp(23px,2.8vw,35px)!important;min-height:0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-scorestep button:first-child{border-bottom:1px solid #f6f6fa!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright{padding:2.5vw 0 0!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .u18-viewtabs{width:82%!important;margin:0 auto 24px!important;display:grid!important;grid-template-columns:1fr 1fr!important;gap:0!important;background:#d9dae5!important;border-radius:10px!important;padding:2px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .u18-viewtabs button{font:400 clamp(11px,1.2vw,15px)/1.2 Arial,sans-serif!important;border:0!important;border-radius:9px!important;min-height:30px!important;background:transparent!important;color:#26343a!important;box-shadow:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .u18-viewtabs button.selected{background:#fff!important;box-shadow:0 1px 4px #0002!important;color:#1447b5!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright h3{font:500 clamp(16px,2vw,24px)/1.25 Arial,sans-serif!important;margin:0 0 18px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable{min-width:0!important;width:100%!important;table-layout:fixed!important;border-collapse:collapse!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable th{font-size:11px!important;font-weight:400!important;color:#717782!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable td{height:clamp(46px,6.7vw,80px)!important;border-bottom:1px solid #dddfe5!important;font-size:clamp(11px,1.35vw,15px)!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable th:nth-child(2){width:36%!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable .u18-sim-points{font-weight:600!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable .u18-team-open{display:flex!important;align-items:center!important;gap:6px!important;padding:0!important;background:transparent!important;border:0!important;text-align:left!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable .u18-team-open .u18-crest{width:clamp(19px,3.1vw,34px)!important;height:clamp(19px,3.1vw,34px)!important;flex-shrink:0!important;object-fit:contain!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .u18-standings-bracket{min-width:0!important;max-width:100%!important;overflow:hidden!important;background:#f0f1f5!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .ljr-knockout{min-width:0!important;max-width:100%!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .ljr-ko-tabs{max-width:100%!important;overflow-x:auto!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simright .ljr-ko-scroll{min-width:0!important;max-width:100%!important;overflow-x:auto!important;touch-action:pan-x pan-y!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-extra-menu[hidden]{display:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-extra-menu:not([hidden]){display:flex!important;flex-direction:column!important;padding:0 10px 8px!important;background:#11134b!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-extra-menu button{display:block!important;text-align:left!important;white-space:normal!important;background:transparent!important;color:white!important;border:0!important;padding:10px 8px!important;font-size:13px!important}
@media(max-width:720px){html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simlayout{gap:3vw!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simleft{padding:8px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simrow{gap:3px!important;grid-template-columns:minmax(0,1fr) 23px 10px 23px minmax(0,1fr)!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-sim-heading{flex-wrap:wrap!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simtable :is(td,th){padding:2px!important;font-size:10px!important}html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simteam small{position:static!important}}
`;
// V18: neutral white simulator controls; retain the original cyan navigation and footer.
const PC_SIM_COLORS_V18=`
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs{background:#e5e6eb!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button{background:transparent!important;color:#344052!important;font-weight:500!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button:not(.selected):hover{background:#f7f7fa!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button:is(.selected,[aria-pressed="true"]){background:#ffffff!important;color:#071a4b!important;box-shadow:0 2px 6px #00000020!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep{background:#ffffff!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button{background:#ffffff!important;color:#344052!important;font-weight:700!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:hover{background:#ffffff!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:active{background:#eceef2!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep input{background:#ffffff!important;color:#1d2433!important;font-weight:700!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button:not(:disabled){background:#ffffff!important;color:#344052!important;border-color:transparent!important;border-radius:8px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button:not(:disabled):hover{background:#ffffff!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button:disabled{opacity:.45!important;cursor:default!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage [data-u18-reset]{background:#ffffff!important;color:#344052!important;border-color:#d3d6de!important;border-radius:8px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage [data-u18-reset]:hover{background:#eceef2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .ljr-ko-tabs button{background:#ffffff!important;color:#344052!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .ljr-ko-tabs button:not(.active):hover{background:#f7f7fa!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .ljr-ko-tabs button:is(.active,[aria-selected="true"]){background:#ffffff!important;color:#071a4b!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage button:focus-visible{outline:2px solid #0755d6!important;outline-offset:2px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:focus-visible{outline-offset:-2px!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"]:is(.active,[aria-current="page"]){background:#00d9ff!important;color:#071a4b!important;border-radius:999px!important;box-shadow:0 2px 8px #00a5d333!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links > button[data-ljpc-u-go="pc-simulator"]:focus-visible{outline:2px solid white!important;outline-offset:2px!important}
`;
// V19: visible SVG journey chevrons including disabled boundaries, outlined white score capsules and white tabs.
const PC_SIM_CONTROLS_V19=`
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button[data-u18-round]{appearance:none!important;-webkit-appearance:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 32px!important;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;padding:0!important;margin:0!important;border:0!important;background:#fff!important;color:#4b5563!important;opacity:1!important;box-shadow:none!important;border-radius:8px!important;visibility:visible!important;cursor:pointer!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button[data-u18-round]:disabled{background:#fff!important;color:#9ca3af!important;opacity:1!important;cursor:default!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button[data-u18-round]:not(:disabled):hover{background:#f5f5f7!important;color:#26343a!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button[data-u18-round] .u18-round-chevron{display:block!important;visibility:visible!important;opacity:1!important;width:18px!important;height:18px!important;flex:none!important;fill:none!important;pointer-events:none!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simhead button[data-u18-round] .u18-round-chevron path{fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important;stroke-linejoin:round!important;opacity:1!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep{background:#fff!important;border:1px solid #d6d8df!important;border-radius:15px!important;box-shadow:0 1px 2px #0000000d!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep :is(button,input){background:#fff!important;color:#344052!important;opacity:1!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:first-child{border-bottom:1px solid #e5e6eb!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:last-child{border-top:1px solid #e5e6eb!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:hover{background:#fff!important;color:#111827!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-scorestep button:active{background:#f5f5f7!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs{background:#fff!important;border:1px solid #d9dbe2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button{background:#fff!important;color:#344052!important;box-shadow:none!important;border:1px solid transparent!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button:is(.selected,[aria-pressed="true"]){background:#fff!important;color:#26343a!important;border-color:#bfc3ce!important;box-shadow:0 1px 4px #00000018!important;font-weight:600!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .u18-viewtabs button:not(.selected):hover{background:#f7f7f9!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .ljr-ko-tabs button{background:#fff!important;border:1px solid #d9dbe2!important}
html.ljpc-unified-pc.ljpc18-active[data-ljpc18-route="pc-simulator"] body.lj-desktop #screen#screen .u18-simpage .u18-simright .ljr-ko-tabs button:is(.active,[aria-selected="true"]){background:#fff!important;border-color:#aeb4c2!important;font-weight:700!important}
`;
const PC_FANTASY_V20=`
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #ljpc-contextual-sec-bar, html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #ljpc-pc-top, html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #ljpc-unified-pc-header .ljpc-u-scorebar{display:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen > :is(.v22-fantasy-master,.v576-builder){display:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen{padding:0!important;margin:0!important;min-height:0!important;background:#070b49!important;gap:0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa{width:100%!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-heading{background:#064393!important;padding:12px clamp(16px,2.4vw,34px)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-heading p{display:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-tabs{background:#090c50!important;padding:0 clamp(10px,2vw,30px)!important;height:54px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-body{padding:clamp(8px,1.7vw,24px) 0 0!important;background:linear-gradient(110deg,#071c9c,#080b56 75%)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-cols{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)!important;gap:12px!important;align-items:stretch!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa :is(.pcfy-team-panel,.pcfy-players-panel){border:0!important;border-radius:0!important;min-width:0!important;background:#080c51!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar{background:#0b1e94!important;flex-wrap:nowrap!important;padding:12px!important;min-height:64px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar h2{font-size:clamp(14px,1.9vw,24px)!important;font-weight:700!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar p{display:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-buttons button{background:#253cae!important;font-size:clamp(9px,1.15vw,13px)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-advice{min-height:52px!important;background:#0b219b!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-partner{background:#075ca3!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-pitch{height:clamp(330px,44vw,540px)!important;min-height:0!important;background:linear-gradient(180deg,#15cdb8,#13958b)!important;padding:10px 6px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-pitch:before{inset:9px 12px!important;border-color:#a0e6d3!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-slot-main{min-height:0!important;padding:3px!important;border-radius:7px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected .pcfy-slot-main{background:#ffffff30!important;border:1px solid #bdf5e6!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-shirt, html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-shirt>svg{width:clamp(28px,4.9vw,62px)!important;height:clamp(32px,5.2vw,66px)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-empty .pcfy-shirt>svg{fill:#0b6879!important;stroke:#0b6879!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-plus{color:#a8e8e6!important;text-shadow:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected .pcfy-slot-name{background:#fff!important;color:#102b68!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-slot-name{font-size:clamp(8px,1vw,12px)!important;min-height:20px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-players-toolbar{min-height:0!important;padding:10px!important;background:#111f99!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-filterbar{gap:6px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-filterbar select{background:#1734bd!important;border:0!important;min-height:38px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-search{background:#07145f!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected-position{background:#0b155e!important;min-height:30px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-table-head, html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row{grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(46px,.75fr) minmax(34px,.55fr)!important;gap:4px!important;padding:6px 9px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-table-head{background:#060b45!important;height:40px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-list{height:clamp(340px,46vw,560px)!important;background:#05093e!important;padding:0!important;overflow-y:auto!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row, html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row:nth-child(even){min-height:55px!important;border:0!important;border-bottom:1px solid #ffffff16!important;border-radius:0!important;margin:0!important;background:#060b45!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row:hover:not(:disabled){background:#172879!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-person strong{font-size:clamp(10px,1.2vw,15px)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-avatar{background:#edf0f7!important;color:#26365d!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-bottom{margin:0!important;background:linear-gradient(90deg,#0b27b5,#080c4d)!important;border-top:1px solid #3351d9!important;padding:12px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-disclaimer{background:#10166a!important;margin:0!important;padding:12px 16px!important}
@media(max-width:520px){html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-cols{grid-template-columns:1fr!important}}
`;
// V20: Fantasy desktop editorial flow; no duplicate legacy banner or gaming masthead.
const PC_FANTASY_LAYOUT_V20=`
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #ljpc-pc-top,html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #ljpc-contextual-sec-bar{display:none!important;height:0!important;min-height:0!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen > :is(.v22-fantasy-master,.v576-builder){display:none!important;height:0!important;min-height:0!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen{padding:0!important;margin:0!important;height:auto!important;min-height:0!important;max-height:none!important;gap:0!important;overflow:visible!important;background:#070d4b!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa{width:100%!important;max-width:1440px!important;margin:0 auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#06094c!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-heading{padding:9px clamp(14px,2.5vw,30px)!important;margin:0!important;background:#09458f!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-heading h1{font:700 clamp(19px,2.1vw,26px)/1.15 Arial,sans-serif!important;margin:2px 0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-heading p{font-size:11px!important;margin:0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-tabs{height:46px!important;padding:0 clamp(8px,2vw,24px)!important;background:#09094c!important;gap:12px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-tabs button{font:500 clamp(11px,1.2vw,14px)/1.2 Arial,sans-serif!important;padding:0 10px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-body{padding:0!important;min-height:0!important;background:#06094c!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-cols{display:grid!important;grid-template-columns:minmax(0,1.06fr) minmax(0,1fr)!important;align-items:stretch!important;gap:0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa :is(.pcfy-team-panel,.pcfy-players-panel){min-width:0!important;border:0!important;border-radius:0!important;margin:0!important;box-shadow:none!important;overflow:hidden!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-panel{background:linear-gradient(180deg,#0927a3,#071777)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar{min-height:65px!important;padding:12px 14px!important;flex-wrap:wrap!important;background:#0b249a!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar h2{font-size:clamp(15px,1.7vw,22px)!important;margin:0 0 4px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-buttons{margin-left:auto!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-buttons button{background:#2549b8!important;border-radius:6px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-advice{min-height:44px!important;padding:8px 10px!important;background:#0b239a!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-partner{height:28px!important;background:#0769a7!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-pitch{height:clamp(355px,43vw,485px)!important;min-height:0!important;padding:12px 8px 5px!important;background:linear-gradient(180deg,#20c7b0,#149a91)!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-slot-main{min-height:0!important;padding:2px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-empty .pcfy-shirt>svg{fill:#08757e!important;stroke:#096475!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-empty .pcfy-plus{color:#b7efef!important;text-shadow:none!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected .pcfy-slot-main{background:#c2f5ec35!important;border-color:#c2f5ec8a!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected .pcfy-slot-name{background:#fff!important;color:#164d69!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-players-panel{display:flex!important;flex-direction:column!important;background:#06094c!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-players-toolbar{min-height:0!important;padding:10px 12px!important;background:#0c249d!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-filterbar{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-filterbar select{background:#153abf!important;border-color:#294bbd!important;min-height:35px!important;color:white!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-search{margin-top:6px!important;background:#0b1a70!important;border-color:#3157c6!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-selected-position{min-height:28px!important;padding:5px 12px!important;background:#0a175e!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-table-head,html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row{grid-template-columns:minmax(0,2.2fr) minmax(0,1.12fr) minmax(42px,.75fr) minmax(34px,.55fr)!important;gap:5px!important;padding:5px 9px!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-table-head{height:38px!important;background:#080b4c!important;border-bottom:1px solid #2c55b0!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa [data-pcfy-list]{min-height:0!important;display:flex!important;flex:1 1 auto!important;flex-direction:column!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-list{height:clamp(315px,39vw,450px)!important;min-height:0!important;overflow-y:auto!important;overflow-x:hidden!important;background:#06094b!important;padding:0!important;flex:1 1 auto!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row,html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row:nth-child(even){min-height:49px!important;margin:0!important;border:0!important;border-bottom:1px solid #242c70!important;border-radius:0!important;background:#080b4c!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-player-row:hover:not(:disabled){background:#132880!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-avatar{width:32px!important;height:32px!important;flex-basis:32px!important;background:#e9f2ff!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-bottom{min-height:56px!important;margin:0!important;padding:10px 14px!important;background:linear-gradient(90deg,#0828ae,#080a4f)!important;border-top:1px solid #2859ce!important;flex-wrap:nowrap!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-disclaimer{padding:9px 13px!important;margin:0!important;background:#0a207f!important}
html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-results{padding:7px 9px!important;background:#0b185f!important}
@media(max-width:760px){html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar{padding:8px!important;gap:6px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-toolbar p{font-size:9px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-team-buttons button{padding:5px 7px!important;font-size:10px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-players-toolbar{padding:8px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-filterbar select{font-size:10px!important;padding:0 3px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-person{gap:4px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-avatar{width:27px!important;height:27px!important;flex-basis:27px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-bottom-metrics{gap:10px!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-continue{min-width:110px!important;padding:7px!important}}
@media(max-width:520px){html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-cols{grid-template-columns:1fr!important}html.ljpc-unified-pc.ljpc-fantasy-uefa-active body.lj-desktop #screen#screen #ljpc-fantasy-uefa .pcfy-bottom{flex-wrap:wrap!important}}
`;
const PC_FOOTER_STORE_V21=`
/* V21: one document footer; fill a short viewport ABOVE it, never below it.
   Preserve the natural document height for long content, including Liga TV. */
html.ljpc-unified-pc body.lj-desktop:has(> #ljpc-unified-pc-footer){
  display:flex!important;flex-direction:column!important;align-items:stretch!important;
  justify-content:flex-start!important;box-sizing:border-box!important;
  min-height:100vh!important;min-height:100dvh!important;height:auto!important;max-height:none!important;
  padding-bottom:0!important;margin-bottom:0!important;overflow-y:visible!important;
}
html.ljpc-unified-pc body.lj-desktop:has(> #ljpc-unified-pc-footer) > #app#app{
  flex:1 0 auto!important;height:auto!important;min-height:0!important;max-height:none!important;
  padding-bottom:0!important;margin-bottom:0!important;overflow-y:visible!important;
}
html.ljpc-unified-pc body.lj-desktop:has(> #ljpc-unified-pc-footer) > #ljpc-unified-pc-footer#ljpc-unified-pc-footer{
  flex:0 0 auto!important;order:9999!important;align-self:stretch!important;
  position:relative!important;inset:auto!important;transform:none!important;
  margin:0!important;width:100%!important;max-width:none!important;min-height:0!important;height:auto!important;
}
/* Desktop store is not the 520px app canvas. Retain shopping controls and
   product/cart interactions; remove ONLY the global five-button mobile bar. */
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] :is(#app#app,.app-shell,#screen#screen){
  width:100%!important;max-width:none!important;min-width:0!important;
  margin-inline:0!important;inset:auto!important;transform:none!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen{
  padding:0!important;gap:0!important;overflow:visible!important;height:auto!important;max-height:none!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen :is(.v431-store[data-v431-store],.v66-directory[data-v66-directory="store"]){
  box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;
  margin:0!important;min-height:0!important;height:auto!important;max-height:none!important;
  padding-bottom:16px!important;position:relative!important;inset:auto!important;transform:none!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] :is(#app#app,.app-shell) > .bottom-nav,
html.ljpc-unified-pc body.lj-desktop:has(#screen [data-v431-store]) :is(#app#app,.app-shell) > .bottom-nav{
  display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important;
  height:0!important;min-height:0!important;max-height:0!important;margin:0!important;padding:0!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen .v431-store-head{
  position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;margin:0!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen .v439-store-menu{
  bottom:0!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen .v431-products{
  grid-template-columns:repeat(2,minmax(0,1fr))!important;
}
@media(min-width:1000px){
  html.ljpc-unified-pc body.lj-desktop[data-app-route="club-store"] #screen#screen .v431-products{
    grid-template-columns:repeat(3,minmax(0,1fr))!important;
  }
}
`;
// V22: More PC, real shortcuts and a single wide aligned content panel.
const PC_MAS_V22=`
/* V22a: remove the screen's inherited 24px padding on both sides. Keep just the panel's 16px gutters. */
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen{box-sizing:border-box!important;padding:0!important;margin-inline:0!important;gap:0!important;max-width:none!important;width:100%!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen :is(.ds-page,.ds-content,.ds-wrap){box-sizing:border-box!important;width:100%!important;max-width:none!important;padding-inline:0!important;margin-inline:0!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa{box-sizing:border-box!important;width:min(1392px,calc(100% - 32px))!important;max-width:1392px!important;margin-inline:auto!important;align-self:center!important}

html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ds-about-grid{display:none!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen :is(.ds-page,.ds-content,.ds-wrap){width:100%!important;max-width:none!important;padding:0!important;margin:0!important;min-width:0!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa{box-sizing:border-box!important;width:min(1392px,calc(100% - 32px))!important;max-width:1392px!important;margin:16px auto 28px!important;padding:0!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important;margin:0 0 24px!important;width:100%!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-card{appearance:none!important;display:grid!important;grid-template-columns:clamp(42px,5.2vw,68px) minmax(0,1fr) 18px!important;align-items:center!important;gap:clamp(10px,1.5vw,22px)!important;text-align:left!important;width:100%!important;min-width:0!important;min-height:112px!important;height:auto!important;padding:clamp(12px,2vw,24px)!important;background:linear-gradient(110deg,#163d83,#09164d)!important;border:1px solid #34598d!important;border-radius:12px!important;color:#fff!important;box-shadow:none!important;cursor:pointer!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-card:hover{border-color:#78d9f0!important;background:linear-gradient(110deg,#1b4c9a,#10236d)!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-icon{display:grid!important;place-items:center!important;width:100%!important;aspect-ratio:1!important;border-radius:12px!important;background:#ffffff14!important;color:#fff!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-icon svg{display:block!important;width:clamp(24px,3.8vw,38px)!important;height:clamp(24px,3.8vw,38px)!important;fill:none!important;stroke:currentColor!important;opacity:1!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-copy{display:flex!important;flex-direction:column!important;gap:7px!important;min-width:0!important;white-space:normal!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-copy strong{font:700 clamp(14px,1.65vw,21px)/1.2 Inter,Arial,sans-serif!important;color:#fff!important;white-space:normal!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-copy small{font:400 clamp(11px,1.25vw,15px)/1.4 Inter,Arial,sans-serif!important;color:#d5e5ff!important;white-space:normal!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick-arrow{display:block!important;fill:none!important;stroke:currentColor!important;color:#d5e5ff!important;width:18px!important;height:18px!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-top{border-radius:14px 14px 0 0!important;padding:clamp(20px,3vw,36px)!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-menu{width:100%!important;max-width:100%!important;overflow-x:auto!important;scrollbar-width:thin!important;touch-action:pan-x pan-y!important;padding:0 clamp(8px,1.6vw,24px)!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-menu button{flex:1 0 auto!important;padding:12px clamp(8px,1.25vw,18px)!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-main{box-sizing:border-box!important;width:100%!important;padding:clamp(16px,3vw,36px)!important;background:#f2f3f8!important;border-radius:0 0 14px 14px!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-feature{width:100%!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa :is(.ljpc-mas-tiles,.ljpc-mas-about-grid){width:100%!important;gap:clamp(12px,1.6vw,20px)!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa :is(.ljpc-mas-tile,.ljpc-mas-about){padding:clamp(13px,2vw,24px)!important;padding-right:32px!important;min-height:148px!important}
@media(max-width:520px){html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa .ljpc-mas-quick{grid-template-columns:1fr!important}html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen .ljpc-mas-uefa :is(.ljpc-mas-tiles,.ljpc-mas-about-grid){grid-template-columns:repeat(2,minmax(0,1fr))!important}}
`;
const PC_MORE_MENU_V23=`

/* V23: shared desktop menu; screenshot at 691px: 209px wide and 38px per row. */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]{--ljpc-more-width:clamp(208px,30.25vw,320px);--ljpc-more-row:clamp(38px,5.6vw,56px);--ljpc-more-font:clamp(11.5px,1.63vw,16px);--ljpc-more-pad:clamp(11px,1.6vw,20px)}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary{font-weight:400!important;gap:8px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary>span{display:inline-flex!important;align-items:center!important;color:currentColor!important;opacity:1!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary .ljpc-u-chevron{width:clamp(8px,1.15vw,13px)!important;height:clamp(8px,1.15vw,13px)!important;display:block!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"][open]::after{display:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown:popover-open,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown.ljpc-u-popup-fallback{box-sizing:border-box!important;width:min(var(--ljpc-more-width),calc(100vw - 24px))!important;max-width:calc(100vw - 24px)!important;max-height:var(--ljpc-u-popup-max-height,75vh)!important;padding:0!important;gap:0!important;border:0!important;border-radius:clamp(10px,1.55vw,18px)!important;background:#0d0c60!important;color:#fff!important;box-shadow:0 8px 22px #03042a35!important;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain!important;scrollbar-width:thin!important;scrollbar-color:#424582 #0d0c60!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"][open]>.ljpc-u-dropdown{visibility:visible!important;pointer-events:auto!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]:not([open])>.ljpc-u-dropdown{display:none!important;pointer-events:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown :is(.ljpc-u-extra-menu,.ljpc-u-history-submenu){display:flex!important;flex-direction:column!important;gap:0!important;background:#191977!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown :is(.ljpc-u-extra-menu,.ljpc-u-history-submenu)[hidden]{display:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown>button,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown :is(.ljpc-u-extra-menu,.ljpc-u-history-submenu)>button{appearance:none!important;box-sizing:border-box!important;display:flex!important;flex:0 0 auto!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;width:100%!important;min-height:var(--ljpc-more-row)!important;height:auto!important;padding:8px var(--ljpc-more-pad)!important;margin:0!important;border:0!important;border-bottom:1px solid #ffffff12!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;color:#fff!important;text-align:left!important;font:400 var(--ljpc-more-font)/1.3 Arial,system-ui,sans-serif!important;letter-spacing:0!important;white-space:normal!important;cursor:pointer!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown>button:last-child{border-bottom:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown>:is(.ljpc-u-extra-toggle,.ljpc-u-history-main)[aria-expanded="true"]{background:#191977!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown :is(.ljpc-u-extra-menu,.ljpc-u-history-submenu)>button{padding-left:calc(var(--ljpc-more-pad) * 1.95)!important;font-weight:400!important;color:#ededff!important;border-left:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown :is(button:hover,button:focus-visible){background:#242583!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown button:focus-visible{outline:2px solid #7ceaff!important;outline-offset:-3px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown button>span{display:flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;transform:none!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown button .ljpc-u-chevron{width:clamp(15px,2.25vw,23px)!important;height:clamp(15px,2.25vw,23px)!important;display:block!important;transition:transform .14s ease!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown button[aria-expanded="true"] .ljpc-u-chevron{transform:rotate(180deg)!important}
@media(prefers-reduced-motion:reduce){html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>.ljpc-u-dropdown button .ljpc-u-chevron{transition:none!important}}

`;
const PC_MORE_WIDTH_V23A=`

/* V23a: the Más host may be nested inside a legacy width-limited .ds-wrap.
   Use one viewport-relative gutter, not a percentage of an already inset host. */
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen:has(.ljpc-mas-uefa) :is(.ds-page,.ds-content,.ds-wrap){box-sizing:border-box!important;width:100%!important;max-width:none!important;min-width:0!important;margin:0!important;padding:0!important;align-self:stretch!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen .ljpc-mas-uefa{box-sizing:border-box!important;width:min(1392px,calc(100vw - 32px))!important;max-width:100%!important;min-width:0!important;margin:16px auto 28px!important;padding:0!important;align-self:center!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen .ljpc-mas-uefa :is(.ljpc-mas-quick,.ljpc-mas-main){box-sizing:border-box!important;width:100%!important;max-width:100%!important;margin-inline:0!important}

`;
const PC_MORE_NATIVE_V23B=`

html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen>section[data-ljpc-more-uefa]{box-sizing:border-box!important;display:block!important;position:relative!important;float:none!important;clear:both!important;margin:16px auto 28px!important;padding:0!important;flex:0 0 auto!important;align-self:center!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen>section[data-ljpc-more-uefa] :is(.ljpc-mas-quick,.ljpc-mas-main){box-sizing:border-box!important;width:100%!important;max-width:100%!important;margin-inline:0!important}

`;
const PC_GLOBAL_CHROME_V24=`
/* V24 shared navigation geometry from the verified home header. */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-login{height:40px!important;min-height:40px!important;font:500 14px/1 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{height:80px!important;min-height:80px!important;border-bottom:0!important;background:linear-gradient(100deg,#0639f5 0%,#061a9c 52%,#0a0b59 100%)!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{width:min(1392px,calc(100% - 48px))!important;height:80px!important;min-height:80px!important;gap:clamp(14px,2vw,38px)!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand{flex:0 0 auto!important;gap:6px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{width:40px!important;height:40px!important;min-width:40px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font:700 10px/1.12 Arial,sans-serif!important;letter-spacing:.025em!important;white-space:nowrap!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links{justify-content:space-between!important;gap:clamp(5px,1.25vw,24px)!important;padding:0!important;overflow-x:auto!important;scrollbar-width:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{font:400 clamp(12px,1.63vw,16px)/1.2 Arial,sans-serif!important;padding:0 3px!important;min-height:38px!important;height:38px!important;gap:4px!important;border-radius:4px!important}
@media(max-width:820px){ html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{width:calc(100% - 20px)!important;gap:8px!important;height:58px!important;min-height:58px!important}
 html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{height:58px!important;min-height:58px!important}
 html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{width:30px!important;height:30px!important;min-width:30px!important}
 html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font-size:8px!important}
 html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{font-size:12px!important;padding:0 4px!important}}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary .ljpc-u-chevron{display:block!important;width:12px!important;height:12px!important}

`;
const PC_LEGACY_SURFACES_V24A=`

/* V24a: PC owns the navigation even on legacy full-screen game routes. */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header{position:relative!important;z-index:2147483000!important;pointer-events:auto!important}
html.ljpc-unified-pc body.lj-desktop #ljr-route-loader{pointer-events:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="quizArena"] #v612-quiz-portal#v612-quiz-portal,html.ljpc-unified-pc body.lj-desktop[data-app-route="quiz"] #v612-quiz-portal#v612-quiz-portal{position:relative!important;inset:auto!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;transform:none!important;z-index:1!important;width:min(1392px,100%)!important;max-width:1392px!important;height:auto!important;min-height:650px!important;margin:0 auto!important;overflow:visible!important;flex:0 0 auto!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="quizArena"] #v612-quiz-portal#v612-quiz-portal>[data-v531-view="splash"]{height:clamp(650px,82vh,950px)!important;min-height:650px!important;max-height:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="quizArena"],html.ljpc-unified-pc body.lj-desktop[data-app-route="quiz"]{height:auto!important;max-height:none!important;overflow-y:auto!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="fantasyTeam"],html.ljpc-unified-pc body.lj-desktop.v587-fantasy-team-open{height:auto!important;min-height:100vh!important;max-height:none!important;overflow-y:auto!important;overscroll-behavior:auto!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="fantasyTeam"] #app#app,html.ljpc-unified-pc body.lj-desktop[data-app-route="fantasyTeam"] #screen#screen{display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;inset:auto!important;transform:none!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;flex:0 0 auto!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="fantasyTeam"] #screen#screen:has(#ljpc-fantasy-uefa){min-height:400px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="fantasyTeam"] #ljpc-fantasy-uefa#ljpc-fantasy-uefa{display:block!important;visibility:visible!important;height:auto!important;max-height:none!important}

`;
const PC_HISTORY_DATA_V25=`
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub{background:#f0f1f5!important;color:#26343a!important;padding-bottom:48px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-bound{width:min(1392px,calc(100% - 36px))!important;max-width:1392px!important;margin-inline:auto!important;min-width:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-pad-page{padding:38px 0 12px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-page-title{font:700 clamp(29px,4vw,42px)/1.15 Inter,Arial,sans-serif!important;color:#26343a!important;margin:0 0 25px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-two-col{display:grid!important;grid-template-columns:minmax(0,3.25fr) minmax(0,1fr)!important;gap:24px!important;align-items:start!important;padding-top:42px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub :is(.ljpc-uh-main-col,.ljpc-uh-side-col){min-width:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-hero-card{min-height:0!important;aspect-ratio:16/9!important;border-radius:12px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-seasons-bar{background:#08064e!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-seasons-inner{display:flex!important;gap:10px!important;align-items:center!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-season-rail{min-width:0!important;flex:1 1 auto!important;overflow-x:auto!important;scrollbar-width:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-season-chip{flex:0 0 clamp(92px,13vw,136px)!important;min-width:0!important;border:0!important;background:transparent!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-season-controls{display:flex!important;align-items:center!important;gap:8px!important;flex:0 0 auto!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-card-head{display:flex!important;justify-content:space-between!important;align-items:center!important;gap:10px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-arrows{display:inline-flex!important;gap:10px!important;margin-left:auto!important;flex-shrink:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-arrows button{display:grid!important;place-items:center!important;width:30px!important;height:30px!important;min-width:30px!important;border:1px solid #1641ba!important;border-radius:50%!important;background:white!important;color:#1641ba!important;padding:4px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-arrows svg{display:block!important;width:18px!important;height:18px!important;fill:none!important;stroke:currentColor!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub :is(.ljpc-uh-rank-grid4,.ljpc-uh-vid3-grid,.ljpc-uh-h2h-grid){display:flex!important;gap:24px!important;overflow-x:auto!important;scrollbar-width:none!important;scroll-snap-type:x proximity!important;align-items:stretch!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-card{flex:0 0 29%!important;min-width:0!important;scroll-snap-align:start!important;background:white!important;border-radius:12px!important;box-shadow:none!important;border:1px solid #e1e4eb!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-head{background:#080548!important;color:#fff!important;padding:16px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-head small{color:#fff!important;font-size:clamp(13px,1.8vw,20px)!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-top1{gap:8px!important;align-items:center!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-top1 strong{font-size:clamp(15px,2.1vw,24px)!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-rank-row{min-height:51px!important;border-bottom:1px solid #edf0f3!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-stat-block{margin:0 0 70px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-vid-card{flex:0 0 calc((100% - 48px)/3)!important;min-width:0!important;border-radius:12px!important;background:#fff!important;scroll-snap-align:start!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-h2h-item{flex:0 0 25%!important;min-width:0!important;background:#e5e7f0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-video-stage{display:grid!important;grid-template-columns:minmax(0,3fr) minmax(0,1fr)!important;gap:0!important;background:transparent!important;padding:0!important;border-radius:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-video-screen{aspect-ratio:16/9!important;height:auto!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-video-playlist{max-height:clamp(220px,40vw,580px)!important;overflow-y:auto!important;background:#080a20!important;gap:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-video-meta :is(h2,p,small){color:#26343a!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-vrail-sec{background:#fff!important;padding:24px 0!important;margin-top:20px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub :is(.ljpc-uh-cat-group,.ljpc-uh-az-section>.ljpc-uh-cat-heading){display:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-grid10{display:grid!important;grid-template-columns:repeat(10,minmax(0,1fr))!important;gap:clamp(8px,2vw,28px) 4px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-club10{min-width:0!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:10px 2px!important;min-height:108px!important;justify-content:flex-start!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-crest56{width:clamp(32px,5vw,56px)!important;height:clamp(32px,5vw,56px)!important;object-fit:contain!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-club10 b{white-space:normal!important;overflow-wrap:anywhere!important;font-size:clamp(9px,1.3vw,14px)!important;font-weight:500!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-letter-block{margin-bottom:40px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-honours-card{width:min(860px,100%)!important;margin-inline:0!important;background:#fff!important;padding:10px 22px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-honour-row summary{min-height:76px!important;gap:14px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-about-grid2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:24px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-about-card{display:grid!important;grid-template-columns:48% 52%!important;min-height:120px!important;background:white!important;border:1px solid #e1e4eb!important;border-radius:12px!important;overflow:hidden!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-about-card img{height:100%!important;min-height:120px!important;object-fit:cover!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-about-card b{font-weight:500!important;font-size:clamp(13px,2vw,20px)!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-club-tablebox, html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-table-scroll{background:white!important;border:1px solid #e1e4eb!important;border-radius:12px!important;padding:12px 20px!important;overflow-x:auto!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-club-table :is(th,td), html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-table :is(th,td){padding:15px 8px!important;border-bottom:1px solid #e7e9ee!important;color:#26343a!important;background:white!important}
html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-name{gap:10px!important}
html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-v25-team{display:block!important;font-size:11px!important;color:#667085!important;font-weight:400!important}
html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-explorer{background:#f0f1f5!important;border:0!important;box-shadow:none!important;padding:24px 0!important}
html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-filter{background:#fff!important;border-radius:999px!important;color:#344054!important}
html.ljpc-unified-pc.ljr-pc-datos-uefa body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-filter.active{border:1px solid #1641ba!important;color:#1641ba!important}
@media(max-width:600px){html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-grid10{grid-template-columns:repeat(5,minmax(0,1fr))!important}html.ljpc-unified-pc body.lj-desktop #screen#screen #ljpc-pc-history-hub .ljpc-uh-two-col{grid-template-columns:1fr!important}}
`;
const PC_CATEGORY_SURFACES_V26=`

html.ljpc-unified-pc body.lj-desktop .v26-global-bar{display:flex!important;justify-content:space-between!important;align-items:center!important;min-height:30px!important;background:#080808!important;color:white!important;padding:0 20px!important}
html.ljpc-unified-pc body.lj-desktop .v26-menu-toggle{background:transparent!important;border:0!important;color:white!important;font-size:12px!important;cursor:pointer!important}
html.ljpc-unified-pc body.lj-desktop .v26-global-bar .ljpc-u-login{background:transparent!important;color:white!important;border:0!important;min-height:30px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu{position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:20px 24px!important;background:#062338!important;color:#f4f9ff!important;border:0!important;overflow:auto!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu:not([open]){display:none!important}
html.ljpc-unified-pc body.lj-desktop .v26-menu-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:32px}
html.ljpc-unified-pc body.lj-desktop .v26-menu-grid{display:grid;grid-template-columns:46% 1fr;gap:7%;max-width:1392px;margin:auto}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu button{color:#f4f9ff!important;background:transparent!important;border:1px solid #476175!important;border-radius:10px;padding:14px;text-align:left;cursor:pointer}
html.ljpc-unified-pc body.lj-desktop .v26-menu-intro{background:#203b50;border-radius:8px;padding:22px;margin-bottom:30px}
html.ljpc-unified-pc body.lj-desktop .v26-menu-intro>div,html.ljpc-unified-pc body.lj-desktop .v26-menu-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
html.ljpc-unified-pc body.lj-desktop .v26-menu-cats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:30px}
html.ljpc-unified-pc body.lj-desktop .v26-menu-cats button{display:grid;justify-items:center;text-align:center!important;gap:10px}
html.ljpc-unified-pc body.lj-desktop .v26-menu-cats img{width:48px;height:48px;object-fit:contain}
html.ljpc-unified-pc body.lj-desktop .ljpc-v26-cat{display:inline-flex!important;align-items:center!important;gap:10px!important;font-size:14px!important;margin:10px 0 16px!important}
html.ljpc-unified-pc body.lj-desktop .ljpc-v26-cat select{background:white!important;color:#182c45!important;border:1px solid #bfc8d9!important;border-radius:8px!important;padding:8px 12px!important;max-width:100%!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen.v26-owned> :not(#v26-surface){display:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen.v26-owned{padding:0!important;background:#f0f1f5!important;width:100%!important;max-width:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen>#v26-surface{display:block!important;width:100%!important;max-width:none!important;box-sizing:border-box!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book{max-width:900px!important;width:80%!important;margin:0 auto!important;padding:48px 0!important;color:#26343a!important;font:18px/1.6 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book h1{font-size:clamp(28px,4vw,44px)!important;line-height:1.2}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book figure{margin:34px 0}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book figcaption{font-size:13px;color:#64748b}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-book button{background:transparent!important;color:#1641ba!important;border:0!important;text-decoration:underline;font-size:18px!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorers{background:#f0f1f5;color:#26343a;padding:20px 24px 48px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorers header{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#08054b;color:white;padding:12px 20px;border-radius:10px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-hero{background:linear-gradient(100deg,#102b9e,#08054b);border-radius:12px;margin:20px 0;overflow:hidden;padding:0}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-hero>img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;max-height:560px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row{display:flex;align-items:center;gap:12px;min-height:76px;background:white;color:#26343a;padding:12px;border-radius:12px;border:1px solid #e1e4eb;min-width:0}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row img,html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-initial{width:44px;height:44px;object-fit:cover;border-radius:50%;flex-shrink:0;background:#e7edf8;display:grid;place-items:center;color:#173679}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row>span:not(.v26-initial){flex:1;min-width:0}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row b,html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row small{display:block;overflow-wrap:anywhere}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row strong{color:#1641ba;text-align:center;font-size:23px;border-left:1px solid #e1e4eb;padding-left:12px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-row strong small{font-size:11px;font-weight:400}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-hero .v26-scorer-row{background:#08054b;color:white;border:0;border-radius:0}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-hero .v26-scorer-row strong{color:#00d9ff}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-gaming{background:#08054b;color:white;min-height:440px;padding:24px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-gaming header{background:linear-gradient(100deg,#0735ed,#08054b);padding:30px;border-radius:12px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-gaming nav{display:flex;gap:10px;margin-top:20px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-gaming button{background:#171864!important;border:1px solid #6971ad!important;color:#fff!important;border-radius:999px;padding:9px 16px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-gaming button[aria-pressed="true"]{color:#00d9ff!important;border-color:#00d9ff!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-game-grid{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-game-grid article{background:#13105d;padding:24px;border-radius:10px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance{max-width:none!important;width:100%!important;background:#fff!important;color:#26343a!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="safe-performance"] #screen#screen{width:100%!important;max-width:none!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-hero{height:clamp(320px,56vw,660px)!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-brand h1{font-size:clamp(32px,6vw,68px)!important;max-width:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-performance-controls{padding:12px 24px;background:#f0f1f5;color:#26343a;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-performance-controls button,html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-v26-all{background:white!important;border:1px solid #1641ba!important;color:#1641ba!important;border-radius:6px;padding:10px 14px;margin:5px}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-stories{background:#f0f1f5!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-story small{color:#26343a!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-feed{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:24px!important;background:white!important;padding:24px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-card{height:auto!important;aspect-ratio:2/3!important;border-radius:12px!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-card strong{font-size:clamp(12px,1.9vw,22px)!important;right:10px!important;left:10px!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout{width:100%!important;max-width:none!important;margin:0!important;border-radius:0!important;grid-template-columns:30% minmax(0,1fr)!important;min-height:85vh!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout .ljr-uefa-side{background:linear-gradient(180deg,#e3d4e9,#e5f2f9 55%,#ccefe9)!important;color:#12334a!important;-webkit-text-fill-color:#12334a!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout .ljr-uefa-side :is(b,p,span,button,.ljr-uefa-brand){color:#12334a!important;-webkit-text-fill-color:#12334a!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout .ljr-uefa-nav button.active{background:transparent!important;color:#075fa4!important;-webkit-text-fill-color:#075fa4!important;border-left-color:#075fa4!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout .v569-page{background:#fff!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-layout .v569-card{background:white!important;border:1px solid #e2e5eb!important;border-radius:0!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-carousel{display:flex!important;gap:24px!important;overflow-x:auto!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-card{flex:0 0 28%!important;min-width:0!important;background:#fff!important;border-radius:12px!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-cardhead{background:#08054b!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-rows>.ljr-uefa-row:first-child{background:#08054b!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #screen#screen .ljr-uefa-root .ljr-uefa-rows>.ljr-uefa-row:first-child :is(b,small,strong,span){color:white!important}
@media(max-width:600px){html.ljpc-unified-pc body.lj-desktop #screen#screen .v20-performance-feed{grid-template-columns:repeat(2,minmax(0,1fr))!important}html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-scorer-list,html.ljpc-unified-pc body.lj-desktop #screen#screen .v26-game-grid{grid-template-columns:1fr!important}}

`;
const PC_VIEWPORT_CHROME_V27B=`

/* V27b: identical viewport-owned geometry on every PC route.
   The old screen may have a desktop min-width even at 691px. */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header{box-sizing:border-box!important;width:100vw!important;max-width:100vw!important;min-width:0!important;flex:0 0 auto!important;margin:0!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header::before{box-sizing:border-box!important;height:40px!important;min-height:40px!important;font:500 14px/1 Arial,sans-serif!important;padding-inline:max(24px,calc((100% - 1392px)/2))!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{box-sizing:border-box!important;display:flex!important;width:100vw!important;max-width:100vw!important;min-width:0!important;height:80px!important;min-height:80px!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{box-sizing:border-box!important;display:flex!important;flex:0 0 auto!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:flex-start!important;width:min(1392px,calc(100vw - 48px))!important;max-width:min(1392px,calc(100vw - 48px))!important;min-width:0!important;margin:0 auto!important;padding:0!important;gap:clamp(14px,2vw,38px)!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand{box-sizing:border-box!important;display:inline-flex!important;flex:0 0 auto!important;width:auto!important;max-width:none!important;min-width:0!important;gap:6px!important;margin:0!important;padding:0!important;border:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{box-sizing:border-box!important;width:40px!important;height:40px!important;min-width:40px!important;max-width:40px!important;flex:0 0 40px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font:700 10px/1.12 Arial,sans-serif!important;letter-spacing:.025em!important;white-space:nowrap!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links{box-sizing:border-box!important;display:flex!important;flex:1 1 0px!important;width:0!important;max-width:100%!important;min-width:0!important;align-items:center!important;flex-wrap:nowrap!important;justify-content:space-between!important;gap:clamp(5px,1.25vw,24px)!important;padding:0!important;margin:0!important;overflow-x:auto!important;scrollbar-width:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>:is(button,details){box-sizing:border-box!important;flex:0 0 auto!important;width:auto!important;min-width:0!important;max-width:none!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;min-width:0!important;max-width:none!important;height:38px!important;min-height:38px!important;max-height:38px!important;padding:0 3px!important;border:0!important;margin:0!important;font:400 clamp(12px,1.63vw,16px)/1.2 Arial,sans-serif!important;letter-spacing:0!important;white-space:nowrap!important;gap:4px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary{gap:8px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary .ljpc-u-chevron{display:block!important;width:12px!important;height:12px!important;flex:0 0 12px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-login{position:absolute!important;height:40px!important;min-height:40px!important;font:500 14px/1 Arial,sans-serif!important}
@media(max-width:820px){
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{height:58px!important;min-height:58px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{width:calc(100vw - 20px)!important;max-width:calc(100vw - 20px)!important;height:58px!important;min-height:58px!important;gap:8px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand img{width:30px!important;height:30px!important;min-width:30px!important;max-width:30px!important;flex-basis:30px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-brand span{font-size:8px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button,html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary{font-size:12px!important;padding:0 4px!important}
}

`;
const PC_SINGLE_TOPBAR_V28=`
/* V28: suppress generated duplicate in the same important cascade layer. */
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header:has(>.v26-global-bar)::before{content:none!important;display:none!important;height:0!important;min-height:0!important;padding:0!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:space-between!important;position:relative!important;width:100%!important;height:36px!important;min-height:36px!important;max-height:36px!important;padding:0 max(24px,calc((100% - 1392px)/2))!important;margin:0!important;border:0!important;background:#000!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar>:is(.v26-menu-toggle,.ljpc-u-login){appearance:none!important;position:static!important;inset:auto!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;width:auto!important;height:36px!important;min-height:36px!important;max-height:36px!important;font:500 14px/1 Arial,sans-serif!important;letter-spacing:0!important;white-space:nowrap!important;color:#fff!important;background:transparent!important;border:0!important;margin:0!important;padding:0!important;gap:8px!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar>.ljpc-u-login>svg{display:block!important;width:23px!important;height:23px!important;flex:0 0 23px!important}
@media(max-width:820px){html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar{padding-inline:18px!important}html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar>:is(.v26-menu-toggle,.ljpc-u-login){font-size:12px!important}html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar>.ljpc-u-login>svg{width:18px!important;height:18px!important;flex-basis:18px!important}}
`;
const PC_ACCOUNT_MORE_V29=`
/* V29: account and More screenshot corrections; desktop only. */
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"],[data-app-route="pc-tools"],[data-app-route="more"]):has(> #ljpc-unified-pc-footer) > #app#app{flex:0 0 auto!important;min-height:0!important;height:auto!important;background:transparent!important}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen#screen{display:block!important;min-height:0!important;height:auto!important;max-height:none!important;padding:clamp(24px,4vw,48px) 16px!important;margin:0!important;background:#f4f6fb!important}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen#screen .v569-page{box-sizing:border-box!important;width:min(100%,660px)!important;max-width:660px!important;margin:0 auto!important;padding:clamp(20px,4vw,36px)!important;border-radius:12px!important;min-height:0!important;height:auto!important}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"]) #screen#screen#screen .v569-card{background:#fff!important;box-shadow:none!important;padding:clamp(16px,3vw,26px)!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check{display:grid!important;grid-template-columns:36px minmax(0,1fr)!important;align-items:center!important;gap:12px!important;min-height:54px!important;padding:10px 12px!important;margin:0!important;background:#f5f7fb!important;background-image:none!important;border:1px solid #dce3f0!important;border-radius:8px!important;color:#182b45!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check span b{display:block!important;color:#182b45!important;-webkit-text-fill-color:#182b45!important;font:600 14px/1.35 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check span small{display:block!important;color:#526174!important;-webkit-text-fill-color:#526174!important;font:400 12px/1.4 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check i{display:block!important;width:32px!important;height:19px!important;background:#8492a6!important;border:1px solid #8492a6!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check input:checked+i{background:#005ca9!important;border-color:#005ca9!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-check input:focus-visible+i{outline:3px solid #005ca9!important;outline-offset:3px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-field input::placeholder{color:#66758a!important;-webkit-text-fill-color:#66758a!important;opacity:1!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .v569-link{background:#fff!important;color:#005ca9!important;-webkit-text-fill-color:#005ca9!important;border:1px solid #005ca9!important;font:600 15px/1.3 Arial,sans-serif!important;min-height:46px!important;border-radius:6px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .ljr-uefa-layout{grid-template-columns:minmax(155px,30%) minmax(0,1fr)!important;min-height:0!important;border:0!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .ljr-uefa-layout .ljr-uefa-side{display:flex!important;flex-direction:column!important;padding:clamp(16px,3vw,32px)!important;background:linear-gradient(180deg,#e3d4e9,#e5f2f9 55%,#ccefe9)!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .ljr-uefa-layout .ljr-uefa-return:last-child{margin-top:auto!important;padding-top:24px!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop:is([data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen#screen{display:block!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa]{display:block!important;visibility:visible!important;opacity:1!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa] > .ljpc-mas-top{display:block!important;visibility:visible!important;opacity:1!important;height:auto!important;min-height:0!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa] > .ljpc-mas-menu{display:flex!important;visibility:visible!important;opacity:1!important;height:auto!important;min-height:48px!important;max-height:none!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa] > .ljpc-mas-main{display:block!important;visibility:visible!important;opacity:1!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa] .ljpc-mas-quick-icon svg{display:block!important;visibility:visible!important;opacity:1!important;color:#fff!important;stroke:#fff!important}
html.ljpc-unified-pc.ljpc-more-uefa-pc body.lj-desktop #screen#screen#screen > [data-ljpc-more-uefa] .ljpc-mas-quick-icon svg path{visibility:visible!important;opacity:1!important;fill:none!important;stroke:#fff!important}
@media(max-width:820px){html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .ljr-uefa-layout > .v569-page{padding:18px!important}html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #screen#screen#screen .ljr-uefa-layout .v569-card{padding:16px!important}}
`;

const PC_MENU_FOOTER_V30=`
/* V30: reference UEFA menu and short-account footer; desktop only. */
html.ljpc-unified-pc:has(#v26-global-menu[open]),html.ljpc-unified-pc body.lj-desktop:has(#v26-global-menu[open]){overflow:hidden!important;background:#062338!important;background-image:none!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu#v26-global-menu[open]{box-sizing:border-box!important;display:block!important;position:fixed!important;inset:0!important;margin:0!important;padding:0!important;width:100%!important;height:100dvh!important;min-height:100dvh!important;max-height:none!important;max-width:none!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;border:0!important;border-radius:0!important;background:#062338!important;background-image:none!important;box-shadow:none!important;color:#f4f9ff!important;font-family:Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu::backdrop{background:#062338!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-top{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:space-between!important;width:min(1392px,100%)!important;margin:0 auto!important;padding:clamp(10px,1.5vw,22px) clamp(16px,2.7vw,40px)!important;min-height:52px!important;font:500 clamp(12px,1.25vw,16px)/1.3 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-actions{display:flex!important;align-items:center!important;gap:12px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu button{box-sizing:border-box!important;font:400 clamp(13px,1.4vw,16px)/1.35 Arial,sans-serif!important;min-width:0!important;margin:0!important;text-transform:none!important;box-shadow:none!important;color:#f4f9ff!important;-webkit-text-fill-color:currentColor!important;white-space:normal!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-actions button{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;background:transparent!important;border:0!important;padding:0!important;height:36px!important;min-height:36px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu button[data-v26-close]{background:#1c394d!important;border-radius:50%!important;width:36px!important;min-width:36px!important;font-size:24px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-grid{box-sizing:border-box!important;width:min(1392px,100%)!important;max-width:1392px!important;display:grid!important;grid-template-columns:minmax(0,44%) minmax(0,1fr)!important;align-items:start!important;gap:clamp(22px,7vw,96px)!important;margin:0 auto!important;padding:clamp(24px,4vw,60px) clamp(16px,2.7vw,40px) 40px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-grid>section{min-width:0!important;background:transparent!important;border:0!important;padding:0!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu h1{font:500 clamp(23px,3.2vw,38px)/1.2 Arial,sans-serif!important;margin:0 0 18px!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu h2{font:500 clamp(18px,2.3vw,27px)/1.25 Arial,sans-serif!important;margin:0 0 16px!important;color:#fff!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-intro{background:#1c374b!important;border-radius:6px!important;padding:clamp(16px,2.5vw,32px)!important;margin:0 0 clamp(24px,4vw,48px)!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-intro h2{color:#bdcbd8!important;font:400 clamp(16px,2vw,22px)/1.25 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-intro>div{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px 18px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-intro button{background:transparent!important;border:0!important;border-radius:3px!important;text-align:left!important;padding:8px 0!important;min-height:30px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-links{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-links button{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:space-between!important;gap:8px!important;min-height:clamp(78px,12vw,124px)!important;padding:clamp(12px,1.6vw,22px)!important;border:1px solid #315268!important;border-radius:14px!important;background:transparent!important;text-align:left!important;font-size:clamp(14px,1.8vw,20px)!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu svg{display:block!important;width:clamp(22px,3vw,32px)!important;height:clamp(22px,3vw,32px)!important;flex:none!important;color:#d5e6ee!important;stroke:currentColor!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-cats{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:clamp(12px,2vw,24px) 8px!important;margin:0 0 30px!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-cats button{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;background:transparent!important;border:0!important;padding:10px 4px!important;min-height:104px!important;text-align:center!important;color:#c4d3de!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-cats img{display:block!important;width:clamp(40px,6vw,70px)!important;height:clamp(40px,6vw,70px)!important;object-fit:contain!important}
html.ljpc-unified-pc body.lj-desktop #v26-global-menu button:hover,html.ljpc-unified-pc body.lj-desktop #v26-global-menu button:focus-visible{background:#23485f!important;outline:2px solid #7cc8f2!important;outline-offset:2px!important}
@media(max-width:520px){html.ljpc-unified-pc body.lj-desktop #v26-global-menu .v26-menu-grid{grid-template-columns:minmax(0,1fr)!important;gap:32px!important}}
/* The real footer is last; short routes extend the content side, never leave a dark tail below. */
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"],[data-app-route="pc-tools"],[data-app-route="more"]):has(> #ljpc-unified-pc-footer) > #app#app{flex:1 0 auto!important;display:flex!important;flex-direction:column!important;min-height:0!important;height:auto!important;background:#f4f6fb!important}
html.ljpc-unified-pc body.lj-desktop:is([data-app-route="accountLogin"],[data-app-route="accountRegister"],[data-app-route="pc-tools"],[data-app-route="more"]) #screen#screen#screen{flex:1 0 auto!important}
html.ljpc-unified-pc body.lj-desktop:has(> #ljpc-unified-pc-footer) > #ljpc-unified-pc-footer#ljpc-unified-pc-footer{margin-top:auto!important;margin-bottom:0!important;padding-bottom:0!important}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-sponsor{background:#062338!important;background-image:none!important;padding:14px 16px!important;text-align:center!important}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer{background:#080b49!important;background-image:none!important;padding-bottom:0!important}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns{align-items:start!important;gap:clamp(10px,2vw,28px)!important}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footnote{padding:12px 0!important;margin-bottom:0!important}
`;


const PC_HEADER_EDGE_V31=`
/* V31: viewport edge coverage and UEFA reference colors, PC only.
   V31a: 11 gradient stops sampled from the supplied UEFA JPEG, black utility bar retained.
   V31b: fixed viewport ownership prevents legacy 1024px containers widening the header.
   Account content stays light; only its header is full-bleed. */
html.ljpc-unified-pc:has(body.lj-desktop[data-app-route^="account"]),
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"]{
 box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;padding-inline:0!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] :is(#app#app,.app-shell,#screen#screen,#ljpc-pc-top){
 box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] :is(#app#app,.app-shell){padding-inline:0!important;overflow:visible!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header{
 box-sizing:border-box!important;width:100vw!important;max-width:100vw!important;min-width:100vw!important;flex:0 0 auto!important;align-self:start!important;
 margin-inline:0!important;padding-inline:0!important;inset-inline:auto!important;transform:none!important;background:#010154!important;background-image:none!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{
 box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:none!important;margin-inline:0!important;padding-inline:0!important;
 background:#010154!important;background-image:linear-gradient(90deg,#0330f7 0%,#022de9 10%,#0127d7 20%,#0222c6 30%,#031eb9 40%,#0018a9 50%,#021398 60%,#021187 70%,#010a77 80%,#020767 90%,#010154 100%)!important;
 border:0!important;box-shadow:none!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-scorebar{background:#010154!important;background-image:linear-gradient(90deg,#0330f7 0%,#022de9 10%,#0127d7 20%,#0222c6 30%,#031eb9 40%,#0018a9 50%,#021398 60%,#021187 70%,#010a77 80%,#020767 90%,#010154 100%)!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar{background:#000!important;background-image:none!important;width:100%!important;max-width:none!important}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>button:not(.active),html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details:not([open])>summary:not(.active){
 background:transparent!important;background-image:none!important;color:#fff!important;-webkit-text-fill-color:#fff!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route^="account"] #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details:not([open])>summary{
 background:transparent!important;background-image:none!important;color:#fff!important;-webkit-text-fill-color:#fff!important;box-shadow:none!important;
}
html.ljpc-unified-pc body.lj-desktop #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details>summary .ljpc-u-chevron{color:inherit!important}
`;


const PC_REGISTER_EDGE_V32=`
/* V32: document-owned full bleed header; compact, legible two-column registration. */
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header{
 position:relative!important;order:-1000!important;align-self:flex-start!important;flex:0 0 auto!important;box-sizing:border-box!important;
 width:100vw!important;min-width:100vw!important;max-width:100vw!important;left:0!important;right:auto!important;margin:0!important;padding:0!important;overflow:visible!important;clip-path:none!important;transform:none!important;
}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header>.v26-global-bar{
 box-sizing:border-box!important;width:100%!important;min-width:100%!important;max-width:100%!important;
 background:#000!important;background-image:none!important;box-shadow:0 0 0 100vmax #000!important;clip-path:inset(0 -100vmax)!important;
}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{
 box-sizing:border-box!important;width:100%!important;min-width:100%!important;max-width:100%!important;
 background:#010154!important;background-image:linear-gradient(90deg,#0330f7 0%,#022de9 10%,#0127d7 20%,#0222c6 30%,#031eb9 40%,#0018a9 50%,#021398 60%,#021187 70%,#010a77 80%,#020767 90%,#010154 100%)!important;
 box-shadow:100vw 0 0 #010154,-100vw 0 0 #0330f7!important;
}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary{
 background:transparent!important;background-image:none!important;color:#fff!important;-webkit-text-fill-color:#fff!important;box-shadow:none!important;border:0!important;
}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary:is(.active,:hover,:focus-visible),html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"][open]>summary{
 color:#fff!important;background:transparent!important;text-decoration:underline!important;text-underline-offset:6px!important;
}
html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-links>details[data-ljpc-u-group="Más"]>summary :is(span,svg){color:inherit!important;-webkit-text-fill-color:currentColor!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen{
 padding:clamp(16px,2.6vw,32px) clamp(12px,2.5vw,32px)!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"]{
 box-sizing:border-box!important;display:block!important;width:min(100%,920px)!important;max-width:920px!important;min-width:0!important;
 padding:clamp(16px,3vw,32px)!important;margin:0 auto!important;height:auto!important;min-height:0!important;max-height:none!important;
}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-page-head{padding:0 0 18px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-page-head h1{font:700 clamp(24px,3vw,34px)/1.18 Arial,sans-serif!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-page-head p{font:400 15px/1.45 Arial,sans-serif!important;max-width:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-card{box-sizing:border-box!important;width:100%!important;max-width:100%!important;padding:clamp(12px,2vw,22px)!important;margin:0!important;min-height:0!important;height:auto!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-form{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:12px!important;align-items:start!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-form>*{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-field{display:grid!important;gap:5px!important;min-width:0!important;margin:0!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-field>span{font:700 12px/1.4 Arial,sans-serif!important;letter-spacing:.025em!important;white-space:normal!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-field>small{font:400 11px/1.4 Arial,sans-serif!important;color:#526174!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-field input{box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:100%!important;height:44px!important;min-height:44px!important;padding:0 12px!important;font:400 15px/1.2 Arial,sans-serif!important;border:1px solid #cbd5e1!important;border-radius:7px!important;background:#fff!important;background-image:none!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-inline{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:8px!important;background:transparent!important;background-image:none!important;border:0!important;padding:0!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-inline>button{min-width:72px!important;min-height:44px!important;padding:0 9px!important;font:600 12px/1.2 Arial,sans-serif!important;border-radius:7px!important;background:#010154!important;color:#fff!important;-webkit-text-fill-color:#fff!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-methods{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;margin:0 0 16px!important;padding:4px!important;border:1px solid #dce3f0!important;border-radius:8px!important;background:#f4f6fb!important;background-image:none!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-methods button{box-sizing:border-box!important;min-width:0!important;min-height:44px!important;height:44px!important;font:600 14px/1.2 Arial,sans-serif!important;border:1px solid #cbd5e1!important;border-radius:6px!important;color:#010154!important;-webkit-text-fill-color:#010154!important;background:#fff!important;box-shadow:none!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-methods button.active{background:#0330f7!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#0330f7!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-methods button span,html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-inline button span{color:inherit!important;-webkit-text-fill-color:currentColor!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-check{min-height:62px!important;padding:10px!important;align-self:stretch!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-check span b{font-size:13px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-check span small{font-size:11px!important}
html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] :is(.v569-primary,.v569-link){min-height:46px!important;height:auto!important;padding:12px!important;margin-top:12px!important;font:600 15px/1.3 Arial,sans-serif!important;box-shadow:none!important;border-radius:7px!important}
@media(min-width:640px){
 html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-form{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px 18px!important}
}
@media(max-width:639px){
 html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"]{padding:16px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-card{padding:12px!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="accountRegister"] #screen#screen#screen#screen .v569-page[data-v569-page="register"] .v569-methods button{font-size:13px!important}
}
`;

const PC_VIDEO_STORE_V33="\n/* V33: PC video rails and store/footer geometry, independent of APK. */\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-section,.v421-section,.v421-tv-rail,.v428-tv-section,.v427-tv-section,.v426-tv-section){\n box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;padding:16px clamp(12px,2vw,28px)!important;overflow:visible!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-row,.v421-tv-scroll,.v428-tv-row,.v427-tv-row,.v426-tv-row,.v17-tv-picks-track,.v421-tv-portrait-row,.v428-tv-portrait-row,.v427-tv-portrait-row,.v426-tv-portrait-row){\n display:flex!important;flex-wrap:nowrap!important;box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;gap:clamp(10px,1.25vw,18px)!important;margin:0!important;padding:2px 4px 10px!important;overflow-x:auto!important;overflow-y:hidden!important;touch-action:pan-x pan-y!important;scroll-snap-type:x proximity!important;scroll-padding-inline:4px!important;scrollbar-width:thin!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-row,.v421-tv-scroll,.v428-tv-row,.v427-tv-row,.v426-tv-row):has(> :is(.v421-tv-portrait-row,.v428-tv-portrait-row,.v427-tv-portrait-row,.v426-tv-portrait-row)){\n overflow:visible!important;padding:0!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media,.v421-tv-card,.v428-tv-card,.v427-tv-card,.v426-tv-card,.v443-tv-box){\n box-sizing:border-box!important;flex:0 0 clamp(190px,23vw,316px)!important;width:clamp(190px,23vw,316px)!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;scroll-snap-align:start!important;overflow:hidden!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-tv-portrait,.v428-tv-portrait,.v427-tv-portrait,.v426-tv-portrait,.v443-tv-portrait-box){\n box-sizing:border-box!important;flex:0 0 clamp(126px,15vw,208px)!important;width:clamp(126px,15vw,208px)!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;scroll-snap-align:start!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-art,.v421-tv-art,.v428-tv-art,.v427-tv-art,.v426-tv-art,.v443-tv-box-art){\n width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;aspect-ratio:16/9!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-tv-portrait-art,.v428-tv-portrait-art,.v427-tv-portrait-art,.v426-tv-portrait-art,.v443-tv-portrait-art){\n width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;aspect-ratio:3/4!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-copy,.v421-tv-copy,.v421-tv-portrait-copy,.v428-tv-copy,.v427-tv-copy,.v426-tv-copy,.v443-tv-box-copy){\n display:block!important;min-height:58px!important;height:auto!important;padding:9px!important;white-space:normal!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-copy,.v421-tv-copy,.v421-tv-portrait-copy,.v428-tv-copy,.v427-tv-copy,.v426-tv-copy,.v443-tv-box-copy) b{\n font-size:clamp(12px,1.15vw,15px)!important;line-height:1.25!important;white-space:normal!important;overflow-wrap:anywhere!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen :is(.v421-media-copy,.v421-tv-copy,.v421-tv-portrait-copy,.v428-tv-copy,.v427-tv-copy,.v426-tv-copy,.v443-tv-box-copy) small{\n font-size:clamp(10px,1vw,12px)!important;line-height:1.25!important;white-space:normal!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen .ljpc-v33-rail-controls{\n display:flex!important;gap:6px!important;margin-left:auto!important;align-items:center!important;flex:none!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen .ljpc-v33-rail-controls button{\n display:grid!important;place-items:center!important;width:34px!important;min-width:34px!important;height:34px!important;min-height:34px!important;padding:0!important;font-size:22px!important;line-height:1!important;border:1px solid #5875bb!important;border-radius:7px!important;background:#142764!important;color:white!important;cursor:pointer!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"]:has(> #ljpc-unified-pc-footer) > #app#app,\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] :is(.app-shell,#screen#screen#screen){\n flex:0 0 auto!important;height:auto!important;min-height:0!important;max-height:none!important;padding-bottom:0!important;margin-bottom:0!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"]:has(> #ljpc-unified-pc-footer) > #ljpc-unified-pc-footer#ljpc-unified-pc-footer{\n margin:12px 0 0!important;flex:0 0 auto!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] #screen#screen .v66-directory[data-v66-directory=\"store\"]{\n box-sizing:border-box!important;min-height:0!important;height:auto!important;max-height:none!important;width:100%!important;max-width:none!important;padding-bottom:12px!important;margin-bottom:0!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] #screen#screen .v989-store-categories{\n display:flex!important;flex-wrap:nowrap!important;box-sizing:border-box!important;min-width:0!important;max-width:100%!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:thin!important;padding:3px 4px 8px!important;gap:10px!important;touch-action:pan-x pan-y!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] #screen#screen .v989-store-categories > button{\n flex:0 0 auto!important;min-width:max-content!important;white-space:nowrap!important;min-height:44px!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] #screen#screen .v66-team-grid{\n display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;min-width:0!important;max-width:100%!important;margin-bottom:0!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"club-store\"] #screen#screen .v66-team-grid > .v66-team-card{\n box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:100%!important;min-height:70px!important;height:auto!important;overflow-wrap:anywhere!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer#ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns{\n box-sizing:border-box!important;width:min(1392px,calc(100% - 32px))!important;max-width:100%!important;grid-template-columns:minmax(0,1.4fr) repeat(4,minmax(0,1fr))!important;gap:clamp(8px,1.5vw,22px)!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer#ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns > section{\n grid-row:auto!important;grid-column:auto!important;min-width:0!important;\n}\nhtml.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer#ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns :is(h3,button,p){\n font-size:clamp(10px,1.15vw,14px)!important;line-height:1.4!important;white-space:normal!important;overflow-wrap:anywhere!important;\n}\n@media(max-width:550px){\n html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer#ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns{grid-template-columns:repeat(2,minmax(0,1fr))!important}\n html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-footer#ljpc-unified-pc-footer:not([data-ljpc-footer-variant]) .ljpc-u-footer-columns > .ljpc-u-footer-brand{grid-column:1/-1!important}\n}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen #v421-video-reference{width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;padding:12px 0!important;min-height:0!important}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen #v421-video-reference .v421-head{display:flex!important;justify-content:space-between!important;align-items:center!important}\nhtml.ljpc-unified-pc body.lj-desktop[data-app-route=\"video\"] #screen#screen #v421-video-reference .v421-section[data-ljpc-v33-duplicate]{display:none!important}";

function enhanceV33Rails(){
 const screen=document.getElementById('screen');
 if(!pc()||route()!=='video'||!screen)return;
 const sectionKey=title=>{const key=String(title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();if(['ver en tv','ver en vivo en liga juventino'].includes(key))return 'live';if(['liga juventino rosas','mejores momentos'].includes(key))return 'highlights';return key;};
 const mainKeys=new Set(Array.from(screen.querySelectorAll('.v421-tv-rail,.v428-tv-section,.v427-tv-section,.v426-tv-section')).filter(el=>el.getClientRects().length&&el.getBoundingClientRect().width>0).map(el=>sectionKey(el.querySelector('h3')?.textContent)));
 for(const legacy of screen.querySelectorAll('#v421-video-reference .v421-section'))legacy.toggleAttribute('data-ljpc-v33-duplicate',mainKeys.has(sectionKey(legacy.querySelector('h3')?.textContent)));
 const sections=screen.querySelectorAll('.v421-section,.v421-tv-rail,.v428-tv-section,.v427-tv-section,.v426-tv-section');
 for(const section of sections){
  const header=section.querySelector(':scope > header,:scope > .v421-head');
  const row=section.querySelector('.v421-tv-portrait-row,.v428-tv-portrait-row,.v427-tv-portrait-row,.v426-tv-portrait-row')||section.querySelector('.v421-media-row,.v421-tv-scroll,.v428-tv-row,.v427-tv-row,.v426-tv-row');
  if(!header||!row||header.querySelector('.ljpc-v33-rail-controls'))continue;
  const controls=document.createElement('span');controls.className='ljpc-v33-rail-controls';
  for(const step of [-1,1]){
   const button=document.createElement('button');button.type='button';button.textContent=step<0?'‹':'›';button.setAttribute('aria-label',step<0?'Cuadros anteriores':'Cuadros siguientes');
   button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();row.scrollBy({left:step*Math.max(120,row.clientWidth*.8),behavior:'smooth'});});
   controls.appendChild(button);
  }
  header.appendChild(controls);
 }
}


const PC_NARROW_NAV_V34=`
/* V34: six visible desktop navigation tabs on narrow forced-PC screens.
   The original mobile/APK shell and desktop widths above 520px are unchanged. */
@media(max-width:520px){
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav{
  display:block!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav>.ljpc-u-wrap{
  display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"brand" "links"!important;align-items:center!important;
  width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;
  margin:0!important;padding:8px 10px 10px!important;gap:5px!important;overflow:visible!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-brand{
  grid-area:brand!important;display:inline-flex!important;justify-self:start!important;width:auto!important;min-width:0!important;max-width:100%!important;height:32px!important;min-height:32px!important;gap:6px!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-brand img{width:30px!important;height:30px!important;min-width:30px!important;max-width:30px!important;flex:0 0 30px!important}
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-brand span{font:700 10px/1.15 Arial,sans-serif!important}
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-links{
  grid-area:links!important;box-sizing:border-box!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
  align-items:stretch!important;justify-items:stretch!important;gap:3px 4px!important;width:100%!important;min-width:0!important;max-width:100%!important;
  height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-links>:is(button,details){
  box-sizing:border-box!important;min-width:0!important;max-width:100%!important;width:100%!important;margin:0!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-links>button,
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-links>details>summary{
  box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;
  width:100%!important;min-width:0!important;max-width:100%!important;height:40px!important;min-height:40px!important;max-height:none!important;
  padding:4px 2px!important;gap:3px!important;font:500 12px/1.15 Arial,sans-serif!important;white-space:nowrap!important;
 }
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-nav .ljpc-u-links>details>summary .ljpc-u-chevron{width:10px!important;height:10px!important;flex:0 0 10px!important}
 html.ljpc-unified-pc body.lj-desktop > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header:has(>.v26-global-bar) .ljpc-u-nav .ljpc-u-login{display:none!important}
}
@media(max-width:820px){
 /* Score carousel: arrows flank the scrollable rail, and the complete action
    gets its own compact row instead of stealing the width of the match cards. */
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-score-wrap{display:grid!important;grid-template-columns:30px minmax(0,1fr) 30px!important;grid-template-areas:"prev scores next" "all all all"!important;box-sizing:border-box!important;width:calc(100% - 20px)!important;max-width:calc(100% - 20px)!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;gap:5px!important;padding:8px 0!important;margin:0 auto!important;align-items:center!important;overflow:visible!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow{width:30px!important;min-width:30px!important;max-width:30px!important;height:30px!important;min-height:30px!important;margin:0!important;position:static!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow[data-ljpc-fixture-step="-1"]{grid-area:prev!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-fixture-arrow[data-ljpc-fixture-step="1"]{grid-area:next!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-matchlist{grid-area:scores!important;display:flex!important;width:100%!important;min-width:0!important;max-width:100%!important;height:auto!important;min-height:76px!important;max-height:none!important;gap:6px!important;overflow-x:auto!important;overflow-y:hidden!important;overscroll-behavior-x:contain!important;scroll-snap-type:x proximity!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-match{flex:0 0 132px!important;scroll-snap-align:start!important}
 html.ljpc-unified-pc body.lj-desktop[data-app-route="home"] > #ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header#ljpc-unified-pc-header .ljpc-u-all{grid-area:all!important;justify-self:end!important;position:static!important;min-width:0!important;max-width:100%!important;margin:0!important;white-space:normal!important;height:auto!important;min-height:28px!important;padding:4px 9px!important;font-size:11px!important}

}
`;

const MASTER_LOCK_CSS=`@layer ljr-mobile-shell { ${CORE_RULES}\n${PC_REFERENCE_V8}\n${PC_FOUR_SCREENS_V9}\n${PC_SIMULATOR_V10}\n${PC_TV_REA_V12}\n${PC_TV_LOWER_V14}\n${PC_DRAWS_LOWER_V15}\n${PC_SIMULATOR_V16}\n${PC_SIM_COLORS_V18}\n${PC_SIM_CONTROLS_V19}\n${PC_FANTASY_LAYOUT_V20}\n${PC_FANTASY_V20}\n${PC_FOOTER_STORE_V21}\n${PC_MAS_V22}\n${PC_MORE_MENU_V23}\n${PC_MORE_WIDTH_V23A}\n${PC_MORE_NATIVE_V23B}\n${PC_GLOBAL_CHROME_V24}\n${PC_HISTORY_DATA_V25}\n${PC_LEGACY_SURFACES_V24A}\n${PC_CATEGORY_SURFACES_V26}\n${PC_VIEWPORT_CHROME_V27B}\n${PC_SINGLE_TOPBAR_V28}\n${PC_ACCOUNT_MORE_V29}\n${PC_MENU_FOOTER_V30}\n${PC_HEADER_EDGE_V31}\n${PC_REGISTER_EDGE_V32}\n${PC_VIDEO_STORE_V33}\n${PC_NARROW_NAV_V34} }\n${CORE_RULES}\n${PC_REFERENCE_V8}\n${PC_FOUR_SCREENS_V9}\n${PC_SIMULATOR_V10}\n${PC_TV_REA_V12}\n${PC_TV_LOWER_V14}\n${PC_DRAWS_LOWER_V15}\n${PC_SIMULATOR_V16}\n${PC_SIM_COLORS_V18}\n${PC_SIM_CONTROLS_V19}\n${PC_FANTASY_LAYOUT_V20}\n${PC_FANTASY_V20}\n${PC_FOOTER_STORE_V21}\n${PC_MAS_V22}\n${PC_MORE_MENU_V23}\n${PC_MORE_WIDTH_V23A}\n${PC_MORE_NATIVE_V23B}\n${PC_GLOBAL_CHROME_V24}\n${PC_HISTORY_DATA_V25}\n${PC_LEGACY_SURFACES_V24A}\n${PC_CATEGORY_SURFACES_V26}\n${PC_VIEWPORT_CHROME_V27B}\n${PC_SINGLE_TOPBAR_V28}\n${PC_ACCOUNT_MORE_V29}\n${PC_MENU_FOOTER_V30}\n${PC_HEADER_EDGE_V31}\n${PC_REGISTER_EDGE_V32}\n${PC_VIDEO_STORE_V33}\n${PC_NARROW_NAV_V34}`;

const IFRAME_HOME_UEFA_CSS=`
html.ljpc-embedded-home #root .ucl [data-name="stories list container"]{
  width:min(1392px,calc(100% - 40px))!important;max-width:1392px!important;margin:8px auto 12px!important;
}
html.ljpc-embedded-home #root .ucl [data-name="stories wrapper"]{
  gap:16px!important;justify-content:space-between!important;
}
html.ljpc-embedded-home #root .ucl [data-name="stories wrapper"] > a{
  flex:0 0 92px!important;width:92px!important;min-width:92px!important;max-width:92px!important;font-size:12.5px!important;
}
html.ljpc-embedded-home #root .ucl [data-name="story ring"]{
  width:84px!important;height:84px!important;min-width:84px!important;min-height:84px!important;
  max-width:84px!important;max-height:84px!important;
}
html.ljpc-embedded-home #root .ucl [data-name="hero section container"]{
  display:grid!important;grid-template-columns:minmax(0,2fr) minmax(320px,1fr)!important;
  gap:22px!important;width:min(1392px,calc(100% - 40px))!important;max-width:1392px!important;
  height:auto!important;min-height:0!important;max-height:none!important;
  margin:12px auto!important;padding:8px 0 18px!important;position:relative!important;clear:both!important;
}
html.ljpc-embedded-home #root .ucl [data-name="featured hero article card"]{
  height:420px!important;min-height:420px!important;max-height:420px!important;border-radius:14px!important;
}
html.ljpc-embedded-home #root .ucl [data-name="featured hero article card"] img{
  height:100%!important;max-height:420px!important;object-fit:cover!important;
}
html.ljpc-embedded-home #root .ucl :is([data-name="moments section container"],[data-name="news section container"],[data-name="video section container"]){
  position:relative!important;clear:both!important;height:auto!important;min-height:0!important;max-height:none!important;
}
`;

function ensureContextualSubnav(){
 document.getElementById('ljpc-rea-tools-strip')?.remove();
 document.getElementById('ljpc-rea-apk-page-hub')?.remove();
 if(!pc()||!document.body){
  document.getElementById('ljpc-contextual-sec-bar')?.remove();
  return;
 }
 const header=document.getElementById('ljpc-unified-pc-header');
 if(!header)return;
 const r=route();
 /* En Inicio (home), Cuenta (account*) o Historia (que ya tiene su propia barra #ljpc-pc-history-hub), no mostrar sub-barra extra */
 if(r==='home'||r==='pc-simulator'||r.startsWith('account')||['history','teams','news','about'].includes(r)){
  document.getElementById('ljpc-contextual-sec-bar')?.remove();
  return;
 }
 const group=Object.values(SECTION_SUBNAVS).find(g=>g.routes.includes(r));
 if(!group){
  document.getElementById('ljpc-contextual-sec-bar')?.remove();
  return;
 }
 let bar=document.getElementById('ljpc-contextual-sec-bar');
 if(!bar){
  bar=document.createElement('nav');
  bar.id='ljpc-contextual-sec-bar';
  bar.setAttribute('aria-label','Sub-secciones del apartado actual');
  header.insertAdjacentElement('afterend',bar);
 }
 if(bar.dataset.route===r && bar.firstElementChild)return;
 bar.dataset.route=r;
 bar.innerHTML='<div class="ljpc-ctx-inner">'+
  '<span class="ljpc-ctx-kicker">'+group.label+':</span>'+
  group.items.map(([icon,label,to])=>
   '<button type="button" class="'+(r===to?'is-active':'')+'" data-ljpc-u-go="'+to+'">'+
    '<span aria-hidden="true">'+icon+'</span><span>'+label+'</span>'+
   '</button>'
  ).join('')+
 '</div>';
}

function ensureMasterLock(){
 if(!pc()){
   document.getElementById('ljpc-rea-uefa-master-lock')?.remove();
   document.getElementById('ljpc-rea-tools-strip')?.remove();
   document.getElementById('ljpc-contextual-sec-bar')?.remove();
   return;
 }
 if(route()!=='home')document.documentElement.classList.remove('ljpc-forced-handset');
 // Mantener el viewport elegido por el modo PC, sin forzar 1280px.
 let style=document.getElementById('ljpc-rea-uefa-master-lock');
 if(!style){
   style=document.createElement('style');
   style.id='ljpc-rea-uefa-master-lock';
   style.textContent=MASTER_LOCK_CSS;
   document.head?.appendChild(style);
 }
 ensureContextualSubnav();
 const frame=document.getElementById('ljpc-exact-html-home');
 try{
   const doc=frame?.contentDocument;
   if(doc?.head){
     if(doc.getElementById('ljpc-local-editorial-20261213')){
       doc.getElementById('ljpc-rea-iframe-home-lock')?.remove();
       doc.getElementById('ljpc-handset-iframe-styles')?.remove();
       doc.getElementById('ljpc-forced-handset-iframe-style')?.remove();
     }else if(!doc.getElementById('ljpc-rea-iframe-home-lock')){
       const s=doc.createElement('style');
       s.id='ljpc-rea-iframe-home-lock';
       s.textContent=IFRAME_HOME_UEFA_CSS;
       doc.head.appendChild(s);
       const inner=doc.defaultView;
       inner?.requestAnimationFrame?.(()=>inner.dispatchEvent(new inner.Event('resize')));
     }
   }
 }catch(_){}
}

// V34a: explicitly apply the compact layout after route-specific chrome has rendered.
const narrowNavOriginal=new Map();
function fitNarrowPCNav(){
 const header=document.getElementById('ljpc-unified-pc-header');
 const narrow=pc()&&header&&window.innerWidth<=520;
 if(!narrow){
  for(const [el,props] of narrowNavOriginal){
   for(const [key,[value,priority]] of props){
    if(value)el.style.setProperty(key,value,priority);else el.style.removeProperty(key);
   }
  }
  narrowNavOriginal.clear();return;
 }
 for(const el of narrowNavOriginal.keys())if(!el.isConnected)narrowNavOriginal.delete(el);
 const apply=(el,values)=>{
  if(!el)return;
  if(!narrowNavOriginal.has(el))narrowNavOriginal.set(el,new Map());
  const prior=narrowNavOriginal.get(el);
  for(const [key,value] of Object.entries(values)){
   if(!prior.has(key))prior.set(key,[el.style.getPropertyValue(key),el.style.getPropertyPriority(key)]);
   if(el.style.getPropertyValue(key)!==value||el.style.getPropertyPriority(key)!=='important')el.style.setProperty(key,value,'important');
  }
 };
 const nav=header.querySelector('.ljpc-u-nav'),wrap=nav?.querySelector('.ljpc-u-wrap'),links=wrap?.querySelector('.ljpc-u-links');
 apply(nav,{'display':'block','height':'auto','min-height':'0px','max-height':'none','overflow':'visible'});
 apply(wrap,{'display':'grid','grid-template-columns':'minmax(0, 1fr)','grid-template-areas':'"brand" "links"','box-sizing':'border-box','width':'100%','max-width':'100%','min-width':'0px','height':'auto','min-height':'0px','max-height':'none','padding':'8px 10px 10px','margin':'0px','gap':'5px','overflow':'visible'});
 apply(wrap?.querySelector('.ljpc-u-brand'),{'grid-area':'brand','justify-self':'start','width':'auto','height':'32px','min-height':'32px'});
 if(header.querySelector('.v26-global-bar'))apply(wrap?.querySelector('.ljpc-u-login'),{'display':'none'});
 apply(links,{'grid-area':'links','display':'grid','grid-template-columns':'repeat(3, minmax(0, 1fr))','width':'100%','min-width':'0px','max-width':'100%','height':'auto','min-height':'0px','max-height':'none','gap':'3px 4px','padding':'0px','margin':'0px','overflow':'visible','align-items':'stretch','justify-items':'stretch'});
 for(const item of links?.children||[]){
  apply(item,{'width':'100%','min-width':'0px','max-width':'100%','margin':'0px'});
  const control=item.tagName==='DETAILS'?item.querySelector('summary'):item;
  apply(control,{'display':'flex','box-sizing':'border-box','align-items':'center','justify-content':'center','height':'40px','min-height':'40px','max-height':'none','width':'100%','min-width':'0px','max-width':'100%','padding':'4px 2px','gap':'3px','font-size':'12px','white-space':'nowrap'});
 }
}

function adjust(){
 ensureMasterLock();
 fitNarrowPCNav();
 enhanceV33Rails();
 const footer=document.getElementById('ljpc-unified-pc-footer');
 if(!pc()){if(footer)footer.style.removeProperty('--ljpc-footer-clearance');return}
 const screen=document.getElementById('screen');
 if(!footer||!screen)return;
 if(footer.style.getPropertyValue('--ljpc-footer-clearance')!=='0px')footer.style.setProperty('--ljpc-footer-clearance','0px');
 if(footer.parentElement!==document.body||footer!==document.body.lastElementChild){
   document.body.appendChild(footer);
 }
}

function schedule(){
 if(queued)return;queued=true;
 requestAnimationFrame(()=>{queued=false;adjust()});
}
function start(){
 if(watching)return;watching=true;
 const screen=document.getElementById('screen');
 if(!screen)return;
 const observer=new MutationObserver(schedule);
 observer.observe(screen,{childList:true,subtree:false});
 const railObserver=new MutationObserver(records=>{if(pc()&&route()==='video'&&records.some(record=>Array.from(record.addedNodes).some(node=>node.nodeType===1&&!node.closest?.('.ljpc-v33-rail-controls')&&(node.matches?.('.v421-section,.v421-tv-rail,.v428-tv-section,.v427-tv-section,.v426-tv-section')||node.querySelector?.('.v421-section,.v421-tv-rail,.v428-tv-section,.v427-tv-section,.v426-tv-section')))))schedule();});
 railObserver.observe(screen,{childList:true,subtree:true});
 if(typeof ResizeObserver!=='undefined'){
  ro=new ResizeObserver(schedule);
  ro.observe(screen);
  const app=document.getElementById('app');
  if(app)ro.observe(app);
 }
 let lastViewportWidth=window.innerWidth;
 window.addEventListener('resize',()=>{
  if(route()==='home'&&lastViewportWidth===window.innerWidth)return;
  lastViewportWidth=window.innerWidth;schedule();
 });
 window.addEventListener('load',schedule);
 window.addEventListener('hashchange',schedule);
 document.addEventListener('load',e=>{if(e.target?.id==='ljpc-exact-html-home')schedule()},true);
 schedule();
 setTimeout(schedule,600);setTimeout(schedule,1800);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();
