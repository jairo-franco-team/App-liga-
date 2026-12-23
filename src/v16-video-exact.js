const V16_VIDEO_HERO='https://skyagent-artifacts.skywork.ai/image/5221463659472822263/2100485172215463936/2100485172215463937.png';
const V16_VIDEO_SHOW='https://skyagent-artifacts.skywork.ai/image/5221463659472822263/2100485077397905408/2100485077397905409.png';
const V16_VIDEO_LOGO='https://d2ol7oe51mr4n9.cloudfront.net/user_3JNvttsAwr0QjxhuX5O1uaa9bvv/720d1f82-1d59-4a7a-af69-9e7e8da0250a.png';
const V16_VIDEO_LOGO_FALLBACK=new URL('../assets/reference/predictor-v36/liga-crest-white.webp',import.meta.url).href;

const V16_EDITOR_PICKS=[
  {image:V16_VIDEO_SHOW,title:'GOLES CLÁSICOS',sub:'Jornada 2',watch:'Goles clásicos de la liga'},
  {image:V16_VIDEO_HERO,title:'EL SHOW DE LA LIGA',sub:'Nuevo episodio',watch:'El Show de la Liga'},
  {image:V16_VIDEO_SHOW,title:'MOMENTOS',sub:'Mejores jugadas',watch:'Momentos de la Liga'},
  {image:V16_VIDEO_HERO,title:'ATAJADAS',sub:'Porteros de la jornada',watch:'Grandes atajadas'},
  {image:V16_VIDEO_SHOW,title:'RESUMEN',sub:'Partido de la semana',watch:'Resumen del partido'}
];

const V16_VIDEO_SLIDES=[
  {
    image:V16_VIDEO_HERO,
    alt:'Futbolista ficticio de Liga Juventino bajo la lluvia',
    title:'REPETICIÓN<br>DEL PARTIDO',
    desc:'Revive los 90 minutos de la Liga Municipal de Fútbol de Juventino Rosas, Guanajuato.',
    watch:'Repetición del partido',
    cta:'▶ &nbsp;Ver ahora',
    secondary:'Partido de la semana'
  },
  {
    image:V16_VIDEO_SHOW,
    alt:'Jugadores ficticios de Liga Juventino',
    title:'EL SHOW<br>DE LA LIGA',
    desc:'Resumen de la jornada, goles, jugadas y protagonistas de nuestra Liga Municipal.',
    watch:'El Show de la Liga',
    cta:'▶ &nbsp;Ver episodio',
    secondary:'Última jornada'
  },
  {
    image:V16_VIDEO_HERO,
    alt:'Acción ficticia de Liga Juventino',
    title:'GOLES DE<br>LA JORNADA',
    desc:'Mira los goles y las mejores definiciones de los partidos más recientes de la liga.',
    watch:'Goles de la jornada',
    cta:'▶ &nbsp;Ver ahora',
    secondary:'Goleadores'
  },
  {
    image:V16_VIDEO_SHOW,
    alt:'Jugadores ficticios de Liga Juventino',
    title:'GRANDES<br>ATAJADAS',
    desc:'Las mejores intervenciones de los porteros de la Liga Juventino en un solo lugar.',
    watch:'Grandes atajadas',
    cta:'▶ &nbsp;Ver ahora',
    secondary:'Momentos'
  },
  {
    image:V16_VIDEO_HERO,
    alt:'Momento ficticio de Liga Juventino',
    title:'MOMENTOS<br>DE LA LIGA',
    desc:'Revive las jugadas, festejos y acciones que marcaron la jornada.',
    watch:'Momentos de la Liga',
    cta:'▶ &nbsp;Ver ahora',
    secondary:'Ver momentos'
  }
];

let v16Slide=0;
let v16AutoTimer=null;
let v16TouchStartX=null;
let v16TouchStartY=null;
let v16LoadedOnce=false;

