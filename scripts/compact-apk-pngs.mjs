// Android build copies only. Keep PNG format, dimensions, alpha, and every URL.
// A small bounded RGB precision reduction is accepted only when the decoded
// result passes measured pixel checks. The web build in GitHub Pages is untouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const MAX_CHANNEL_DELTA = 4;
const MIN_PSNR = 40;
const PROTECTED = /(?:^|[\/_.-])(?:icon|icons|logo|logos|crest|crests|escudo|escudos|credential|credencial|credentials|qr|qrcode|barcode)(?:[\/_.-]|$)/i;
const PNG_SIGNATURE = Buffer.from([137,80,78,71,13,10,26,10]);

async function list(dir) {
  const files = [];
  for (const entry of (await fs.readdir(dir, { withFileTypes: true })).sort((a,b)=>a.name.localeCompare(b.name))) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await list(child));
    else if (entry.isFile() && /\.png$/i.test(entry.name)) files.push(child);
  }
  return files;
}

export function comparePixels(original, candidate) {
  if (original.length !== candidate.length || original.length % 4 !== 0) throw new Error('Invalid RGBA comparison');
  let maxRGB = 0, maxAlpha = 0, square = 0;
  for (let i=0; i<original.length; i+=4) {
    maxAlpha = Math.max(maxAlpha, Math.abs(original[i+3] - candidate[i+3]));
    for (let c=0; c<3; c++) {
      const delta = Math.abs(original[i+c]-candidate[i+c]);
      maxRGB = Math.max(maxRGB, delta);
      square += delta * delta;
    }
  }
  const mean = square / (original.length / 4 * 3);
  return { maxRGB, maxAlpha, psnr: mean===0 ? 100 : 10*Math.log10(255*255/mean) };
}

export async function compactPng(original) {
  if (!original.subarray(0,8).equals(PNG_SIGNATURE)) return null;
  const meta = await sharp(original).metadata();
  // Skip animation, special colour spaces, non-8-bit PNG, embedded profiles,
  // and files whose display orientation would change after re-encoding.
  if (meta.format!=='png' || (meta.pages||1)>1 || meta.depth!=='uchar' ||
      meta.space!=='srgb' || meta.hasProfile || (meta.orientation && meta.orientation!==1)) return null;
  const {data: source, info} = await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if (info.channels!==4 || info.width!==meta.width || info.height!==meta.height) return null;
  let best = null;
  // Per-channel delta is bounded to four levels on a 0–255 scale.
  // Finer precision is used if the stronger candidate fails the quality gate.
  for (const step of [8,4]) {
    const quantized = Buffer.from(source);
    for (let i=0; i<quantized.length; i+=4) {
      for (let c=0; c<3; c++) quantized[i+c]=Math.min(255,Math.round(source[i+c]/step)*step);
    }
    let pipeline = sharp(quantized,{raw:{width:info.width,height:info.height,channels:4}});
    if (!meta.hasAlpha) pipeline=pipeline.removeAlpha();
    const encoded = await pipeline.png({compressionLevel:9,adaptiveFiltering:true,palette:false}).toBuffer();
    if (encoded.length >= original.length * .90 || original.length-encoded.length<4096 ||
        (best && encoded.length>=best.bytes.length)) continue;
    const outputMeta = await sharp(encoded).metadata();
    if (!encoded.subarray(0,8).equals(PNG_SIGNATURE) || outputMeta.width!==meta.width ||
        outputMeta.height!==meta.height || Boolean(outputMeta.hasAlpha)!==Boolean(meta.hasAlpha)) continue;
    const decoded = await sharp(encoded).ensureAlpha().raw().toBuffer();
    const quality = comparePixels(source,decoded);
    if (quality.maxAlpha!==0 || quality.maxRGB>MAX_CHANNEL_DELTA || quality.psnr<MIN_PSNR) continue;
    best={bytes:encoded,width:meta.width,height:meta.height,quality,step};
    // The stronger approved candidate is the desired result.
    if (step===8) break;
  }
  return best;
}

export async function compactDirectory(directory,{minimumBytes=100000}={}) {
  const groups = new Map();
  for (const file of await list(directory)) {
    const bytes = await fs.readFile(file);
    if (bytes.length < minimumBytes) continue;
    const relative = path.relative(directory,file).split(path.sep).join('/');
    const digest=hash(bytes);
    if (!groups.has(digest)) groups.set(digest,[]);
    groups.get(digest).push({file,relative,bytes:bytes.length});
  }
  const changes=[];
  let savedUniqueBytes=0;
  for (const [originalSHA256, files] of groups) {
    // If the same artwork has both a protected path and another copy, leave
    // that entire group untouched so existing exact-byte dedup survives.
    if (files.some(f=>PROTECTED.test(f.relative))) continue;
    const original=await fs.readFile(files[0].file);
    const compact=await compactPng(original);
    if (!compact) continue;
    const outputSHA256=hash(compact.bytes);
    savedUniqueBytes+=original.length-compact.bytes.length;
    for (const file of files) {
      await fs.writeFile(file.file,compact.bytes);
      changes.push({path:file.relative,before:file.bytes,after:compact.bytes.length,
        width:compact.width,height:compact.height,step:compact.step,
        maxRGB:compact.quality.maxRGB,maxAlpha:compact.quality.maxAlpha,
        psnr:Number(compact.quality.psnr.toFixed(3)),originalSHA256,outputSHA256});
    }
  }
  return {files:changes.length,savedUniqueBytes,savedBytes:changes.reduce((sum,x)=>sum+x.before-x.after,0),
    limits:{maxRGB:MAX_CHANNEL_DELTA,maxAlpha:0,minPSNR:MIN_PSNR},changes};
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const directory=path.resolve(process.argv[2]||'dist');
  const report=await compactDirectory(directory);
  await fs.writeFile('android-png-compaction.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({files:report.files,savedUniqueBytes:report.savedUniqueBytes,savedBytes:report.savedBytes,limits:report.limits}));
}
