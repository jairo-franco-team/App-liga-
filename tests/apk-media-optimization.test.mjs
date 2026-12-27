import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import sharp from 'sharp';import {spawnSync} from 'node:child_process';
test('APK-only media optimization preserves URLs, alpha and aspect ratio, and avoids enlarging small media',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'liga-media-'));
 try{
  const dir=path.join(root,'dist/assets/season-2026');await fs.mkdir(dir,{recursive:true});
  let seed=7;const pixels=Buffer.alloc(1800*1200*4);for(let i=0;i<pixels.length;i++){seed=(seed*1664525+1013904223)>>>0;pixels[i]=i%4===3?128:seed>>>24}
  const big=await sharp(pixels,{raw:{width:1800,height:1200,channels:4}}).webp({lossless:true}).toBuffer();
  await fs.writeFile(path.join(dir,'club.webp'),big);
  const small=await sharp({create:{width:32,height:32,channels:4,background:'#00778877'}}).png().toBuffer();await fs.writeFile(path.join(dir,'small.png'),small);
  const run=spawnSync(process.execPath,[new URL('../scripts/optimize-apk-media.mjs',import.meta.url).pathname,path.join(root,'dist')],{cwd:root,encoding:'utf8'});assert.equal(run.status,0,run.stderr);
  const optimized=await fs.readFile(path.join(dir,'club.webp'));const meta=await sharp(optimized).metadata();assert.equal(meta.width,768);assert.equal(meta.height,512);assert.equal(meta.hasAlpha,true);assert.equal(meta.format,'webp');assert.ok(optimized.length<big.length/2);
  assert.deepEqual(await fs.readFile(path.join(dir,'small.png')),small,'small image remains byte-identical');
  const report=JSON.parse(await fs.readFile(path.join(root,'android-media-optimization.json')));assert.equal(report.files,1);assert.equal(report.savedBytes,big.length-optimized.length);
 }finally{await fs.rm(root,{recursive:true,force:true})}
});

import {referencePreviewLimit,findReferencedScreenshots,optimizeAndroidMedia} from '../scripts/optimize-apk-media.mjs';

test('Extra preview reduction only applies to the exact three original reference screenshots with no runtime references',async()=>{
 const name='following-picker-ref.png',sha='17c538febf311e63f99850c38b8642d1b02fa29ae29f6f048e3b5fe57022ec97';
 assert.equal(referencePreviewLimit(name,sha),800);
 assert.equal(referencePreviewLimit(name,'0'.repeat(64)),null);
 assert.equal(referencePreviewLimit('assets/'+name,sha),null);
 assert.equal(referencePreviewLimit('fantasy-access-reference.png',sha),null);
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'liga-reference-'));
 try{
  const js=path.join(root,'main.js');await fs.writeFile(js,'const preview="./following-picker-ref.png?v=2";');
  const referenced=await findReferencedScreenshots([js]);
  assert.equal(referencePreviewLimit(name,sha,referenced),null);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('Same source bytes must respect each output format and size policy; app icons remain exact',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'liga-media-policy-'));
 try{
  const directory=path.join(root,'dist');
  const large=path.join(directory,'assets/season-2026/club.png');
  const photo=path.join(directory,'assets/other.png');
  const jpeg=path.join(directory,'assets/other.jpg');
  const icon=path.join(directory,'assets/z-app-icon.png');
  await fs.mkdir(path.dirname(large),{recursive:true});
  let seed=13;const pixels=Buffer.alloc(2000*1000*3);
  for(let i=0;i<pixels.length;i++){seed=(seed*1664525+1013904223)>>>0;pixels[i]=seed>>>24;}
  const original=await sharp(pixels,{raw:{width:2000,height:1000,channels:3}}).png().toBuffer();
  for(const f of [large,photo,jpeg,icon])await fs.writeFile(f,original);
  const report=await optimizeAndroidMedia(directory);
  const a=await sharp(await fs.readFile(large)).metadata();
  const b=await sharp(await fs.readFile(photo)).metadata();
  const c=await sharp(await fs.readFile(jpeg)).metadata();
  assert.deepEqual([a.width,a.height,a.format],[768,384,'png']);
  assert.deepEqual([b.width,b.height,b.format],[1600,800,'png']);
  assert.deepEqual([c.width,c.height,c.format],[1600,800,'jpeg']);
  assert.deepEqual(await fs.readFile(icon),original);
  assert.equal(report.files,3);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
