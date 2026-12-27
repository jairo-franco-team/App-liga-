// Build-only copies. Originals, published web artwork and every local URL survive.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

// These are the three inventoried "Siguiendo" reference screenshots, not
// rendered controls or art. Retain their PNG URL and full composition; reduce
// only their Android build copies. An updated image or runtime reference
// disables this special-case treatment.
const REFERENCE_SCREENSHOTS = new Map([
 ['following-empty-ref.png','2bdc5e0a93ceee36a230f93db6de0cada3432e70ef034fe48c7ca96c51bd76a5'],
 ['following-picker-ref.png','17c538febf311e63f99850c38b8642d1b02fa29ae29f6f048e3b5fe57022ec97'],
 ['following-sheet-ref.png','053553d79b96f4bf62fe6d59f76a35267482c233ceb65ae0bc788724e25110ab'],
]);
const hash=b=>createHash('sha256').update(b).digest('hex');
const imageFile=/\.(webp|jpe?g|png)$/i;
const textFile=/\.(?:js|mjs|cjs|html?|css|json|webmanifest|xml|svg|txt|md)$/i;
async function list(dir){
 const all=[];
 for(const e of await fs.readdir(dir,{withFileTypes:true})){
  const f=path.join(dir,e.name);
  if(e.isDirectory())all.push(...await list(f));
  else if(e.isFile())all.push(f);
 }
 return all;
}
export function referencePreviewLimit(name,digest,referenced=new Set()){
 return REFERENCE_SCREENSHOTS.get(name)===digest && !referenced.has(name)?800:null;
}
export async function findReferencedScreenshots(files){
 const found=new Set();
 for(const file of files){
  if(!textFile.test(file))continue;
  const content=(await fs.readFile(file,'utf8')).toLowerCase();
  for(const name of REFERENCE_SCREENSHOTS.keys()){
   if(content.includes(name.slice(0,-4)))found.add(name);
  }
  if(found.size===REFERENCE_SCREENSHOTS.size)break;
 }
 return found;
}

export async function optimizeAndroidMedia(directory){
 const files=await list(directory);
 const referenced=await findReferencedScreenshots(files);
 const cache=new Map(),changes=[];
 for(const file of files.filter(f=>imageFile.test(f))){
  const name=path.relative(directory,file).split(path.sep).join('/');
  // Excluded paths must never inherit an optimization from an identical copy.
  if(/app-icon|icon\.png$/i.test(name))continue;
  const original=await fs.readFile(file);if(original.length<120000)continue;
  const digest=hash(original),ext=path.extname(file).toLowerCase();
  const previewLimit=referencePreviewLimit(name,digest,referenced);
  const limit=previewLimit??(/season-2026|official-logos|\/teams\//.test(name)?768:1600);
  // Identical bytes can appear under different extensions or size policies.
  // Cache only encodings produced for the exact same format and limit.
  const key=JSON.stringify([digest,ext,limit]);
  if(!cache.has(key)){
   const meta=await sharp(original).metadata();
   // Never flatten animation, upsample, clip/crop, or compress app icons.
   if((meta.pages||1)>1){cache.set(key,null);continue;}
   const job=sharp(original).rotate().resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true});
   const encoded=await (ext==='.webp'?job.webp({quality:86,alphaQuality:100,effort:5}):ext==='.png'?job.png({compressionLevel:9}):job.jpeg({quality:87,mozjpeg:true})).toBuffer();
   const after=await sharp(encoded).metadata();
   if(meta.hasAlpha&&!after.hasAlpha)throw Error('Lost transparency: '+name);
   cache.set(key,encoded.length<original.length*.9?{bytes:encoded,width:after.width,height:after.height}:null);
  }
  const result=cache.get(key);
  if(!result)continue;
  await fs.writeFile(file,result.bytes);
  changes.push({path:name,before:original.length,after:result.bytes.length,width:result.width,height:result.height,originalSHA256:digest,...(previewLimit?{referencePreview:true}:{})});
 }
 const previews=changes.filter(x=>x.referencePreview);
 const report={files:changes.length,savedBytes:changes.reduce((sum,x)=>sum+x.before-x.after,0),
  referencePreviewFiles:previews.length,referencePreviewSavedBytes:previews.reduce((sum,x)=>sum+x.before-x.after,0),changes};
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await optimizeAndroidMedia(path.resolve(process.argv[2]||'dist'));
 await fs.writeFile('android-media-optimization.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({files:report.files,savedBytes:report.savedBytes,referencePreviewFiles:report.referencePreviewFiles,referencePreviewSavedBytes:report.referencePreviewSavedBytes}));
}
