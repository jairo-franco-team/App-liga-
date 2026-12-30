import fs from 'node:fs';
import {createHash} from 'node:crypto';
const paths=['data/official-live.json','public/data/official-live.json'];
const [a,b]=paths.map(p=>fs.readFileSync(p,'utf8'));
const live=JSON.parse(a);
if(JSON.stringify(live)!==JSON.stringify(JSON.parse(b))) throw Error('Las copias deportivas no coinciden.');
const code=process.env.SCORE_CODE?.trim()||'';
if(!/^LJR1:[1-5]:[0-9a-f]{32}:(?:-|0|[1-9]\d?):(?:-|0|[1-9]\d?):(?:0|[1-9]\d?):(?:0|[1-9]\d?)$/.test(code))throw Error('Usa el código de un partido generado por el editor local.');
const [,cat,key,oldL,oldV,home,away]=code.split(':');
const match=live.categories[cat].fixtures[0].rows.filter(r=>createHash('sha256').update(JSON.stringify([cat,r[0],r[1],r[2],r[6],r[8]])).digest('hex').slice(0,32)===key);
if(match.length!==1)throw Error('Partido ausente o modificado. Actualiza la copia local.');
const [r]=match;
console.log(JSON.stringify({categoria:live.categories[cat].name,jornada:r[1],local:r[2],visitante:r[6],fecha:r[8],actual:[r[3],r[5]],propuesto:[home,away]}));
if(String(r[3])===home&&String(r[5])===away){console.log('El resultado ya está guardado.');process.exit(0)}
if(String(r[3])!==oldL||String(r[5])!==oldV)throw Error('Otro editor cambió el resultado. Revisa los datos actuales antes de publicar.');
if(process.env.APPLY_SCORE==='true'){
 r[3]=home;r[5]=away;
 for(const [i,p] of paths.entries()){
  const raw=[a,b][i], indent=raw.match(/\n([ \t]+)"/)?.[1]||0;
  fs.writeFileSync(p,JSON.stringify(live,null,indent)+(raw.endsWith('\n')?'\n':''));
 }
}
