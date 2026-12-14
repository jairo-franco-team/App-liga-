/* Generate PC-only small, decoded crests from the existing exact team catalog.
 * Keep every original asset and never substitute another club's crest. */
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import sharp from 'sharp';
export async function buildPcCrests(){
 const dir=resolve('dist/assets/pc-crests-v16');
 mkdirSync(dir,{recursive:true});
 const source=JSON.parse(readFileSync('data/official-live.json','utf8'));
 const paths=new Set(Object.values(source.team_logos||{}).flatMap(v=>typeof v==='string'?[v]:[v?.local,v?.app,v?.source]).filter(v=>typeof v==='string'&&/^(?:\.\/)?assets\/season-2026\/[a-z0-9-]+\.webp$/i.test(v)).map(v=>v.replace(/^\.\//,'')));
 // Include exact alias overrides in the existing season catalog.
 for(const match of readFileSync('public/season-logos.js','utf8').matchAll(/"path":\s*"\.\/(assets\/season-2026\/[a-z0-9-]+\.webp)"/gi))paths.add(match[1]);
 const ready={},bad=[];
 for(const p of paths){
  const name=p.split('/').pop(),dest='assets/pc-crests-v16/'+name;
  let done=false;
  for(const candidate of [resolve('dist',p),resolve('public',p),resolve(p)]){
   if(!existsSync(candidate))continue;
   try{
    await sharp(candidate,{failOn:'none'}).rotate().resize({width:96,height:96,fit:'contain',background:{r:0,g:0,b:0,alpha:0},withoutEnlargement:true}).webp({quality:88,alphaQuality:100}).toFile(resolve('dist',dest));
    const meta=await sharp(resolve('dist',dest)).metadata();
    if(!meta.width||!meta.height)throw Error('Invalid thumbnail');
    ready[name]='./'+dest;done=true;break;
   }catch(e){console.warn('[PC crests] '+name+' '+e.message)}
  }
  if(!done)bad.push(name);
 }
 writeFileSync(resolve('dist/pc-crests-v16.js'),'window.LJR_PC_CRESTS_V16='+JSON.stringify(ready)+';');
 console.log('[PC crests] '+Object.keys(ready).length+' verified thumbnails; unavailable: '+(bad.join(', ')||'none'));
}