function v16IsVideo(){
  return (location.hash.replace(/^#\/?/,'').split('?')[0]||'home')==='video';
}

function v16DotsMarkup(){
  return V16_VIDEO_SLIDES.map((_,i)=>
    '<button type="button" class="v17-tv-dot'+(i===v16Slide?' active':'')+'" data-v16-slide="'+i+'" aria-label="Ir al contenido '+(i+1)+'"></button>'
  ).join('');
}

function v16PicksMarkup(){
  return V16_EDITOR_PICKS.map((item,i)=>`
    <button type="button" class="v17-tv-pick" data-v16-pick="${i}" data-v16-watch="${item.watch}" aria-label="${item.title}">
      <img src="${item.image}" alt="">
      <span class="v17-tv-pickshade" aria-hidden="true"></span>
      <span class="v17-tv-pickcopy"><b>${item.title}</b><small>${item.sub}</small></span>
      <span class="v17-tv-picklogin">▶ Ver</span>
    </button>`).join('');
}

function v16VideoMarkup(){
  const slide=V16_VIDEO_SLIDES[v16Slide];
  return `
    <section class="v17-tv" aria-label="Liga Juventino TV">
      <div class="v17-tv-hero" data-v16-carousel>
        <img class="v17-tv-heroimage" src="${slide.image}" alt="${slide.alt}">

        <div class="v17-tv-loading" aria-hidden="true"><span></span></div>

        <div class="v17-tv-brand" aria-label="Liga Juventino TV">
          <img class="v17-tv-logo" src="${V16_VIDEO_LOGO}" alt="Liga Municipal de Fútbol Juventino Rosas">
          <span class="v17-tv-brandline" aria-hidden="true"></span>
          <strong class="v17-tv-brandtext">LIGA<br>JUVENTINO <em>TV</em></strong>
        </div>

        <button class="v17-tv-profile" data-v16-route="profile" aria-label="Perfil">
          <img class="v17-tv-profile-icon" src="./profile-tv-reference.svg" alt="">
        </button>

        <div class="v17-tv-title">
          <h1>${slide.title}</h1>
          <p>${slide.desc}</p>
        </div>

        <div class="v17-tv-actions">
          <button class="v17-tv-cta" data-v16-watch="${slide.watch}">${slide.cta}</button>
          <button class="v17-tv-cta secondary" data-v16-secondary>${slide.secondary}</button>
        </div>

        <div class="v17-tv-dots" aria-label="Carrusel de contenidos">${v16DotsMarkup()}</div>
      </div>

      <div class="v17-tv-content">
        <h2>Selección de la liga</h2>
        <div class="v17-tv-picks" aria-label="Selección de vídeos">
          <div class="v17-tv-picks-track" data-v16-picks-track>
            ${v16PicksMarkup()}
          </div>
        </div>
      </div>
    </section>`;
}

function v16SyncProfile(){
  const button=document.querySelector('body > .v17-tv-profile[data-v16-pinned]')||document.querySelector('.v17-tv-profile');
  if(!button) return;
  let account=null;
  try{account=window.LJR_V569_AUTH?.currentAccount?.()||window.LJR_MAIN_ROUTE?.state?.user||null}catch(_){}
  const photo=account&&(account.avatar||account.photoURL||account.picture);
  const gamer=account&&/^gamer:[0-8]$/.test(account.avatarPreset||'');
  if(photo){
    let img=button.querySelector('img.ljr-profile-image');
    if(!img){
      img=document.createElement('img');
      img.className='ljr-profile-image v17-tv-profile-photo';
      img.alt='Mi perfil';
      button.replaceChildren(img);
    }
    if(img.getAttribute('src')!==String(photo))img.setAttribute('src',String(photo));
    button.classList.add('has-account-avatar');
  }else if(gamer&&window.LJR_CHROME?.avatar){
    const html=window.LJR_CHROME.avatar(account);
    if(button.innerHTML!==html)button.innerHTML=html;
    button.classList.add('has-account-avatar');
  }else{
    const fallback='<img class="v17-tv-profile-icon" src="./profile-tv-reference.svg" alt="">';
    const existing=button.querySelector('img.v17-tv-profile-icon');
    if(!existing||button.children.length!==1||existing.src!==new URL('./profile-tv-reference.svg',location.href).href)button.innerHTML=fallback;
    button.classList.remove('has-account-avatar');
  }
  button.setAttribute('aria-label',account?'Mi perfil':'Perfil');
}


function v16SyncTvOverlayProfile(){
  const button=document.querySelector('.v408-tv-profile');
  if(!button) return;
  let account=null;
  try{account=window.LJR_V569_AUTH?.currentAccount?.()||window.LJR_MAIN_ROUTE?.state?.user||null}catch(_){}
  if(!account){
    try{
      const auth=JSON.parse(localStorage.getItem('ljr-auth-v569')||'{}');
      account=Array.isArray(auth.accounts)?auth.accounts.find(x=>x&&x.id===auth.currentId)||null:null;
    }catch(_){}
  }
  if(!account){
    button.classList.remove('v16-tv-overlay-account','has-account-avatar');
    button.setAttribute('aria-label','Perfil');
    return;
  }

  const photo=String(account.avatar||account.photoURL||account.picture||'').trim();
  if(photo){
    let img=button.querySelector(':scope > img.v16-tv-overlay-photo');
    if(!img){
      img=document.createElement('img');
      img.className='v16-tv-overlay-photo ljr-profile-image';
      img.alt='Mi perfil';
      img.decoding='async';
      button.replaceChildren(img);
    }
    if(img.getAttribute('src')!==photo) img.src=photo;
  }else if(window.LJR_CHROME?.avatar){
    const html=window.LJR_CHROME.avatar(account);
    if(html&&button.innerHTML!==html) button.innerHTML=html;
  }else{
    let initial=button.querySelector(':scope > .v16-tv-overlay-initial');
    if(!initial){
      initial=document.createElement('span');
      initial.className='v16-tv-overlay-initial';
      button.replaceChildren(initial);
    }
    initial.textContent=(String(account.name||account.alias||'U').trim().charAt(0)||'U').toUpperCase();
  }

  button.classList.add('v16-tv-overlay-account','has-account-avatar');
  button.setAttribute('aria-label','Mi perfil');
  button.title=account.name||account.alias||'Mi perfil';

  if(!document.getElementById('v16-tv-overlay-profile-style')){
    const style=document.createElement('style');
    style.id='v16-tv-overlay-profile-style';
    style.textContent=
      '.v408-tv-profile.v16-tv-overlay-account{width:27px!important;height:27px!important;border-radius:50%!important;overflow:hidden!important;border:1px solid rgba(255,255,255,.94)!important;background:#0b2c9f!important;box-shadow:0 0 0 1px rgba(64,218,255,.22)!important}'+
      '.v408-tv-profile.v16-tv-overlay-account>img,.v408-tv-profile.v16-tv-overlay-account img{display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;object-fit:cover!important;object-position:center!important}'+
      '.v408-tv-profile.v16-tv-overlay-account>:not(img){width:100%!important;height:100%!important;margin:0!important;border-radius:50%!important;overflow:hidden!important}'+
      '.v16-tv-overlay-initial{display:grid!important;place-items:center!important;color:#fff!important;font:900 12px/1 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;background:linear-gradient(145deg,#1d73ff,#091b88)!important}';
    document.head.appendChild(style);
  }
}

function v16ApplySlide(animate=true){
  const root=document.querySelector('.v17-tv');
  if(!root) return;
  const slide=V16_VIDEO_SLIDES[v16Slide];
  const hero=root.querySelector('.v17-tv-hero');
  const image=root.querySelector('.v17-tv-heroimage');
  const title=root.querySelector('.v17-tv-title h1');
  const desc=root.querySelector('.v17-tv-title p');
  const primary=root.querySelector('.v17-tv-cta[data-v16-watch]');
  const secondary=root.querySelector('[data-v16-secondary]');
  if(!image||!title||!desc||!primary||!secondary) return;

  if(animate){hero?.classList.add('is-changing');v16SyncOriginalHeaderArtwork(hero)}
  window.setTimeout(()=>{
    image.src=slide.image;
    image.alt=slide.alt;
    title.innerHTML=slide.title;
    desc.textContent=slide.desc;
    primary.dataset.v16Watch=slide.watch;
    primary.innerHTML=slide.cta;
    secondary.textContent=slide.secondary;
    root.querySelectorAll('.v17-tv-dot').forEach((dot,i)=>dot.classList.toggle('active',i===v16Slide));
    v16SyncOriginalHeaderArtwork(hero);
    if(animate) requestAnimationFrame(()=>{hero?.classList.remove('is-changing');v16SyncOriginalHeaderArtwork(hero)});
  },animate?120:0);
}

function v16Next(step=1){
  v16Slide=(v16Slide+step+V16_VIDEO_SLIDES.length)%V16_VIDEO_SLIDES.length;
  v16ApplySlide(true);
  v16RestartAuto();
}

function v16GoTo(index){
  const n=Number(index);
  if(!Number.isInteger(n)||n<0||n>=V16_VIDEO_SLIDES.length||n===v16Slide) return;
  v16Slide=n;
  v16ApplySlide(true);
  v16RestartAuto();
}

function v16StartAuto(){
  if(v16AutoTimer||!v16IsVideo()||document.hidden) return;
  v16AutoTimer=window.setInterval(()=>{
    if(v16IsVideo()&&!document.querySelector('.v16-player-modal')) v16Next(1);
  },4800);
}

function v16StopAuto(){
  if(v16AutoTimer){window.clearInterval(v16AutoTimer);v16AutoTimer=null}
}

function v16RestartAuto(){
  v16StopAuto();
  v16StartAuto();
}

function v16Player(title){
  if(document.querySelector('.v16-player-modal')) return;
  v16StopAuto();
  const slide=V16_VIDEO_SLIDES[v16Slide];
  const modal=document.createElement('div');
  modal.className='v16-player-modal';
  modal.innerHTML=`
    <div class="v16-player-card" role="dialog" aria-modal="true" aria-label="${title}">
      <button type="button" class="v16-player-close" data-v16-close aria-label="Cerrar">×</button>
      <div class="v16-player-stage">
        <img src="${slide.image}" alt="">
        <span class="v16-player-play">▶</span>
      </div>
      <strong>${title}</strong>
      <p>Reproductor de Liga Juventino TV preparado para el contenido oficial de la liga.</p>
      <div class="v16-player-progress"><i></i></div>
    </div>`;
  document.body.appendChild(modal);
}

function v16ClosePlayer(){
  document.querySelector('.v16-player-modal')?.remove();
  v16StartAuto();
}

function v16SecondaryAction(){
  const label=(document.querySelector('[data-v16-secondary]')?.textContent||'').trim();
  if(label==='Goleadores'){
    try{sessionStorage.setItem('v16-open-official-scorers','1')}catch(_){}
    location.hash='#/scorers';
    return;
  }
  if(label==='Momentos'||label==='Ver momentos'){location.hash='#/moments';return}
  location.hash='#/match';
}

/* V1466d: retain one real account button outside moving TV content. */
function v16MobileProfileEnabled(){
  const mode=(new URLSearchParams(location.search).get('mode')||'').toLowerCase();
  const root=document.documentElement;
  return mode!=='desktop'&&!root.classList.contains('preview-desktop')&&!root.classList.contains('ljpc-forced-desktop')&&!root.classList.contains('ljpc-unified-pc')&&window.innerWidth<1024;
}
/* V1466j: fixed controls must not follow changing visualViewport offsets on
   ordinary Chrome/Android toolbar scroll. A manual, non-modal top-layer button
   is also independent of transformed scrolling ancestors; older WebViews
   retain the existing body-owned position:fixed fallback. */
function v16TopLayer(button,enabled){
  if(typeof button.showPopover!=='function'||typeof button.hidePopover!=='function')return;
  try{
    if(enabled){
      if(button.getAttribute('popover')!=='manual')button.setAttribute('popover','manual');
      if(!button.matches(':popover-open'))button.showPopover();
    }else if(button.hasAttribute('popover')){
      if(button.matches(':popover-open'))button.hidePopover();
      button.removeAttribute('popover');
    }
  }catch(_){button.removeAttribute('popover')}
}
/* V1466m: never paint the viewport account over the actual startup artwork,
   boot/route loader or modal. The selector also covers the splash fade-out. */
function v16ProfileLoading(){
  return document.documentElement.matches('.ljr-preboot,.ljr-route-staging,.ljr-insets-loading')||
    document.body.classList.contains('v7-startup-lock')||
    !!document.getElementById('v7Startup')||
    !!document.querySelector('#screen .v17-tv-loading:not(.done)');
}
/* V1466r: capture the main TV account's original CSS anchor once per
   viewport width. Do not let visualViewport scroll, browser chrome or a
   changing safe-area value recalculate its actual top/right coordinates.
   A width/orientation change may establish a new device-safe anchor. */
function v16ClearMainAnchor(button){
  delete button.dataset.v16AnchorWidth;
  button.style.removeProperty('--v16-account-top');
  button.style.removeProperty('--v16-account-right');
}
function v16LockMainAnchor(button){
  const width=String(document.documentElement.clientWidth);
  if(button.dataset.v16AnchorWidth===width)return;
  v16ClearMainAnchor(button);
  const style=getComputedStyle(button),top=style.top,right=style.right;
  if(!/^[-+]?\d+(?:\.\d+)?px$/.test(top)||!/^[-+]?\d+(?:\.\d+)?px$/.test(right))return;
  button.style.setProperty('--v16-account-top',top);
  button.style.setProperty('--v16-account-right',right);
  button.dataset.v16AnchorWidth=width;
}
function v16VisualProfile(){
  const mobile=v16MobileProfileEnabled();
  const viewport=window.visualViewport;
  // Keep the pre-existing visual-viewport compensation for the standalone
  // TV overlay only. The main Liga TV login never follows these offsets.
  const zoomed=viewport&&viewport.scale>1.01;
  const top=zoomed?Math.max(0,viewport.offsetTop):0;
  const right=zoomed?Math.max(0,document.documentElement.clientWidth-viewport.width-viewport.offsetLeft):0;
  const overlay=document.querySelector('body > .v160-tv-layer');
  const player=document.querySelector('.v16-player-modal,.v439-cast-sheet');
  const loading=v16ProfileLoading();
  const screen=document.querySelector('#screen');
  const ready=v16IsVideo()&&document.body.dataset.appRoute==='video'&&!!screen?.querySelector('.v17-tv-hero');
  const originalHeader=document.querySelector('body > .v16-tv-original-header');
  originalHeader?.toggleAttribute('data-v16-viewport-suspended',!mobile||loading||!!player||!!overlay||!ready);
  // The functional account stays visible at the original viewport
  // anchor throughout vertical scrolling. Only actual loaders/modals/routes
  // can suspend it; scrolling the feed never does.
  for(const button of document.querySelectorAll('body > .v17-tv-profile[data-v16-pinned],body > .v160-tv-layer > .v408-tv-profile[data-v16-tv-pinned]')){
    const main=button.matches('.v17-tv-profile');
    const suspended=loading||!!player||(main&&(!ready||!!overlay));
    button.toggleAttribute('data-v16-viewport-suspended',suspended);
    if(!main){
      for(const [key,value] of [['--v16-visual-top',top+'px'],['--v16-visual-right',right+'px']]){
        if(button.style.getPropertyValue(key)!==value)button.style.setProperty(key,value);
      }
    }
    v16TopLayer(button,mobile&&!suspended&&(!main||v16IsVideo()));
    if(main&&mobile&&!suspended)v16LockMainAnchor(button);
  }
}
/* Remove ONLY the obsolete added bar if an old cached route left it.
   V1466s reuses the existing top slice of the hero without adding height. */
function v16RestoreOriginalBrand(screen){
  const header=document.querySelector('body > .v16-tv-fixed-header');
  if(!header)return;
  const hero=screen?.querySelector('.v17-tv-hero');
  const brand=header.querySelector('.v17-tv-brand');
  if(v16IsVideo()&&hero&&brand&&!hero.querySelector('.v17-tv-brand'))hero.appendChild(brand);
  header.remove();
}
/* V1466s: retain the original hero's top artwork/brand as a clipped fixed
   surface. The real hero and scroll surface keep their full, original
   geometry, so the header creates no extra row and never covers the login
   in a scrolling card. The actual brand node is moved, not duplicated. */
let v16OriginalHeaderHero=null;
function v16RemoveOriginalHeader(screen,restore=false){
  v16OriginalHeaderHero=null;
  const header=document.querySelector('body > .v16-tv-original-header');
  if(!header)return;
  const brand=header.querySelector('.v17-tv-brand'),hero=screen?.querySelector('.v17-tv-hero');
  if(restore&&hero&&brand&&!hero.querySelector('.v17-tv-brand')){
    brand.removeAttribute('data-v16-tv-brand-home');brand.removeAttribute('role');brand.removeAttribute('tabindex');
    hero.appendChild(brand);
  }
  header.remove();
}
function v16SetHeaderStyle(element,key,value){
  if(element.style.getPropertyValue(key)!==value)element.style.setProperty(key,value);
}
// The two original controls never move. Only the original hero artwork
// dissolves into the actual feed background as the content scrolls.
function v16SyncHeaderScroll(screen,header=document.querySelector('body > .v16-tv-original-header')){
  if(!header||!screen||!v16IsVideo())return;
  const blend=Math.min(1,Math.max(0,screen.scrollTop/64));
  v16SetHeaderStyle(header,'--v16-tv-scroll-blend',blend.toFixed(3));
}
function v16SyncOriginalHeaderArtwork(hero){
  const header=document.querySelector('body > .v16-tv-original-header');
  const art=header?.querySelector('.v16-tv-header-art'),image=hero?.querySelector('.v17-tv-heroimage');
  if(!art||!image||!hero)return;
  const paint=art.querySelector('img'),shade=art.querySelector('.v16-tv-header-shade');
  const imageSrc=image.getAttribute('src');
  if(imageSrc&&paint.getAttribute('src')!==imageSrc)paint.setAttribute('src',imageSrc);
  const h=getComputedStyle(hero),g=getComputedStyle(hero,'::after'),i=getComputedStyle(image);
  v16SetHeaderStyle(art,'height',hero.offsetHeight+'px');
  v16SetHeaderStyle(art,'background-image',h.backgroundImage);
  v16SetHeaderStyle(art,'background-color',h.backgroundColor);
  v16SetHeaderStyle(shade,'background-image',g.backgroundImage);
  v16SetHeaderStyle(shade,'background-color',g.backgroundColor);
  v16SetHeaderStyle(paint,'object-fit',i.objectFit);
  v16SetHeaderStyle(paint,'object-position',i.objectPosition);
  header.classList.toggle('is-changing',hero.classList.contains('is-changing'));
}
function v16EnsureOriginalHeader(screen){
  if(!v16MobileProfileEnabled()||!v16IsVideo())return;
  const hero=screen?.querySelector('.v17-tv-hero');
  if(!hero)return;
  let header=document.querySelector('body > .v16-tv-original-header');
  const original=hero.querySelector('.v17-tv-brand');
  if(!header&&!original)return;
  if(!header){
    header=document.createElement('header');header.className='v16-tv-original-header';
    header.setAttribute('data-v16-viewport-suspended','');
    header.setAttribute('aria-label','Encabezado de Liga Juventino TV');
    header.innerHTML='<div class="v16-tv-header-art" aria-hidden="true"><img alt=""><div class="v16-tv-header-shade"></div></div>';
    document.body.appendChild(header);
  }
  let brand=header.querySelector('.v17-tv-brand');
  const hadBrand=!!brand;
  if(brand&&original&&brand!==original)original.remove();
  if(!brand&&original){
    brand=original;brand.setAttribute('data-v16-tv-brand-home','');brand.setAttribute('role','button');brand.tabIndex=0;
    header.appendChild(brand);
  }
  if(!brand)return;
  v16SyncHeaderScroll(screen,header);
  const logo=brand.querySelector('.v17-tv-logo');
  if(logo&&!logo.dataset.v16FallbackReady){
    logo.dataset.v16FallbackReady='1';
    const fallback=()=>{if(logo.dataset.v16Fallback==='1')return;logo.dataset.v16Fallback='1';logo.src=V16_VIDEO_LOGO_FALLBACK};
    logo.addEventListener('error',fallback,{once:true});if(logo.complete&&!logo.naturalWidth)fallback();
  }
  // Avoid reading layout on every unrelated feed mutation. Recalculate only
  // on a new hero/brand, viewport geometry change or source artwork change.
  const geometry=window.innerWidth+'x'+window.innerHeight;
  const source=hero.querySelector('.v17-tv-heroimage')?.getAttribute('src');
  const current=header.querySelector('.v16-tv-header-art>img')?.getAttribute('src');
  if(hadBrand&&header.dataset.v16Geometry===geometry&&v16OriginalHeaderHero===hero&&source===current)return;
  header.dataset.v16Geometry=geometry;v16OriginalHeaderHero=hero;
  const feed=screen.querySelector('.v17-tv-content')||screen.querySelector('.v17-tv');
  if(feed)v16SetHeaderStyle(header,'--v16-tv-feed-background',getComputedStyle(feed).backgroundColor);
  // The height is only the portion already occupied by the original brand,
  // plus a small lower edge. It is not added to the hero or document flow.
  const b=getComputedStyle(brand),button=document.querySelector('body > .v17-tv-profile[data-v16-pinned]');
  const p=button?getComputedStyle(button):null;
  const bottom=Math.max((parseFloat(b.top)||0)+brand.offsetHeight,p?(parseFloat(p.top)||0)+(parseFloat(p.height)||0):0);
  if(bottom>0)v16SetHeaderStyle(header,'--v16-original-header-height',Math.ceil(bottom+6)+'px');
  v16SyncOriginalHeaderArtwork(hero);
}
function v16PinProfile(screen){
  if(v16MobileProfileEnabled())v16RestoreOriginalBrand(screen);
  const mobile=v16MobileProfileEnabled();
  const hero=screen?.querySelector('.v17-tv-hero');
  let pinned=document.querySelector('body > .v17-tv-profile[data-v16-pinned]');
  const original=hero?.querySelector('.v17-tv-profile');
  if(!mobile){
    v16RemoveOriginalHeader(screen,true);
    if(pinned){v16TopLayer(pinned,false);v16ClearMainAnchor(pinned);pinned.removeAttribute('data-v16-viewport-suspended');if(hero&&!original){delete pinned.dataset.v16Pinned;hero.appendChild(pinned)}else pinned.remove()}
    return;
  }
  if(!hero)return;
  // Preserve the actual clickable node across feed/hero re-renders.
  if(pinned&&original&&pinned!==original)original.remove();
  if(!pinned){
    pinned=original||document.createElement('button');
    if(!original){
      pinned.className='v17-tv-profile';
      pinned.dataset.v16Route='profile';
      pinned.setAttribute('aria-label','Perfil');
      pinned.innerHTML='<img class="v17-tv-profile-icon" src="./profile-tv-reference.svg" alt="">';
    }
    pinned.type='button';
    pinned.dataset.v16Pinned='1';
    document.body.appendChild(pinned);
  }
  v16EnsureOriginalHeader(screen);
  v16VisualProfile();
}
function v16PinOverlayProfiles(){
  for(const layer of document.querySelectorAll('body > .v160-tv-layer')){
    const header=layer.querySelector('.v408-tv-topbar');
    const button=layer.querySelector('.v408-tv-profile');
    if(!header||!button)continue;
    if(v16MobileProfileEnabled()){
      if(button.parentElement!==layer){button.dataset.v16TvPinned='1';layer.appendChild(button)}
    }else if(button.dataset.v16TvPinned){
      v16TopLayer(button,false);button.removeAttribute('data-v16-viewport-suspended');delete button.dataset.v16TvPinned;header.appendChild(button);
    }
  }
  v16VisualProfile();
}
function v16MaintainProfile(){
  const screen=document.querySelector('#screen');
  if(v16MobileProfileEnabled())v16RestoreOriginalBrand(screen);
  const pinned=document.querySelector('body > .v17-tv-profile[data-v16-pinned]');
  if(!v16IsVideo()){
    pinned?.remove();v16RemoveOriginalHeader(screen);
  }else if(screen?.querySelector('.v17-tv-hero')){
    if(!pinned||screen.querySelector('.v17-tv-profile')||!v16MobileProfileEnabled()){
      v16PinProfile(screen);
      v16SyncProfile();
    }else v16EnsureOriginalHeader(screen);
  }
  v16PinOverlayProfiles();
}
function v16PatchVideo(){
  if(!v16IsVideo()){document.querySelector('body > .v17-tv-profile[data-v16-pinned]')?.remove();v16RemoveOriginalHeader();v16StopAuto();return}
  const screen=document.querySelector('#screen');
  if(!screen) return;
  if(!screen.querySelector('.v17-tv')){
    screen.innerHTML=v16VideoMarkup();
    const loader=screen.querySelector('.v17-tv-loading');
    window.setTimeout(()=>{
      loader?.classList.add('done');
      window.setTimeout(()=>loader?.remove(),220);
    },v16LoadedOnce?80:360);
    v16LoadedOnce=true;
  }else{
    v16ApplySlide(false);
  }
  v16PinProfile(screen);
  v16SyncProfile();
  v16StartAuto();
}

function v16Schedule(){
  requestAnimationFrame(()=>{v16PatchVideo();requestAnimationFrame(v16PatchVideo)});
}

function v16BrandReturnTop(){
  if(v16IsVideo())document.querySelector('#screen')?.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
document.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('[data-v16-tv-brand-home]')){e.preventDefault();v16BrandReturnTop()}
},true);
document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-v16-tv-brand-home]')){e.preventDefault();v16BrandReturnTop();return}
  const slide=e.target.closest('[data-v16-slide]');
  if(slide){e.preventDefault();v16GoTo(slide.dataset.v16Slide);return}

  const watch=e.target.closest('[data-v16-watch]');
  if(watch){e.preventDefault();v16Player(watch.dataset.v16Watch||'Liga Juventino TV');return}

  const secondary=e.target.closest('[data-v16-secondary]');
  if(secondary){e.preventDefault();v16SecondaryAction();return}

  const route=e.target.closest('[data-v16-route]');
  if(route){e.preventDefault();location.hash='#/'+route.dataset.v16Route;return}

  if(e.target.closest('[data-v16-close]')||e.target.classList.contains('v16-player-modal')){
    e.preventDefault();v16ClosePlayer();
  }
},true);

