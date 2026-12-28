import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { compactPng,compactDirectory,comparePixels } from '../scripts/compact-apk-pngs.mjs';

async function texture() {
  const width=512,height=512;
  const data=Buffer.alloc(width*height*4);
  let state=123456789;
  const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>24};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    data[i]=Math.min(255,56+(x>>3)+(rnd()%16));
    data[i+1]=Math.min(255,94+(y>>3)+(rnd()%16));
    data[i+2]=Math.min(255,120+((x+y)>>4)+(rnd()%16));
    data[i+3]=(x<8||y<8)?(x+y)%256:255;
  }
  return sharp(data,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer();
}

test('compaction preserves PNG format, resolution and exact alpha within bounded RGB quality',async()=>{
  const source=await texture();
  const candidate=await compactPng(source);
  assert.ok(candidate,'golden texture must shrink');
  assert.ok(candidate.bytes.length<source.length*.9);
  const [s,c]=await Promise.all([sharp(source).ensureAlpha().raw().toBuffer(),sharp(candidate.bytes).ensureAlpha().raw().toBuffer()]);
  const q=comparePixels(s,c);
  assert.equal(q.maxAlpha,0);assert.ok(q.maxRGB<=4);assert.ok(q.psnr>=40);
  const m=await sharp(candidate.bytes).metadata();
  assert.equal(m.format,'png');assert.equal(m.width,512);assert.equal(m.height,512);
  assert.equal(m.hasAlpha,true);
});

test('same artwork produces same bytes; protected originals and non-PNG files stay intact',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'liga-png-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  const source=await texture();
  await fs.writeFile(path.join(root,'kit-1.png'),source);
  await fs.writeFile(path.join(root,'kit-2.png'),source);
  await fs.writeFile(path.join(root,'other.jpg'),source);
  const protectedImage=await sharp(source).flop().png().toBuffer();
  await fs.writeFile(path.join(root,'logo.png'),protectedImage);
  await fs.writeFile(path.join(root,'logo-copy-alt.png'),protectedImage);
  const report=await compactDirectory(root,{minimumBytes:1});
  assert.equal(report.files,2);
  assert.equal(report.savedBytes,report.savedUniqueBytes*2);
  const [a,b,j,l,p]=await Promise.all(['kit-1.png','kit-2.png','other.jpg','logo.png','logo-copy-alt.png'].map(n=>fs.readFile(path.join(root,n))));
  assert.deepEqual(a,b);assert.deepEqual(j,source);assert.deepEqual(l,protectedImage);assert.deepEqual(p,protectedImage);
});

test('rejects non-PNG and skips embedded ICC profile',async()=>{
  assert.equal(await compactPng(Buffer.from('not a png')),null);
  const tagged=await sharp(await texture()).withIccProfile('srgb').png().toBuffer();
  assert.equal((await sharp(tagged).metadata()).hasProfile,true);
  assert.equal(await compactPng(tagged),null);
});
