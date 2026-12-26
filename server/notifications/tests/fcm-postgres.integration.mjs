// Integration only: a fresh, disposable PostgreSQL service on a public CI runner.
// Never run against Railway, production, or a real Firebase provider.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import pg from 'pg';
import express from 'express';
import {createFcmEnrollment,registerFcmEnrollmentRoutes,dispatchFcmNotice,installationKey} from '../fcm-subscriptions.mjs';

const target=process.env.FCM_TEST_DATABASE_URL;
if(!target)throw Error('Only run with the disposable FCM_TEST_DATABASE_URL');
const url=new URL(target);
if(url.protocol!=='postgresql:'||url.hostname!=='127.0.0.1'||url.port!=='5432'||url.pathname!=='/ljr_fcm_ci'||url.username!=='ljr_ci'||url.password!=='ljr_ci_only'||url.search||url.hash)
 throw Error('Refusing to connect outside the disposable CI PostgreSQL database');
const hash=value=>createHash('sha256').update(value).digest('hex');
const auth=()=> 'Bearer '+randomBytes(32).toString('base64url');
const token=()=> 'synthetic-ci-'+randomBytes(32).toString('hex');
const normalize=p=>({category:p.category==='Primera'?'Primera':'Todas',types:[]});
const match=(recipient,notice)=>recipient.category==='Todas'||notice.category==='Todas'||recipient.category===notice.category;

