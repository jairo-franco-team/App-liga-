/* Compile the existing local PC editorial markup into a single isolated,
 * static native fragment. No runtime Tailwind CDN or iframe on Web PC. */
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {compile} from 'tailwindcss';
import sharp from 'sharp';
const require=createRequire(import.meta.url);
const read=p=>readFileSync(p,'utf8');
export async function buildNativePCHome(){
 const source=read(resolve('pc-exact-original-20261011.html'));
 const body=source.match(/<div id="root">([\s\S]*?)<script id="ljpc-exact-bridge">/);
 if(!body)throw Error('No se encontró la portada PC original');
 const markup='<div id="root">'+body[1].replace(/<style[^>]*>[\s\S]*?<\/style>/g,'');
 const candidates=[...new Set([...markup.matchAll(/\bclass="([^"]+)"/g)].flatMap(m=>m[1].trim().split(/\s+/)))];
 const tailwindDir=dirname(require.resolve('tailwindcss/package.json'));
 const theme=read(resolve(tailwindDir,'theme.css'));
 const preflight=read(resolve(tailwindDir,'preflight.css'));
 const compiler=await compile('@layer theme,base,components,utilities;\n@layer theme{'+theme+'}\n@layer base{'+preflight+'}\n@layer utilities{@tailwind utilities;}');
 const utilityCSS=compiler.build(candidates);
 const head=source.split('</head>')[0];
 const editorial=[];
 for(const match of head.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|<link\b[^>]*href="\.\/([^"?]+\.css)(?:\?[^"]*)?"[^>]*>/gi)){
  editorial.push(match[1]??read(resolve(match[2])).replace(/url\((['"]?)\.\.\//g,'url($1./'));
 }
 const innerStyle=body[1].match(/<style[^>]*>([\s\S]*?)<\/style>/)?.[1]||'';
 editorial.push(innerStyle);
 // The source was scoped to its iframe document; map only its document
 // selectors to the Shadow host. Nothing is applied to the mobile app.
 const css=editorial.join('\n')
  .replace(/@import\s+url\([^;]+\);/g,'')
  .replace(/html\.ljpc-embedded-home\s+body\b/g,':host')
  .replace(/html\.ljpc-embedded-home\b/g,':host')
  .replace(/html\s*,\s*body\b/g,':host')
  .replace(/:root\b/g,':host');
 let optimized=markup;
 mkdirSync(resolve('dist/assets/pc-home'),{recursive:true});
 for(const [i,asset] of ['assets/moments/moments-original-a.png','assets/moments/moments-original-b.png','assets/home-players-user.png','deportiva-sur-partido.jpg','video-hero-reference.webp'].entries()){
  const input=resolve('dist',asset);
  if(!existsSync(input))continue;
  const dest='assets/pc-home/photo-'+i+'.webp';
  await sharp(input).rotate().resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toFile(resolve('dist',dest));
  optimized=optimized.replaceAll('src="./'+asset+'"','src="./'+dest+'"');
 }
 const stable=':host{display:block!important;width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;touch-action:auto!important;contain:none!important;}\n#root{display:contents} .ucl{height:auto!important;min-height:0!important;overflow:visible!important;} .ucl img{max-width:100%;} .ucl [data-name="hero and content section"]{overflow:visible!important;}';
 // Preserve the original controls without downloading the icon webfont.
 const icons='.ucl .ti{display:inline-block;font-style:normal;line-height:1}.ucl .ti-chevron-left::before{content:"‹"}.ucl .ti-chevron-right::before{content:"›"}.ucl .ti-chevron-down::before{content:"⌄"}.ucl .ti-player-play-filled::before{content:"▶"}.ucl .ti-user-circle::before{content:"●"}.ucl .ti-calendar-event::before{content:"▦"}.ucl .ti-brand-x::before{content:"X"}.ucl .ti-brand-facebook::before{content:"f"}.ucl .ti-brand-youtube::before{content:"▶"}.ucl .ti-brand-instagram::before{content:"◎"}.ucl .ti-brand-apple::before{content:"●"}.ucl .ti-brand-google-play::before{content:"▷"}';
 writeFileSync(resolve('dist/pc-home-native.html'),'<style>'+utilityCSS+'\n'+css+'\n'+stable+'\n'+icons+'</style>'+optimized);
}
