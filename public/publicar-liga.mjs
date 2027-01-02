// Liga Juventino Rosas · Node.js 22+ y GitHub CLI. Ejecutar con node publicar-liga.mjs
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const repo='jairo-franco-team/App-liga-', pin='d688aef44895aed75735766f3d01067c7f0b7003';
const api='repos/'+repo+'/contents/public/data/advertisements.json';
const pages='https://jairo-franco-team.github.io/App-liga-/';
function github(payload){
 return new Promise((resolve,reject)=>{
  const args=['api','--hostname','github.com',api+(payload?'':'?ref=main')];
  if(payload)args.push('--method','PUT','--input','-');
  const child=spawn('gh',args,{stdio:['pipe','pipe','ignore'],timeout:30000,windowsHide:true});
  let data='';
  child.on('error',reject);child.stdin.on('error',reject);
  child.stdout.on('data',part=>{data+=part});
  child.on('close',code=>{
   if(code)return reject(Error('GitHub'));
   try{resolve(JSON.parse(data))}catch(e){reject(e)}
  });
  child.stdin.end(payload?JSON.stringify(payload):undefined);
 });
}
const valid=doc=>doc?.version===1&&Array.isArray(doc.items)&&doc.items.length<=100&&
 doc.items.every(x=>/^[a-z0-9_-]{1,70}$/i.test(x?.id||'')&&typeof x.enabled==='boolean'&&typeof x.title==='string')&&
 new Set(doc.items.map(x=>x.id)).size===doc.items.length;
async function assets(){
 const files=['public/anuncios.html','public/anuncios-editor.css','public/anuncios-editor.js','src/league-advertisements.js'];
 return Object.fromEntries(await Promise.all(files.map(async path=>{
  const response=await fetch('https://raw.githubusercontent.com/'+repo+'/'+pin+'/'+path,{signal:AbortSignal.timeout(20000),redirect:'error'});
  if(!response.ok)throw Error('editor');
  return ['/'+path.replace(/^public\//,''),await response.text()];
 })));
}
export async function launch(files,request=github){
 const prefix='/'+randomBytes(24).toString('hex');
 const key=randomBytes(32).toString('hex');
 const routes=new Map(Object.entries(files));
 const html=routes.get('/anuncios.html')
  .replace('<head>','<head><script src="./equipo.js"></script>')
  .replace(/<p id="pc-guide">.*?<\/p>/,'<p>Guarda el borrador y pulsa <strong>Publicar directamente en GitHub</strong>. Los archivos de imagen y video se suben por separado. También puedes publicar manualmente siguiendo estos pasos.</p>')
  .replace('Editor de publicidad local','Publicidad · GitHub')
  .replaceAll('href="./?','href="'+pages+'?');
 routes.set('/anuncios.html',html);
 routes.set('/equipo.js','window.ligaPC={published:"'+pages+'data/advertisements.json",publish:async(snapshot,revision)=>{const r=await fetch("./guardar",{method:"POST",headers:{"Content-Type":"application/json","X-Editor":"'+key+'","If-Match":revision},body:snapshot});if(!r.ok)throw Error(r.status===409?"Otra persona cambió el catálogo. Revisa el borrador.":"Revisa la conexión y los permisos de GitHub antes de reintentar.");return r.json()}}');
 let host;
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src https: blob: data:; media-src https: blob:; connect-src 'self' https://jairo-franco-team.github.io https://liga-juventino-media.ruchiz27mb0698.chatgpt.site; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const send=(code,body='',type='application/json')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});res.end(body)};
  try{
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403);
   if(!req.url.startsWith(prefix+'/'))return send(404);
   const path=req.url.slice(prefix.length).split('?')[0];
   if(req.method==='GET'){
    if(routes.has(path))return send(200,routes.get(path),path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html');
    if(/^\/ads-media\/[a-z0-9_-]+\.(jpg|gif|webp|png|mp4)$/i.test(path)){
     res.writeHead(302,{Location:pages+path.slice(1)});return res.end();
    }
    if(path!=='/data/advertisements.json')return send(404);
    const {sha,content}=await request();
    res.setHeader('X-Catalog-Revision',sha);
    return send(200,Buffer.from(content,'base64'));
   }
   if(req.method!=='POST'||path!=='/guardar'||req.headers.origin!=='http://'+host||
      req.headers['x-editor']!==key||req.headers['content-type']!=='application/json')return send(403);
   const sha=req.headers['if-match'];
   if(!/^[a-f0-9]{40}$/.test(sha||''))return send(400);
   let size=0;const parts=[];
   for await(const chunk of req){size+=chunk.length;if(size>300000)return send(413);parts.push(chunk)}
   const bytes=Buffer.concat(parts);
   let doc;try{doc=JSON.parse(bytes.toString('utf8'))}catch{return send(400)}
   if(!valid(doc))return send(400);
   if((await request()).sha!==sha)return send(409);
   const result=await request({message:'Actualizar publicidad de la Liga desde el editor local',branch:'main',sha,content:bytes.toString('base64')});
   send(200,JSON.stringify({sha:result.content.sha}));
  }catch{send(502)}
 });
 await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
 host='127.0.0.1:'+server.address().port;
 return {server,url:'http://'+host+prefix+'/anuncios.html'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  await github();
  const {url}=await launch(await assets());
  const manual=()=>console.log('Abre este enlace privado en tu dispositivo. No lo compartas.\n'+url);
  console.log('Cierra con Ctrl+C al terminar.');
  if(process.env.TERMUX_VERSION||process.platform==='android'){
   console.log('Abriendo el editor en el navegador de Android…');
   const opener=spawn('termux-open-url',[url],{stdio:'ignore'});
   opener.once('error',manual);
   opener.once('exit',code=>{if(code)manual()});
  }else manual();
 }catch{console.error('Comprueba la conexión, instala GitHub CLI y ejecuta gh auth login con una cuenta autorizada en la Liga.');process.exitCode=1}
}