test('PostgreSQL real aislado: migración, alta, baja, aprobación, deduplicación y privacidad',async t=>{
 // Entire production migration script, run twice to test idempotence.
 const bootstrap=fileURLToPath(new URL('../bootstrap.mjs',import.meta.url));
 for(let i=0;i<2;i++)execFileSync(process.execPath,[bootstrap],{
  env:{...process.env,DATABASE_URL:target},stdio:'pipe',timeout:20000
 });
 const pool=new pg.Pool({connectionString:target,max:6,connectionTimeoutMillis:5000});
 const app=express();app.use(express.json());
 const enrollment=createFcmEnrollment({pool,enabled:true,normalizePreferences:normalize});
 registerFcmEnrollmentRoutes({app,throttle:(_q,_r,next)=>next(),enrollment});
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));await pool.end()});
 const post=async(path,credential,body={})=>{
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/fcm/'+path,{
   method:'POST',headers:{'Content-Type':'application/json',...(credential?{Authorization:credential}:{})},
   body:JSON.stringify(body),signal:AbortSignal.timeout(5000)
  });return {status:res.status,body:await res.json()};
 };
 const onceLog=async(id,channel,recipient)=>{
  const key=hash(recipient),r=await pool.query('INSERT INTO ljr_delivery_log(notice_id,channel,recipient_key) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING notice_id',[id,channel,key]);
  return {key,inserted:r.rowCount===1};
 };
 const logStatus=async(id,channel,key,status,sid='',error='')=>{
  await pool.query("UPDATE ljr_delivery_log SET status=$4,provider_sid=NULLIF($5,''),last_error=NULLIF($6,'') WHERE notice_id=$1 AND channel=$2 AND recipient_key=$3",[id,channel,key,status,sid,error]);
 };
 const notice=async({audit=true,revision=1,category='Todas'}={})=>{
  const id=randomBytes(16).toString('hex');
  await pool.query("INSERT INTO ljr_scheduled_notices(id,title,body,category,channels,send_at,status,revision,approved_by,approved_at) VALUES($1,'Prueba aislada','Sin envío real',$2,ARRAY['push'],now(),'processing',$3,'ci-test',now())",[id,category,revision]);
  if(audit)await pool.query("INSERT INTO ljr_admin_audit(actor,role,action,target,detail) VALUES('ci-test','presidencia','notices:approve',$1,$2)",[id,JSON.stringify({revision})]);
  return {id,channels:['push'],revision,category};
 };
 let owner,other,rotated;
 await t.test('Migración completa idempotente y tabla privada disponible',async()=>{
  const r=await pool.query("SELECT count(*)::int AS n FROM ljr_schema_migrations WHERE name='fcm-consented-installations-v1'");
  assert.equal(r.rows[0].n,1);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM ljr_fcm_subscriptions')).rows[0].n,0);
 });
 await t.test('API requiere credencial canónica, consentimiento y token válido',async()=>{
  assert.equal((await post('subscribe',null,{token:token(),consent:true})).status,401);
  assert.equal((await post('subscribe',auth(),{token:token(),consent:false})).status,400);
  assert.equal((await post('subscribe',auth(),{token:'invalid',consent:true})).status,400);
 });
 await t.test('Colisión concurrente: un único propietario, sin filtrar credenciales',async()=>{
  const a=auth(),b=auth(),shared=token();
  const results=await Promise.all([post('subscribe',a,{token:shared,consent:true,preferences:{category:'Primera'}}),post('subscribe',b,{token:shared,consent:true,preferences:{category:'Primera'}})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
  [owner,other]=results[0].status===201?[a,b]:[b,a];
  const row=(await pool.query('SELECT installation_key,token,category FROM ljr_fcm_subscriptions')).rows;
  assert.equal(row.length,1);
  assert.equal(row[0].installation_key,installationKey(owner));
  assert.equal(row[0].token,shared);
  assert.equal(row[0].category,'Primera');
  assert.ok(results.every(r=>!JSON.stringify(r.body).includes(shared)));
  rotated=token();
  assert.equal((await post('subscribe',owner,{token:rotated,consent:true,preferences:{category:'Primera'}})).status,201);
  assert.equal((await post('subscribe',other,{token:rotated,consent:true})).status,409);
  assert.equal((await pool.query('SELECT token FROM ljr_fcm_subscriptions')).rows[0].token,rotated);
 });
 await t.test('No hay envío sin aprobación auditada, revisión vigente y categoría',async()=>{
  const rejected=[await notice({audit:false}),await notice({revision:2}),await notice({category:'Segunda'})];
  rejected[1].revision=1;
  let calls=0;
  const transport={async sendApproved(){calls++;return {accepted:true}}};
  for(const job of rejected)assert.equal(await dispatchFcmNotice({pool,transport,job,matchPreferences:match,onceLog,logStatus}),0);
  assert.equal(calls,0);
 });
 await t.test('Proveedor simulado: reserva SQL duradera, sin duplicar ni exponer token',async()=>{
  const job=await notice();
  let calls=0;
  const transport={async sendApproved(input){
   calls++;assert.equal(input.token,rotated);assert.equal(input.approvalVerified,true);assert.equal(input.subscriptionVerified,true);return {accepted:true};
  }};
  for(const expected of [1,0])assert.equal(await dispatchFcmNotice({pool,transport,job,matchPreferences:match,onceLog,logStatus}),expected);
  assert.equal(calls,1);
  const rows=(await pool.query('SELECT status,recipient_key,last_error FROM ljr_delivery_log WHERE notice_id=$1',[job.id])).rows;
  assert.equal(rows.length,1);assert.equal(rows[0].status,'sent');assert.equal(rows[0].recipient_key,hash(installationKey(owner)));
  assert.equal(rows[0].last_error,null);
 });
 await t.test('La baja sigue disponible con FCM apagado; otro dispositivo no puede retirar la suscripción',async()=>{
  const disabled=createFcmEnrollment({pool,enabled:false,normalizePreferences:normalize});
  assert.equal((await disabled.subscribe(owner,{token:rotated,consent:true})).status,503);
  assert.equal((await post('unsubscribe',other)).status,200);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM ljr_fcm_subscriptions')).rows[0].n,1);
  assert.equal((await disabled.unsubscribe(owner)).status,200);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM ljr_fcm_subscriptions')).rows[0].n,0);
  let calls=0;const job=await notice();
  assert.equal(await dispatchFcmNotice({pool,transport:{async sendApproved(){calls++;return {accepted:true}}},job,matchPreferences:match,onceLog,logStatus}),0);
  assert.equal(calls,0);
 });
 await t.test('UNREGISTERED elimina solo el token del proveedor simulado; 404 genérico no elimina y no filtra datos',async()=>{
  const device=auth(),value=token();
  assert.equal((await post('subscribe',device,{token:value,consent:true})).status,201);
  for(const expired of [false,true]){
   const job=await notice();
   const transport={async sendApproved(){throw Object.assign(Error(value),{status:404,unregistered:expired})}};
   assert.equal(await dispatchFcmNotice({pool,transport,job,matchPreferences:match,onceLog,logStatus}),1);
   const rows=(await pool.query('SELECT status,last_error FROM ljr_delivery_log WHERE notice_id=$1',[job.id])).rows;
   assert.equal(rows[0].status,'failed');assert.equal(rows[0].last_error,'FCM HTTP 404');
   assert.equal((await pool.query('SELECT count(*)::int AS n FROM ljr_fcm_subscriptions')).rows[0].n,expired?0:1);
  }
 });
});