document.addEventListener('touchstart',e=>{
  const hero=e.target.closest?.('[data-v16-carousel]');
  if(!hero||e.touches.length!==1) return;
  v16TouchStartX=e.touches[0].clientX;
  v16TouchStartY=e.touches[0].clientY;
},{passive:true,capture:true});

document.addEventListener('touchend',e=>{
  if(v16TouchStartX==null||v16TouchStartY==null||!v16IsVideo()) return;
  const t=e.changedTouches?.[0];
  if(!t){v16TouchStartX=v16TouchStartY=null;return}
  const dx=t.clientX-v16TouchStartX;
  const dy=t.clientY-v16TouchStartY;
  v16TouchStartX=v16TouchStartY=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.15) v16Next(dx<0?1:-1);
},{passive:true,capture:true});

document.addEventListener('visibilitychange',()=>{
  if(document.hidden)v16StopAuto();else{v16StartAuto();v16SyncProfile()}
});
for(const event of ['storage','ljr:profile-updated','pageshow'])window.addEventListener(event,()=>{if(v16IsVideo())v16SyncProfile();v16SyncTvOverlayProfile()});
window.setTimeout(()=>{if(v16IsVideo())v16SyncProfile()},500);
window.setTimeout(()=>{if(v16IsVideo())v16SyncProfile()},1400);

window.addEventListener('hashchange',v16Schedule);
window.addEventListener('resize',()=>{v16Schedule();v16MaintainProfile()});
window.addEventListener('orientationchange',v16MaintainProfile);
window.addEventListener('pageshow',v16MaintainProfile);
// Only paint changes while scrolling; the left brand and right account
// keep their original coordinates, size, visibility and actions.
document.addEventListener('scroll',e=>{
  if(e.target?.id==='screen')v16SyncHeaderScroll(e.target);
},{capture:true,passive:true});
// Scrolling the content never changes the visibility or position of the account.
window.visualViewport?.addEventListener('resize',v16VisualProfile,{passive:true});
window.visualViewport?.addEventListener('scroll',v16VisualProfile,{passive:true});
const v16Target=document.querySelector('#screen');
if(v16Target){
  new MutationObserver(()=>{
    if(v16IsVideo()&&!v16Target.querySelector('.v17-tv')) v16Schedule();
    if(!v16IsVideo()) v16StopAuto();
  }).observe(v16Target,{childList:true,subtree:false});
}
const v16TvOverlayObserver=new MutationObserver(()=>{v16MaintainProfile();v16SyncTvOverlayProfile()});
if(document.body)v16TvOverlayObserver.observe(document.body,{childList:true,subtree:true});
// The routing/loading classes can change without inserting a DOM node.
const v16ProfileStateObserver=new MutationObserver(v16VisualProfile);
v16ProfileStateObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
if(document.body)v16ProfileStateObserver.observe(document.body,{attributes:true,attributeFilter:['class','data-app-route']});
v16SyncTvOverlayProfile();

if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',v16Schedule,{once:true});
else v16Schedule();
